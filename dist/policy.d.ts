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
export declare function pct(value: number): string;
/**
 * Confidence of one answer, 0..1.
 *
 * @param answer - one entry of `answers`.
 * @returns certainty, 0 when the answer carries nothing usable.
 */
export declare function certaintyOf(answer: ProviderAnswer | undefined): number;
/**
 * Decision for a low-certainty answer.
 *
 * @param options - certainty, threshold and low-confidence action.
 * @returns whether the answer is low and the effective action.
 */
export declare function lowConfidence(options: {
    certainty: number;
    askBelow: number;
    onLowConfidence: 'ask' | 'allow' | 'deny' | 'log';
}): {
    low: boolean;
    action: 'ask' | 'allow' | 'deny' | 'log';
};
/**
 * Read a `noul` probability of "yes".
 *
 * @param answer - one entry of `answers`.
 * @returns probability from 0 to 1.
 */
export declare function yesOf(answer: ProviderAnswer | undefined): number;
/**
 * Read a `choice` probability for one criterion.
 *
 * @param answer - one entry of `answers`.
 * @param criterion - criterion name.
 * @returns probability from 0 to 1.
 */
export declare function choiceOf(answer: ProviderAnswer | undefined, criterion: string): number;
/**
 * Read a `score` value, keeping the decimals the model returned.
 *
 * @param answer - one entry of `answers`.
 * @returns the model score, 0 when absent.
 */
export declare function scoreOf(answer: ProviderAnswer | undefined): number;
