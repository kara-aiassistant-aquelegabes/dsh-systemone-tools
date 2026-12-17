import type { ConfigShape, JudgeOutcome, PluginContext, Questions } from './types.js';
/** Judge callable produced by `createJudge`. */
export interface JudgeFn {
    (tool: string, state: string, questions: Questions, signal?: AbortSignal, overrides?: {
        model?: string;
    }): Promise<JudgeOutcome>;
}
/** Clear the verdict cache (tests only). */
export declare function resetJudgeCache(): void;
/**
 * Resolve the provider key from the credential store, then the environment.
 *
 * @param ctx - plugin context with an optional credentials service.
 * @param envName - credential or environment variable name.
 * @returns key value or undefined.
 */
export declare function resolveKey(ctx: PluginContext, envName: string): Promise<string | undefined>;
/**
 * Create the judge closure for one plugin mount.
 *
 * @param ctx - plugin context.
 * @param configOf - effective configuration reader.
 * @returns judge function shared by the gates and the on-demand tools.
 */
export declare function createJudge(ctx: PluginContext, configOf: () => ConfigShape): JudgeFn;
