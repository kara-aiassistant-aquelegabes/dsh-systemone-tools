/**
 * Probability to policy.
 *
 * Every decision model answers with numbers, so the gates own the thresholds.
 * `certainty` is the one number the global `askBelow` compares against: the
 * model's own confidence when it reports one, otherwise the probability margin
 * of the answer.
 */
import type { ProviderAnswer } from './types.js';

/** Format a 0..1 probability as a percentage with one decimal. */
export function pct(value: number): string {
  return `${Math.round(Number(value) * 1000) / 10}%`;
}

/**
 * Confidence of one answer, 0..1.
 *
 * @param answer - one entry of `answers`.
 * @returns certainty, 0 when the answer carries nothing usable.
 */
export function certaintyOf(answer: ProviderAnswer | undefined): number {
  if (answer === null || answer === undefined || typeof answer !== 'object') return 0;
  if (typeof answer.confidence === 'number') return clamp(answer.confidence);
  if (answer.type === 'choice' && answer.probabilities !== undefined) {
    return clamp(Math.max(...Object.values(answer.probabilities).map(Number)));
  }
  if (answer.type === 'noul' && typeof answer.noul === 'number') {
    return clamp(Math.abs(answer.noul - 0.5) * 2);
  }
  return 0;
}

/**
 * Decision for a low-certainty answer.
 *
 * @param options - certainty, threshold and low-confidence action.
 * @returns whether the answer is low and the effective action.
 */
export function lowConfidence(options: {
  certainty: number;
  askBelow: number;
  onLowConfidence: 'ask' | 'allow' | 'deny' | 'log';
}): { low: boolean; action: 'ask' | 'allow' | 'deny' | 'log' } {
  const low = options.certainty < options.askBelow;
  return { low, action: low ? options.onLowConfidence : 'allow' };
}

/**
 * Read a `noul` probability of "yes".
 *
 * @param answer - one entry of `answers`.
 * @returns probability from 0 to 1.
 */
export function yesOf(answer: ProviderAnswer | undefined): number {
  return answer?.type === 'noul' && typeof answer.noul === 'number' ? clamp(answer.noul) : 0;
}

/**
 * Read a `choice` probability for one criterion.
 *
 * @param answer - one entry of `answers`.
 * @param criterion - criterion name.
 * @returns probability from 0 to 1.
 */
export function choiceOf(answer: ProviderAnswer | undefined, criterion: string): number {
  const value = answer?.probabilities?.[criterion];
  return typeof value === 'number' ? clamp(value) : 0;
}

/**
 * Read a `score` value, keeping the decimals the model returned.
 *
 * @param answer - one entry of `answers`.
 * @returns the model score, 0 when absent.
 */
export function scoreOf(answer: ProviderAnswer | undefined): number {
  return typeof answer?.score === 'number' ? answer.score : 0;
}

/** Clamp a number to the 0..1 probability range. */
function clamp(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}
