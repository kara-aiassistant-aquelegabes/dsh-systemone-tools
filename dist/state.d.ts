/**
 * State builders.
 *
 * The state is the whole input of a decision, and the gates are only as honest
 * as the text assembled here. Rules that hold for all of them:
 *
 * - evidence comes from the raw record (tool arguments and outputs), never from
 *   the agent's own summary;
 * - the state is bounded by a character budget, and the cut never splits a
 *   command in half without saying so;
 * - no private marker reaches the provider (the guard runs after this).
 */
import { clip, clipAround, clipTail, textOf } from './clip.js';
import type { SessionEvent } from './types.js';
export { clip, clipAround, clipTail, textOf };
/**
 * Evidence of the current turn together with the previous turn's tool output.
 *
 * A claim made at the end of turn N often rests on a measurement taken in turn
 * N-1, and the checker used to see only the current turn. Measured on
 * 2026-11-17: it returned `nao_sustentada` at 95% for a summary whose numbers
 * had been measured one turn earlier. The previous turn therefore travels with
 * the current one, in its own budget slice and without its assistant text, so
 * an old claim can never read as evidence.
 *
 * @param options - session events, turn, budget and tool filters.
 * @returns structured evidence text.
 */
export declare function turnEvidence(options: {
    events: readonly SessionEvent[];
    turn: number;
    budget: number;
    includeTools: readonly string[];
    excludeTools?: readonly string[];
}): string;
/**
 * The human input that gives a command its scope.
 *
 * The last `user/message` is the usual source, but a user/message event carries
 * the message itself in `data.content`; a plan approval and an answer to
 * `ask_user_question` arrive as `tool/result`, with their text in the matching
 * `tool/call` (the plan markdown, or the question and options). Reading only
 * `user/message` left the risk gate with an empty request for every command
 * the user had approved in a plan or answered through the question tool.
 *
 * @param options - session events, command being judged and character budget.
 * @returns request text, or an empty string when no human input is present.
 */
export declare function requestContext(options: {
    events: readonly SessionEvent[];
    command?: string;
    maxChars?: number;
}): string;
/**
 * Whether the current turn ended with a dismissed plan review.
 *
 * The review panel's "Request changes" closes the `exit_plan_mode` question
 * and ends the turn so the user can type the feedback themselves. The tool
 * result says the review was dismissed; there is no completion claim to grade,
 * so the conclusion checker must not add a step before that reply. Only the
 * latest `exit_plan_mode` result of the current turn counts: an approval later
 * in the same turn re-enables the checker, and an error result is not a
 * dismissal.
 *
 * @param options - session events and turn number.
 * @returns true when the latest plan review of the turn was dismissed.
 */
export declare function planReviewDismissed(options: {
    events: readonly SessionEvent[];
    turn: number;
}): boolean;
