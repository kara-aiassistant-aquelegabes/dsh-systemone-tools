/**
 * Conclusion checker.
 *
 * Runs on `agent/turn-stopping`. One typed question decides whether the final
 * message claims work is done, and whether the turn's raw tool output backs
 * that claim. A `nao_sustentada` verdict steers the agent into one more step,
 * which is the only way to keep a turn open in this harness.
 */
import type { AnswerMap, ConclusionConfig, Questions } from '../types.js';
/** Gate identifier used in logs and circuit breaker keys. */
export declare const id = "conclusion";
/** Typed question that grades a final completion claim. */
export declare const questions: Questions;
/** Decision returned by the conclusion checker. */
export interface ConclusionDecision {
    action: 'allow' | 'steer' | 'log';
    unsupported: number;
    certainty: number;
    reason?: string;
}
/**
 * Cheap pre-filter: a turn with no tool call cannot have evidence, and a final
 * message that does not look like a completion claim is not worth a call.
 * The typed question still decides; this only avoids obvious waste.
 *
 * @param options - whether the turn had tool calls and its final text.
 * @returns whether the turn deserves a provider call.
 */
export declare function shouldJudge(options: {
    hadToolCalls: boolean;
    finalText: string;
}): boolean;
/**
 * Turn the typed answer into a conclusion policy action.
 *
 * @param answer - answers of the provider response.
 * @param config - conclusion section with `blockBelow`.
 * @param askBelow - global certainty threshold.
 * @returns allow, steer or log with the measured probabilities.
 */
export declare function decide(answer: AnswerMap, config: Pick<ConclusionConfig, 'blockBelow'>, askBelow: number): ConclusionDecision;
