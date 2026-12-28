import type { JudgeFn } from '../judge.js';
import type { ConfigShape, PluginContext, ToolHookPayload } from '../types.js';
/**
 * Read only the host of the source URL for the activity log.
 *
 * @param exec - tool call payload.
 * @returns host without scheme, path or query, or null.
 */
export declare function originHostOf(exec: ToolHookPayload): string | null;
/**
 * Mount the injection filter listener on one plugin context.
 *
 * @param ctx - plugin context with the tool hooks.
 * @param deps - effective config reader and shared judge.
 */
export declare function mountInjectionGate(ctx: PluginContext, deps: {
    configOf: () => ConfigShape;
    judge: JudgeFn;
}): void;
