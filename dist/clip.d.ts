/**
 * Text bounds and content extraction shared by the gates.
 *
 * The state is the whole input of a decision, and the gates are only as honest
 * as the text assembled from it. These helpers keep every state bounded while
 * preserving the end that carries the result and exit status.
 */
/**
 * Truncate text at the head, marking how many characters were cut.
 *
 * @param text - source text.
 * @param max - character ceiling.
 * @returns bounded text.
 */
export declare function clip(text: unknown, max: number): string;
/**
 * Keep the end of a text instead of the beginning.
 *
 * A command line is read from the start; a command's output is read from the
 * end, where the result and the exit status sit. Measured on 2026-12-07: with
 * the head-keeping clip, a turn with fifteen tool outputs kept 0 to 6 and lost
 * 7 to 14, so a closing claim that cited the last measurement reached the
 * conclusion checker with no evidence behind it at all.
 *
 * @param text - source text.
 * @param max - character ceiling.
 * @returns bounded text keeping the tail.
 */
export declare function clipTail(text: unknown, max: number): string;
/**
 * Keep the middle of a text around a needle when it fits nowhere else.
 *
 * A plan approved by the user can be longer than the risk gate's budget for
 * the request. The command that matters usually sits in one section of that
 * plan, so cutting around the command keeps the evidence the model needs.
 *
 * @param text - source text.
 * @param max - character ceiling.
 * @param needle - command or token to keep near the center.
 * @returns bounded text around the needle.
 */
export declare function clipAround(text: unknown, max: number, needle?: string): string;
/**
 * Extract displayable text from message content blocks.
 *
 * @param content - message content blocks or plain string.
 * @returns joined text lines.
 */
export declare function textOf(content: unknown): string;
