/**
 * Shared catalog fitting engine.
 *
 * Scores a catalog of named items against a user request with one
 * probability-of-fit question per item, in bounded parallel batches. Tool fit
 * and skill fit supply their own item normalization and prompt labels; the
 * batching, thresholding and merge rules stay in one place.
 */
import { certaintyOf, yesOf } from '../policy.js';
import { clip } from '../state.js';
import type { AnswerMap, JudgeOutcome, ProviderAnswer, Questions } from '../types.js';

/** One catalog entry as sent to the decision model. */
export interface CatalogItem {
  name: string;
  description: string;
}

/** One scored entry selected by the fitter. */
export interface ScoredItem {
  name: string;
  probability: number;
  certainty: number;
}

/** One provider-call batch of catalog entries. */
export interface FitBatch {
  items: CatalogItem[];
  index: number;
  total: number;
}

/** Result of scoring one catalog. */
export interface FitOutcome {
  ok: boolean;
  offered: number;
  evaluated: number;
  batches: number;
  selected: ScoredItem[];
  model?: string;
  reason?: string;
}

/** Wording that specializes the engine for one catalog kind. */
export interface FitPrompt {
  catalogTitle: string;
  itemPrefix: string;
  question: (position: number, name: string) => string;
  trueCriterion: string;
  falseCriterion: string;
}

/** Immutable limits used by one catalog fitter. */
export interface FitLimits {
  perCall: number;
  maxDescriptionChars: number;
  maxRequestChars: number;
}

/** Round a number to three decimals for the wire. */
const round = (value: number): number => (typeof value === 'number' ? Math.round(value * 1000) / 1000 : value);

/**
 * Split a catalog into provider-call batches bounded by count and characters.
 *
 * @param items - normalized catalog items.
 * @param options - character budget, per-call ceiling and fallback budget.
 * @returns provider-call batches in order.
 */
export function splitBatches(
  items: readonly CatalogItem[],
  options: { maxCatalogChars?: number; perCall: number; defaultMaxCatalogChars: number },
): FitBatch[] {
  const maxChars =
    typeof options.maxCatalogChars === 'number' && options.maxCatalogChars >= 1000
      ? options.maxCatalogChars
      : options.defaultMaxCatalogChars;
  const perCall =
    typeof options.perCall === 'number' && Number.isFinite(options.perCall) && options.perCall >= 1
      ? Math.floor(options.perCall)
      : 24;
  const groups: CatalogItem[][] = [];
  let current: CatalogItem[] = [];
  let chars = 0;

  for (const item of Array.isArray(items) ? items : []) {
    const lineLength = item.name.length + 2 + String(item.description ?? '').length;
    if (current.length > 0 && (current.length >= perCall || chars + lineLength + 1 > maxChars)) {
      groups.push(current);
      current = [];
      chars = 0;
    }
    current.push(item);
    chars += lineLength + 1;
  }
  if (current.length > 0) groups.push(current);

  return groups.map((batchItems, position) => ({
    items: batchItems,
    index: position + 1,
    total: groups.length,
  }));
}

/**
 * Build the state text for one batch.
 *
 * @param options - request, batch items, position, request budget and prompt.
 * @returns formatted state text.
 */
export function buildState(options: {
  request: string;
  items: readonly CatalogItem[];
  index: number;
  total: number;
  maxRequestChars: number;
  prompt: FitPrompt;
}): string {
  const { request, items, index, total, maxRequestChars, prompt } = options;
  const lines = (Array.isArray(items) ? items : []).map(
    (item, position) =>
      `${prompt.itemPrefix}_${position + 1}: ${item.name}${item.description ? `: ${item.description}` : ''}`,
  );
  return [
    'USER REQUEST:',
    clip(String(request ?? '').trim(), maxRequestChars),
    '',
    `${prompt.catalogTitle} (batch ${index} of ${total}):`,
    ...lines,
  ].join('\n');
}

/**
 * Build one probability-of-fit question per item in a batch.
 *
 * @param items - batch items in question order.
 * @param prompt - catalog wording.
 * @returns typed questions keyed by item prefix and position.
 */
export function buildQuestions(items: readonly CatalogItem[], prompt: FitPrompt): Questions {
  const questions: Questions = {};
  (Array.isArray(items) ? items : []).forEach((item, position) => {
    const key = `${prompt.itemPrefix}_${position + 1}`;
    questions[key] = {
      type: 'noul',
      instructions: prompt.question(position + 1, item.name),
      criteria: {
        true: prompt.trueCriterion,
        false: prompt.falseCriterion,
      },
    };
  });
  return questions;
}

/**
 * Select the items whose fit probability crosses the threshold.
 *
 * @param answers - provider answers for one batch.
 * @param items - batch in question order.
 * @param prompt - catalog wording.
 * @param threshold - minimum probability.
 * @returns selected items with probability and certainty.
 */
export function selectFitting(
  answers: AnswerMap,
  items: readonly CatalogItem[],
  prompt: FitPrompt,
  threshold: number,
): ScoredItem[] {
  const selected: ScoredItem[] = [];
  (Array.isArray(items) ? items : []).forEach((item, position) => {
    const answer: ProviderAnswer | undefined = answers?.[`${prompt.itemPrefix}_${position + 1}`];
    if (answer === null || answer === undefined || typeof answer !== 'object') return;
    const probability = yesOf(answer);
    if (!Number.isFinite(probability) || probability < threshold) return;
    selected.push({
      name: item.name,
      probability: round(probability),
      certainty: round(certaintyOf(answer)),
    });
  });
  return selected;
}

/**
 * Merge selections from several batches, keeping the best score per item.
 *
 * @param lists - selected lists per batch.
 * @param maxItems - ceiling of items returned.
 * @returns items sorted by descending probability.
 */
export function mergeSelected(lists: readonly (readonly ScoredItem[])[], maxItems: number): ScoredItem[] {
  const best = new Map<string, ScoredItem>();
  for (const list of Array.isArray(lists) ? lists : []) {
    for (const entry of Array.isArray(list) ? list : []) {
      const current = best.get(entry.name);
      if (current === undefined || entry.probability > current.probability) {
        best.set(entry.name, entry);
      }
    }
  }
  const limit = typeof maxItems === 'number' && maxItems > 0 ? Math.floor(maxItems) : 3;
  return [...best.values()]
    .sort((left, right) => right.probability - left.probability || left.name.localeCompare(right.name))
    .slice(0, limit);
}

/**
 * Score every catalog item against a request, in bounded parallel batches.
 *
 * @param options - items, request, judge callback, prompt, limits and signal.
 * @returns the selected items plus counts and failure reason.
 */
export async function scoreCatalog(options: {
  items: readonly CatalogItem[];
  request: string;
  judge: (
    tool: string,
    state: string,
    questions: Questions,
    signal?: AbortSignal,
  ) => Promise<JudgeOutcome>;
  signal?: AbortSignal;
  judgeTool: string;
  prompt: FitPrompt;
  limits: FitLimits;
  threshold: number;
  maxItems: number;
  maxCatalogChars?: number;
}): Promise<FitOutcome> {
  const { items, request, judge, signal, judgeTool, prompt, limits, threshold, maxItems } = options;
  const requestText = String(request ?? '').trim();
  if (items.length === 0 || requestText.length === 0) {
    return { ok: true, offered: 0, evaluated: 0, batches: 0, selected: [] };
  }

  const groups = splitBatches(items, {
    maxCatalogChars: options.maxCatalogChars,
    perCall: limits.perCall,
    defaultMaxCatalogChars: 8000,
  });
  const outcomes = await Promise.all(
    groups.map(async (group) => {
      const state = buildState({
        request: requestText,
        items: group.items,
        index: group.index,
        total: group.total,
        maxRequestChars: limits.maxRequestChars,
        prompt,
      });
      const questions = buildQuestions(group.items, prompt);
      try {
        return { group, outcome: await judge(judgeTool, state, questions, signal) };
      } catch (error) {
        return {
          group,
          outcome: { failed: String(error instanceof Error ? error.message : error) } satisfies JudgeOutcome,
        };
      }
    }),
  );

  const selected: ScoredItem[][] = [];
  let evaluated = 0;
  let answered = 0;
  let model: string | undefined;
  let reason: string | undefined;
  for (const { group, outcome } of outcomes) {
    if (outcome?.answers === undefined) {
      reason = outcome?.skipped ?? outcome?.failed ?? reason;
      continue;
    }
    answered += 1;
    evaluated += group.items.length;
    if (typeof outcome.model === 'string' && outcome.model.length > 0) model = outcome.model;
    selected.push(selectFitting(outcome.answers, group.items, prompt, threshold));
  }

  if (answered === 0) {
    return {
      ok: false,
      offered: items.length,
      evaluated: 0,
      batches: groups.length,
      selected: [],
      reason: String(reason ?? 'no answer'),
    };
  }

  return {
    ok: true,
    offered: items.length,
    evaluated,
    batches: groups.length,
    selected: mergeSelected(selected, maxItems),
    ...(model === undefined ? {} : { model }),
  };
}
