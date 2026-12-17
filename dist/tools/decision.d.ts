import type { AnswerMap, FreeConfig, Questions } from '../types.js';
/** Tool identifier used in logs and audit records. */
export declare const id = "decision";
/** Question name the plugin owns; the endpoint echoes it back as the answer key. */
export declare const QUESTION = "decisao";
/** One named alternative of a choice consultation. */
export interface DecisionOption {
    id: string;
    meaning: string;
}
/** Decision returned by the free consultation. */
export interface DecisionResult {
    action: string;
    choice?: string;
    probability?: number;
    probabilities?: Record<string, number>;
    certainty?: number;
    threshold: number;
    reason?: string;
}
/**
 * Build the typed question set the endpoint expects.
 *
 * The caller's wording travels verbatim, so a question written in Portuguese
 * stays Portuguese. Only the `noul` shape gains one line, because the endpoint
 * has to be told that the probability it returns is the probability of yes.
 *
 * @param options - caller question and optional named alternatives.
 * @returns the question set keyed by `decisao`.
 */
export declare function buildQuestions(options: {
    question?: string;
    options?: readonly DecisionOption[] | undefined;
}): Questions;
/**
 * The state is exactly what the caller passed, bounded.
 *
 * @param options - caller state and character ceiling.
 * @returns bounded state text.
 */
export declare function buildState(options: {
    state: string;
    maxChars: number;
}): string;
/**
 * Shape check that runs before any provider call.
 *
 * A rejected call costs nothing and says what to fix, which is the whole point:
 * every bad argument here would otherwise be a paid round trip.
 *
 * @param args - caller arguments to validate.
 * @param config - free section with the option ceiling.
 * @returns either the normalized options or the rejection reason.
 */
export declare function validate(args: {
    state?: unknown;
    question?: unknown;
    options?: unknown;
}, config: Pick<FreeConfig, 'maxOptions'>): {
    ok: true;
    options: DecisionOption[] | undefined;
} | {
    ok: false;
    reason: string;
};
/**
 * Turn the typed answer into one decision.
 *
 * @param answers - answers of the provider response.
 * @param options - caller question, certainty floor and low-confidence behavior.
 * @returns the decision with probabilities and threshold.
 */
export declare function decide(answers: AnswerMap, options: {
    question: string;
    confirmBelow?: number;
    onLowConfidence?: 'confirm' | 'return';
}): DecisionResult;
