/**
 * Tool fit.
 *
 * Scores the tools available in an agent context against a user request. The
 * decision endpoint returns one probability of "yes" per tool, so several
 * tools can fit the same request. The gate turns that into an advisory note
 * in the model context; the on-demand tool returns the same selection.
 */
import {
  DEFAULT_EXCLUDED_TOOLS,
  DEFAULT_FIT_ABOVE,
  DEFAULT_MAX_CATALOG_CHARS,
  DEFAULT_MAX_TOOLS,
} from '../config.js';
import { tunables } from '../config-loader.js';
import { certaintyOf, yesOf } from '../policy.js';
import { clip } from '../state.js';
import type { AnswerMap, JudgeOutcome, ProviderAnswer, Questions, ToolFitConfig } from '../types.js';

/** Gate identifier used in logs and circuit breaker keys. */
export const id = 'toolFit';

/** Session-plan and clarification tools that never resolve a task request. */
export const DEFAULT_EXCLUDE = DEFAULT_EXCLUDED_TOOLS;

/** Ceiling of tools judged in one provider call. */
export const TOOLS_PER_CALL = tunables.toolFit.toolsPerCall;

/** One tool as sent to the decision model. */
export interface CatalogTool {
  name: string;
  description: string;
}

/** One scored tool selected by the fitter. */
export interface ScoredTool {
  name: string;
  probability: number;
  certainty: number;
}

/** One provider-call batch of catalog tools. */
export interface ToolBatch {
  tools: CatalogTool[];
  index: number;
  total: number;
}

/** Result of scoring one tool catalog. */
export interface ToolFitOutcome {
  ok: boolean;
  offered: number;
  evaluated: number;
  batches: number;
  selected: ScoredTool[];
  model?: string;
  reason?: string;
}

/** Round a number to three decimals for the wire. */
const round = (value: number): number => (typeof value === 'number' ? Math.round(value * 1000) / 1000 : value);

/**
 * Normalize the tools the fitter may recommend.
 *
 * `systemone_decide` (the free consultation) stays in the catalog like every
 * other tool. Only the fitter itself, the program transport and the configured
 * exclusions are removed.
 *
 * @param tools - tool definitions from the registry.
 * @param config - toolFit section with exclusions.
 * @returns sorted, deduplicated tools.
 */
export function catalog(
  tools: readonly unknown[],
  config: Partial<Pick<ToolFitConfig, 'excludeTools'>> = {},
): CatalogTool[] {
  const excluded = new Set(
    Array.isArray(config.excludeTools) ? config.excludeTools : DEFAULT_EXCLUDE,
  );
  excluded.add('systemone_tool_fit');
  excluded.add('run_code');

  const seen = new Set<string>();
  const result: CatalogTool[] = [];
  for (const tool of Array.isArray(tools) ? tools : []) {
    const record = tool !== null && typeof tool === 'object' ? (tool as Record<string, unknown>) : undefined;
    const name = typeof record?.name === 'string' ? record.name.trim() : '';
    if (name.length === 0 || seen.has(name) || excluded.has(name)) continue;
    seen.add(name);
    const description = String(record?.description ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, tunables.toolFit.maxDescriptionChars);
    result.push({ name, description });
  }
  return result.sort((left, right) => left.name.localeCompare(right.name));
}

/**
 * Split a catalog into provider-call batches bounded by count and characters.
 *
 * @param items - catalog tools.
 * @param config - toolFit section with the character budget.
 * @returns provider-call batches in order.
 */
export function splitBatches(
  items: readonly CatalogTool[],
  config: Partial<Pick<ToolFitConfig, 'maxCatalogChars'>> = {},
): ToolBatch[] {
  const maxChars =
    typeof config.maxCatalogChars === 'number' && config.maxCatalogChars >= 1000
      ? config.maxCatalogChars
      : DEFAULT_MAX_CATALOG_CHARS;
  const groups: CatalogTool[][] = [];
  let current: CatalogTool[] = [];
  let chars = 0;

  for (const item of Array.isArray(items) ? items : []) {
    const lineLength = item.name.length + 2 + String(item.description ?? '').length;
    if (
      current.length > 0 &&
      (current.length >= TOOLS_PER_CALL || chars + lineLength + 1 > maxChars)
    ) {
      groups.push(current);
      current = [];
      chars = 0;
    }
    current.push(item);
    chars += lineLength + 1;
  }
  if (current.length > 0) groups.push(current);

  return groups.map((tools, position) => ({
    tools,
    index: position + 1,
    total: groups.length,
  }));
}

/**
 * Build the state text for one batch.
 *
 * @param options - request, batch tools, position and request budget.
 * @returns formatted state text.
 */
export function buildState(options: {
  request: string;
  tools: readonly CatalogTool[];
  index: number;
  total: number;
  maxRequestChars?: number;
}): string {
  const { request, tools, index, total } = options;
  const maxRequestChars = options.maxRequestChars ?? tunables.toolFit.maxRequestChars;
  const lines = (Array.isArray(tools) ? tools : []).map(
    (tool, position) =>
      `tool_${position + 1}: ${tool.name}${tool.description ? `: ${tool.description}` : ''}`,
  );
  return [
    'USER REQUEST:',
    clip(String(request ?? '').trim(), maxRequestChars),
    '',
    `AVAILABLE TOOLS (batch ${index} of ${total}):`,
    ...lines,
  ].join('\n');
}

/**
 * Build one probability-of-fit question per tool in a batch.
 *
 * @param tools - batch tools.
 * @returns typed questions keyed `tool_1`..`tool_n`.
 */
export function buildQuestions(tools: readonly CatalogTool[]): Questions {
  const questions: Questions = {};
  (Array.isArray(tools) ? tools : []).forEach((tool, position) => {
    questions[`tool_${position + 1}`] = {
      type: 'noul',
      instructions:
        `The user request in the state can be resolved, fully or in part, by calling tool_${position + 1} ` +
        `(${tool.name}). Answer the probability that this tool should be used for the request.`,
      criteria: {
        true: 'the tool directly helps resolve at least part of the user request',
        false: 'the tool does not help resolve the user request',
      },
    };
  });
  return questions;
}

/**
 * Select the tools whose fit probability crosses the threshold.
 *
 * @param answers - provider answers for one batch.
 * @param tools - batch in question order.
 * @param config - toolFit section with the threshold.
 * @returns selected tools with probability and certainty.
 */
export function selectFitting(
  answers: AnswerMap,
  tools: readonly CatalogTool[],
  config: Partial<Pick<ToolFitConfig, 'fitAbove'>> = {},
): ScoredTool[] {
  const threshold = typeof config.fitAbove === 'number' ? config.fitAbove : DEFAULT_FIT_ABOVE;
  const selected: ScoredTool[] = [];
  (Array.isArray(tools) ? tools : []).forEach((tool, position) => {
    const answer: ProviderAnswer | undefined = answers?.[`tool_${position + 1}`];
    if (answer === null || answer === undefined || typeof answer !== 'object') return;
    const probability = yesOf(answer);
    if (!Number.isFinite(probability) || probability < threshold) return;
    selected.push({
      name: tool.name,
      probability: round(probability),
      certainty: round(certaintyOf(answer)),
    });
  });
  return selected;
}

/**
 * Merge selections from several batches, keeping the best score per tool.
 *
 * @param lists - selected lists per batch.
 * @param maxTools - ceiling of tools returned.
 * @returns tools sorted by descending probability.
 */
export function mergeSelected(
  lists: readonly (readonly ScoredTool[])[],
  maxTools: number = DEFAULT_MAX_TOOLS,
): ScoredTool[] {
  const best = new Map<string, ScoredTool>();
  for (const list of Array.isArray(lists) ? lists : []) {
    for (const entry of Array.isArray(list) ? list : []) {
      const current = best.get(entry.name);
      if (current === undefined || entry.probability > current.probability) {
        best.set(entry.name, entry);
      }
    }
  }
  const limit =
    typeof maxTools === 'number' && maxTools > 0 ? Math.floor(maxTools) : DEFAULT_MAX_TOOLS;
  return [...best.values()]
    .sort(
      (left, right) =>
        right.probability - left.probability || left.name.localeCompare(right.name),
    )
    .slice(0, limit);
}

/**
 * Score every available tool against a request, in bounded parallel batches.
 *
 * @param options - tools, request, config, judge callback, signal and log key.
 * @returns the selected tools plus counts and failure reason.
 */
export async function scoreTools(options: {
  tools: readonly unknown[];
  request: string;
  config?: Partial<ToolFitConfig>;
  judge: (
    tool: string,
    state: string,
    questions: Questions,
    signal?: AbortSignal,
  ) => Promise<JudgeOutcome>;
  signal?: AbortSignal;
  judgeTool?: string;
}): Promise<ToolFitOutcome> {
  const { tools, request, config = {}, judge, signal, judgeTool = 'toolFit' } = options;
  const items = catalog(tools, config);
  const requestText = String(request ?? '').trim();
  if (items.length === 0 || requestText.length === 0) {
    return { ok: true, offered: 0, evaluated: 0, batches: 0, selected: [] };
  }

  const groups = splitBatches(items, config);
  const outcomes = await Promise.all(
    groups.map(async (group) => {
      const state = buildState({
        request: requestText,
        tools: group.tools,
        index: group.index,
        total: group.total,
      });
      const questions = buildQuestions(group.tools);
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

  const selected: ScoredTool[][] = [];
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
    evaluated += group.tools.length;
    if (typeof outcome.model === 'string' && outcome.model.length > 0) model = outcome.model;
    selected.push(selectFitting(outcome.answers, group.tools, config));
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
    selected: mergeSelected(selected, config.maxTools),
    ...(model === undefined ? {} : { model }),
  };
}
