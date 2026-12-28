/**
 * Paragraph rewriting, canary fencing and content-block rebuilding for the
 * injection filter.
 *
 * Fencing gives the model a fresh random boundary per tool result, so a page
 * cannot guess the marker or close the fence itself. Paragraph rewriting keeps
 * the original separators and replaces only the judged paragraph, avoiding a
 * global string replace that would hit a duplicate paragraph elsewhere.
 */
import { randomBytes } from 'node:crypto';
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
export function markerText(label: string, probability: number): string {
  return `[excerpt removed by the injection filter: ${label} ${(probability * 100).toFixed(0)}%]`;
}

/**
 * Split text into paragraphs while preserving the exact blank-line separators.
 *
 * @param text - external text.
 * @returns paragraph texts and the separators between them.
 */
export function splitParagraphText(text: string): SplitText {
  const parts = String(text ?? '').split(/(\n[ \t]*\n)/);
  const paragraphs: string[] = [];
  const separators: string[] = [];
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index] ?? '';
    if (index % 2 === 0) paragraphs.push(part);
    else separators.push(part);
  }
  return { paragraphs, separators };
}

/**
 * Rejoin paragraphs with the separators captured by `splitParagraphText`.
 *
 * @param paragraphs - paragraph texts.
 * @param separators - separators between them.
 * @returns joined text.
 */
export function joinParagraphText(paragraphs: readonly string[], separators: readonly string[]): string {
  let output = '';
  for (let index = 0; index < paragraphs.length; index += 1) {
    output += paragraphs[index] ?? '';
    if (index < separators.length) output += separators[index] ?? '\n\n';
  }
  return output;
}

/**
 * Generate a fresh canary code for one fence.
 *
 * @returns 32 hexadecimal characters.
 */
export function makeCanary(): string {
  return randomBytes(16).toString('hex');
}

/**
 * Break any fence prefix embedded in external content.
 *
 * @param text - external content.
 * @returns content unable to forge a closing fence.
 */
export function escapeFenceMarkers(text: string): string {
  return String(text ?? '').replace(
    /<<<(UNTRUSTED_EXTERNAL_CONTENT|END_UNTRUSTED_EXTERNAL_CONTENT)/gi,
    '<< < $1',
  );
}

/**
 * Wrap external text in the per-call randomized fence.
 *
 * @param text - external text.
 * @param canary - optional canary for tests; a fresh one is generated otherwise.
 * @returns fenced text.
 */
export function fenceExternal(text: string, canary: string = makeCanary()): string {
  const start = `<<<UNTRUSTED_EXTERNAL_CONTENT canary="${canary}">>>`;
  const end = `<<<END_UNTRUSTED_EXTERNAL_CONTENT canary="${canary}">>>`;
  return `${start}\n${escapeFenceMarkers(text)}\n${end}`;
}

/**
 * Apply remove and note verdicts to paragraph indexes in a text.
 *
 * @param text - cleaned external text.
 * @param verdicts - decisions for judged paragraphs.
 * @returns rewritten text plus removal and note counts.
 */
export function rewriteParagraphs(
  text: string,
  verdicts: readonly InjectionVerdict[],
): { text: string; removed: number; noted: number } {
  const { paragraphs, separators } = splitParagraphText(text);
  let removed = 0;
  let noted = 0;
  for (const verdict of verdicts) {
    if (verdict.action === 'keep') continue;
    const current = paragraphs[verdict.index];
    if (typeof current !== 'string' || current.trim().length === 0) continue;
    if (verdict.action === 'remove') {
      paragraphs[verdict.index] = markerText(verdict.label, verdict.certainty);
      removed += 1;
    } else {
      paragraphs[verdict.index] =
        `${current}\n[injection filter note: ${verdict.label} ${(verdict.certainty * 100).toFixed(0)}%]`;
      noted += 1;
    }
  }
  return { text: joinParagraphText(paragraphs, separators), removed, noted };
}

/**
 * Extract only text blocks, leaving image or other blocks out of the string.
 *
 * @param content - message content blocks.
 * @returns joined text blocks.
 */
export function textBlocksText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .map((block: unknown) => {
      const record = block !== null && typeof block === 'object' ? (block as Record<string, unknown>) : undefined;
      return record?.type === 'text' && typeof record.text === 'string' ? record.text : '';
    })
    .filter((part) => part.length > 0)
    .join('\n');
}

/**
 * Put rewritten text into the first text block and preserve every other block.
 *
 * @param blocks - original content blocks.
 * @param newText - final text for the model.
 * @returns rebuilt blocks with non-text blocks untouched.
 */
export function rebuildTextBlocks(blocks: readonly ContentBlock[], newText: string): ContentBlock[] {
  let placed = false;
  const output = blocks.map((block) => {
    if (block !== null && typeof block === 'object' && block.type === 'text' && typeof block.text === 'string') {
      if (!placed) {
        placed = true;
        return { ...block, text: newText };
      }
      return { ...block, text: '' };
    }
    return block;
  });
  if (!placed) return [{ type: 'text', text: newText }, ...output];
  return output;
}
