import type { AnswerMap, JudgeOutcome, Questions, ToolFitConfig } from '../types.js';
/** Gate identifier used in logs and circuit breaker keys. */
export declare const id = "toolFit";
/** Session-plan and clarification tools that never resolve a task request. */
export declare const DEFAULT_EXCLUDE: string[];
/** Ceiling of tools judged in one provider call. */
export declare const TOOLS_PER_CALL: number;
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
export declare function catalog(tools: readonly unknown[], config?: Partial<Pick<ToolFitConfig, 'excludeTools'>>): CatalogTool[];
/**
 * Split a catalog into provider-call batches bounded by count and characters.
 *
 * @param items - catalog tools.
 * @param config - toolFit section with the character budget.
 * @returns provider-call batches in order.
 */
export declare function splitBatches(items: readonly CatalogTool[], config?: Partial<Pick<ToolFitConfig, 'maxCatalogChars'>>): ToolBatch[];
/**
 * Build the state text for one batch.
 *
 * @param options - request, batch tools, position and request budget.
 * @returns formatted state text.
 */
export declare function buildState(options: {
    request: string;
    tools: readonly CatalogTool[];
    index: number;
    total: number;
    maxRequestChars?: number;
}): string;
/**
 * Build one probability-of-fit question per tool in a batch.
 *
 * @param tools - batch tools.
 * @returns typed questions keyed `tool_1`..`tool_n`.
 */
export declare function buildQuestions(tools: readonly CatalogTool[]): Questions;
/**
 * Select the tools whose fit probability crosses the threshold.
 *
 * @param answers - provider answers for one batch.
 * @param tools - batch in question order.
 * @param config - toolFit section with the threshold.
 * @returns selected tools with probability and certainty.
 */
export declare function selectFitting(answers: AnswerMap, tools: readonly CatalogTool[], config?: Partial<Pick<ToolFitConfig, 'fitAbove'>>): ScoredTool[];
/**
 * Merge selections from several batches, keeping the best score per tool.
 *
 * @param lists - selected lists per batch.
 * @param maxTools - ceiling of tools returned.
 * @returns tools sorted by descending probability.
 */
export declare function mergeSelected(lists: readonly (readonly ScoredTool[])[], maxTools?: number): ScoredTool[];
/**
 * Score every available tool against a request, in bounded parallel batches.
 *
 * @param options - tools, request, config, judge callback, signal and log key.
 * @returns the selected tools plus counts and failure reason.
 */
export declare function scoreTools(options: {
    tools: readonly unknown[];
    request: string;
    config?: Partial<ToolFitConfig>;
    judge: (tool: string, state: string, questions: Questions, signal?: AbortSignal) => Promise<JudgeOutcome>;
    signal?: AbortSignal;
    judgeTool?: string;
}): Promise<ToolFitOutcome>;
