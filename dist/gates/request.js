/** DSH notices that reuse `source.kind: "user"` but were not typed by a human. */
export const SYNTHETIC_USER_NOTICES = [
    /^Continue task tree .+ from its saved progress\./,
    /^User removed task tree .+ from this session\./,
    /^Reference attachments for the goal objective\.$/,
];
/**
 * Extract user-authored text from the claimed messages, ignoring notices.
 *
 * @param messages - messages of the pre-step payload.
 * @returns joined human request text.
 */
export function humanRequestOf(messages) {
    if (!Array.isArray(messages))
        return '';
    const parts = [];
    for (const message of messages) {
        if (message?.role !== 'user' || message?.source?.kind !== 'user')
            continue;
        const content = message.content;
        const text = typeof content === 'string'
            ? content.trim()
            : Array.isArray(content)
                ? content
                    .filter((block) => block?.type === 'text' && typeof block.text === 'string')
                    .map((block) => block.text ?? '')
                    .join('\n')
                    .trim()
                : '';
        if (text.length === 0 || SYNTHETIC_USER_NOTICES.some((pattern) => pattern.test(text)))
            continue;
        parts.push(text);
    }
    return parts.join('\n');
}
