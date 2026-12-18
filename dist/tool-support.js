/**
 * Recursively drop undefined fields so the result satisfies the JSON schema.
 *
 * @param value - freshly built tool result.
 * @returns JSON-safe value.
 */
export function jsonSafe(value) {
    if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return value;
    }
    if (Array.isArray(value))
        return value.map(jsonSafe);
    if (typeof value === 'object') {
        const result = {};
        for (const [key, child] of Object.entries(value)) {
            if (child !== undefined)
                result[key] = jsonSafe(child);
        }
        return result;
    }
    return null;
}
/** Round a number to three decimals for the wire. */
export function round(value) {
    return Math.round(value * 1000) / 1000;
}
/** Render a tool result value as pretty JSON text. */
export function renderJson(_args, value) {
    return [{ type: 'text', text: JSON.stringify(value, null, 2) }];
}
/** Cast the harness agent into the narrow structural view the tools use. */
export function agentOf(exec) {
    return exec.agent;
}
