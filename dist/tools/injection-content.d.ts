import type { ContentBlock } from '../types.js';
/** One action applied to a judged paragraph. */
export type InjectionAction = 'remove' | 'note' | 'keep';
/** Decision for one judged paragraph. */
export interface InjectionVerdict {
    index: number;
    action: InjectionAction;
    certainty: number;
    label: string;
    rules?: readonly string[];
}
/** Text of a paragraph split from the original external content. */
export interface SplitText {
    paragraphs: string[];
    separators: string[];
}
/**
 * Marker that replaces a removed excerpt in the rewritten content.
 *
 * @param label - criterion label that caused the removal.
 * @param probability - probability of that criterion.
 * @returns readable marker text.
 */
export declare function markerText(label: string, probability: number): string;
/**
 * Split text into paragraphs while preserving the exact blank-line separators.
 *
 * @param text - external text.
 * @returns paragraph texts and the separators between them.
 */
export declare function splitParagraphText(text: string): SplitText;
/**
 * Rejoin paragraphs with the separators captured by `splitParagraphText`.
 *
 * @param paragraphs - paragraph texts.
 * @param separators - separators between them.
 * @returns joined text.
 */
export declare function joinParagraphText(paragraphs: readonly string[], separators: readonly string[]): string;
/**
 * Generate a fresh canary code for one fence.
 *
 * @returns 32 hexadecimal characters.
 */
export declare function makeCanary(): string;
/**
 * Break any fence prefix embedded in external content.
 *
 * @param text - external content.
 * @returns content unable to forge a closing fence.
 */
export declare function escapeFenceMarkers(text: string): string;
/**
 * Wrap external text in the per-call randomized fence.
 *
 * @param text - external text.
 * @param canary - optional canary for tests; a fresh one is generated otherwise.
 * @returns fenced text.
 */
export declare function fenceExternal(text: string, canary?: string): string;
/**
 * Apply remove and note verdicts to paragraph indexes in a text.
 *
 * @param text - cleaned external text.
 * @param verdicts - decisions for judged paragraphs.
 * @returns rewritten text plus removal and note counts.
 */
export declare function rewriteParagraphs(text: string, verdicts: readonly InjectionVerdict[]): {
    text: string;
    removed: number;
    noted: number;
};
/**
 * Extract only text blocks, leaving image or other blocks out of the string.
 *
 * @param content - message content blocks.
 * @returns joined text blocks.
 */
export declare function textBlocksText(content: unknown): string;
/**
 * Put rewritten text into the first text block and preserve every other block.
 *
 * @param blocks - original content blocks.
 * @param newText - final text for the model.
 * @returns rebuilt blocks with non-text blocks untouched.
 */
export declare function rebuildTextBlocks(blocks: readonly ContentBlock[], newText: string): ContentBlock[];
