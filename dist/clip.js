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
export function clip(text, max) {
    const value = String(text ?? '');
    if (value.length <= max)
        return value;
    return `${value.slice(0, max)}\n[...truncated ${value.length - max} chars]`;
}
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
export function clipTail(text, max) {
    const value = String(text ?? '');
    if (value.length <= max)
        return value;
    return `[...truncated ${value.length - max} chars]\n${value.slice(value.length - max)}`;
}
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
export function clipAround(text, max, needle) {
    const value = String(text ?? '');
    if (value.length <= max)
        return value;
    let word = String(needle ?? '');
    let at = word.length > 0 ? value.indexOf(word) : -1;
    if (at < 0 && word.length > 0) {
        const tokens = word
            .split(/\s+/)
            .filter((token) => token.length >= 4)
            .sort((a, b) => b.length - a.length);
        for (const token of tokens) {
            const found = value.indexOf(token);
            if (found >= 0) {
                at = found;
                word = token;
                break;
            }
        }
    }
    if (at < 0)
        return clip(value, max);
    const half = Math.max(0, Math.floor((max - word.length) / 2));
    const start = Math.max(0, at - half);
    const end = Math.min(value.length, at + word.length + half);
    const prefix = start > 0 ? `[...truncated ${start} chars]\n` : '';
    const suffix = end < value.length ? `\n[...truncated ${value.length - end} chars]` : '';
    return `${prefix}${value.slice(start, end)}${suffix}`;
}
/**
 * Extract displayable text from message content blocks.
 *
 * @param content - message content blocks or plain string.
 * @returns joined text lines.
 */
export function textOf(content) {
    if (typeof content === 'string')
        return content;
    if (!Array.isArray(content))
        return '';
    return content
        .map((block) => {
        const record = block !== null && typeof block === 'object' ? block : undefined;
        if (record?.type === 'text' && typeof record.text === 'string')
            return record.text;
        return record?.type === 'image' ? '[image]' : '';
    })
        .filter(Boolean)
        .join('\n');
}
