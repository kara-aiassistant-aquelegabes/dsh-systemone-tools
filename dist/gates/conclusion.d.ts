import type { JudgeFn } from '../judge.js';
import type { ConfigShape, PluginContext } from '../types.js';
/**
 * Mount the conclusion checker listener on one plugin context.
 *
 * @param ctx - plugin context with the turn-stopping hook.
 * @param deps - effective config reader and shared judge.
 */
export declare function mountConclusionGate(ctx: PluginContext, deps: {
    configOf: () => ConfigShape;
    judge: JudgeFn;
}): void;
