import { Config } from './config.js';
import { resetJudgeCache } from './judge.js';
import type { PluginContext } from './types.js';
export declare const name = "systemone-tools";
export { Config, resetJudgeCache };
/**
 * Mount the five gates, the embedded skill, the model route and the on-demand tools.
 *
 * @param ctx - cordis context.
 * @param applied - configuration resolved by the loader.
 */
export declare function apply(ctx: PluginContext, applied?: unknown): void;
