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
import {
  buildQuestions as catalogQuestions,
  buildState as catalogState,
  mergeSelected as catalogMerge,
  scoreCatalog,
  selectFitting as catalogSelect,
  splitBatches as catalogBatches,
} from './catalog-fit.js';
import type { CatalogItem, FitBatch, FitOutcome, FitPrompt, ScoredItem } from './catalog-fit.js';
import type { AnswerMap, JudgeOutcome, Questions, ToolFitConfig } from '../types.js';

/** Gate identifier used in logs and circuit breaker keys. */
export const id = 'toolFit';

/** Session-plan and clarification tools that never resolve a task request. */
export const DEFAULT_EXCLUDE = DEFAULT_EXCLUDED_TOOLS;

/** Ceiling of tools judged in one provider call. */
export const TOOLS_PER_CALL = tunables.toolFit.toolsPerCall;

/** One tool as sent to the decision model. */
export type CatalogTool = CatalogItem;

/** One scored tool selected by the fitter. */
export type ScoredTool = ScoredItem;

/** One provider-call batch of catalog tools. */
export interface ToolBatch extends Omit<FitBatch, 'items'> {
  tools: CatalogTool[];
}

/** Result of scoring one tool catalog. */
export type ToolFitOutcome = FitOutcome;

/** Tool-specific prompt labels of the shared catalog fitter. */
const PROMPT: FitPrompt = {
  catalogTitle: 'AVAILABLE TOOLS',
  itemPrefix: 'tool',
  question: (position, name) =>
    `The user request in the state can be resolved, fully or in part, by calling tool_${position} ` +
    `(${name}). Answer the probability that this tool should be used for the request.`,
  trueCriterion: 'the tool directly helps resolve at least part of the user request',
  falseCriterion: 'the tool does not help resolve the user request',
};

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
  return catalogBatches(items, {
    maxCatalogChars: config.maxCatalogChars,
    perCall: TOOLS_PER_CALL,
    defaultMaxCatalogChars: DEFAULT_MAX_CATALOG_CHARS,
  }).map((batch) => ({ tools: batch.items, index: batch.index, total: batch.total }));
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
  return catalogState({
    request: options.request,
    items: options.tools,
    index: options.index,
    total: options.total,
    maxRequestChars: options.maxRequestChars ?? tunables.toolFit.maxRequestChars,
    prompt: PROMPT,
  });
}

/**
 * Build one probability-of-fit question per tool in a batch.
 *
 * @param tools - batch tools.
 * @returns typed questions keyed `tool_1`..`tool_n`.
 */
export function buildQuestions(tools: readonly CatalogTool[]): Questions {
  return catalogQuestions(tools, PROMPT);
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
  return catalogSelect(answers, tools, PROMPT, threshold);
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
  return catalogMerge(lists, maxTools);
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
  return scoreCatalog({
    items: catalog(tools, config),
    request,
    judge,
    signal,
    judgeTool,
    prompt: PROMPT,
    limits: {
      perCall: TOOLS_PER_CALL,
      maxDescriptionChars: tunables.toolFit.maxDescriptionChars,
      maxRequestChars: tunables.toolFit.maxRequestChars,
    },
    threshold: config.fitAbove ?? DEFAULT_FIT_ABOVE,
    maxItems: config.maxTools ?? DEFAULT_MAX_TOOLS,
    maxCatalogChars: config.maxCatalogChars,
  });
}
