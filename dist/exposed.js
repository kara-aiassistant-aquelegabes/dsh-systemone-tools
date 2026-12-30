/**
 * Registration of the eight model-callable tools.
 *
 * Keeps the registered set synchronized with the visibility switches: the
 * master `tools.enabled` and the per-tool booleans under `tools`, applied on
 * `loader/volatile-update` without duplicating definitions.
 */
import { buildToolDefinitions } from './tool-definitions.js';
import { resetWindows } from './rate-limit.js';
/**
 * Register the tools on `ctx.tools` and return the sync and dispose handles.
 *
 * @param ctx - context that may carry the `tools` service.
 * @param gates - config reader, judge, recorder and visible-tool lister.
 * @returns handles that reconcile tool registration and release it.
 */
export function registerTools(ctx, gates) {
    if (ctx.tools === undefined) {
        return { sync() { }, dispose() { } };
    }
    const definitions = buildToolDefinitions(gates);
    const disposers = new Map();
    /** Register or remove tools so the registry matches the visibility switches. */
    function sync() {
        const config = gates.configOf();
        const master = config?.tools?.enabled !== false;
        for (const [key, definition] of Object.entries(definitions)) {
            const wanted = master && config?.tools?.[key] !== false;
            const active = disposers.has(key);
            if (wanted && !active) {
                const dispose = ctx.tools?.register(definition);
                disposers.set(key, typeof dispose === 'function' ? dispose : () => { });
            }
            else if (!wanted && active) {
                const dispose = disposers.get(key);
                disposers.delete(key);
                try {
                    dispose?.();
                }
                catch {
                    // The scope may already be unwinding.
                }
            }
        }
    }
    /** Remove every registered tool. */
    function dispose() {
        for (const destroy of disposers.values()) {
            try {
                destroy();
            }
            catch {
                // The scope may already be unwinding.
            }
        }
        disposers.clear();
    }
    return { sync, dispose };
}
export { resetWindows };
