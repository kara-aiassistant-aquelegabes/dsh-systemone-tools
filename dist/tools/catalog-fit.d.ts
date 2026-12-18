import type { AnswerMap, JudgeOutcome, Questions } from '../types.js';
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
/**
 * Split a catalog into provider-call batches bounded by count and characters.
 *
 * @param items - normalized catalog items.
 * @param options - character budget, per-call ceiling and fallback budget.
 * @returns provider-call batches in order.
 */
export declare function splitBatches(items: readonly CatalogItem[], options: {
    maxCatalogChars?: number;
    perCall: number;
    defaultMaxCatalogChars: number;
}): FitBatch[];
/**
 * Build the state text for one batch.
 *
 * @param options - request, batch items, position, request budget and prompt.
 * @returns formatted state text.
 */
export declare function buildState(options: {
    request: string;
    items: readonly CatalogItem[];
    index: number;
    total: number;
    maxRequestChars: number;
    prompt: FitPrompt;
}): string;
/**
 * Build one probability-of-fit question per item in a batch.
 *
 * @param items - batch items in question order.
 * @param prompt - catalog wording.
 * @returns typed questions keyed by item prefix and position.
 */
export declare function buildQuestions(items: readonly CatalogItem[], prompt: FitPrompt): Questions;
/**
 * Select the items whose fit probability crosses the threshold.
 *
 * @param answers - provider answers for one batch.
 * @param items - batch in question order.
 * @param prompt - catalog wording.
 * @param threshold - minimum probability.
 * @returns selected items with probability and certainty.
 */
export declare function selectFitting(answers: AnswerMap, items: readonly CatalogItem[], prompt: FitPrompt, threshold: number): ScoredItem[];
/**
 * Merge selections from several batches, keeping the best score per item.
 *
 * @param lists - selected lists per batch.
 * @param maxItems - ceiling of items returned.
 * @returns items sorted by descending probability.
 */
export declare function mergeSelected(lists: readonly (readonly ScoredItem[])[], maxItems: number): ScoredItem[];
/**
 * Score every catalog item against a request, in bounded parallel batches.
 *
 * @param options - items, request, judge callback, prompt, limits and signal.
 * @returns the selected items plus counts and failure reason.
 */
export declare function scoreCatalog(options: {
    items: readonly CatalogItem[];
    request: string;
    judge: (tool: string, state: string, questions: Questions, signal?: AbortSignal) => Promise<JudgeOutcome>;
    signal?: AbortSignal;
    judgeTool: string;
    prompt: FitPrompt;
    limits: FitLimits;
    threshold: number;
    maxItems: number;
    maxCatalogChars?: number;
}): Promise<FitOutcome>;
