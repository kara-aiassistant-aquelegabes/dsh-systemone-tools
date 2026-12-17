import type { JudgeFn } from '../judge.js';
import type { ConfigShape, PluginContext } from '../types.js';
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
