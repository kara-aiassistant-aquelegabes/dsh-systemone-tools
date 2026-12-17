import type { JudgeFn } from '../judge.js';
import type { ConfigShape, PluginContext, ToolRegistryService } from '../types.js';
/**
 * Mount the tool fit gate listener on one plugin context.
 *
 * @param ctx - plugin context with the pre-step hook.
 * @param deps - effective config reader, shared judge and tool registry getter.
 */
export declare function mountToolFitGate(ctx: PluginContext, deps: {
    configOf: () => ConfigShape;
    judge: JudgeFn;
    toolsOf: () => ToolRegistryService | undefined;
}): void;
