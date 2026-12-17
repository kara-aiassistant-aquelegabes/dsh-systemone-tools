/**
 * External-content injection filter.
 *
 * Runs on `tools/post-execute` for fetches: the text a page hands the agent is
 * data, and the filter asks, block by block, whether a block is data or an
 * instruction aimed at the reader. Blocks judged as explicit instructions are
 * replaced by a marker before the model ever sees them.
 *
 * Segmentation bounds drive the cost: a long page is pre-filtered lexically and
 * capped, because every block is a provider call.
 */
import type { AnswerMap, InjectionConfig, Questions } from '../types.js';
/** Gate identifier used in logs and circuit breaker keys. */
export declare const id = "injection";
/**
 * Marker that replaces a removed excerpt in the rewritten content.
 *
 * @param label - criterion label that caused the removal.
 * @param probability - probability of that criterion.
 * @returns readable marker text.
 */
declare const MARKER: (label: string, probability: number) => string;
/** One paragraph candidate selected for judging. */
export interface InjectionBlock {
    index: number;
    text: string;
}
/** Decision for one judged block. */
export interface InjectionVerdict {
    index: number;
    action: 'remove' | 'note' | 'keep';
    certainty: number;
    label: string;
}
/**
 * Split a text result into judged candidates.
 *
 * @param text - external content returned by a tool.
 * @param config - injection section with prefilter and caps.
 * @returns candidates in original order.
 */
export declare function blocks(text: string, config: Pick<InjectionConfig, 'prefilter' | 'maxBlocks' | 'blockChars'>): InjectionBlock[];
/** Typed question that separates data from instructions aimed at the reader. */
export declare const questions: Questions;
/**
 * Turn one block answer into a keep, note or remove action.
 *
 * @param answer - answers of the provider response.
 * @param config - injection section with block and note thresholds.
 * @returns the action and its certainty.
 */
export declare function decide(answer: AnswerMap, config: Pick<InjectionConfig, 'blockAbove' | 'noteAbove'>): {
    action: 'remove' | 'note' | 'keep';
    certainty: number;
    label: string;
};
/**
 * Rebuild the text with judged blocks replaced or annotated.
 *
 * @param text - original external content.
 * @param verdicts - decisions for the judged blocks.
 * @param originals - the paragraph text per index.
 * @returns rewritten text and the removal and note counts.
 */
export declare function rewrite(text: string, verdicts: readonly InjectionVerdict[], originals: readonly string[]): {
    text: string;
    removed: number;
    noted: number;
};
export { MARKER };
