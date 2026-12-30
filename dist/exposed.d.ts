import { resetWindows } from './rate-limit.js';
import type { JudgeFn } from './judge.js';
import type { WebSearchToolHandle } from './tool-support.js';
import type { AgentLike, ConfigShape, PluginContext, SkillRegistryService } from './types.js';
/** Dependencies passed by the plugin entry to the tool registry. */
export interface RegisterToolsDependencies {
    configOf: () => ConfigShape;
    judge: JudgeFn;
    record: (entry: Record<string, unknown>) => void;
    listTools: (agent?: AgentLike) => unknown[];
    skillsOf: () => SkillRegistryService | undefined;
    serviceOf?: (name: string) => unknown;
    webSearch?: WebSearchToolHandle;
    keyReady?: (envName: string) => Promise<boolean>;
}
/**
 * Register the tools on `ctx.tools` and return the sync and dispose handles.
 *
 * @param ctx - context that may carry the `tools` service.
 * @param gates - config reader, judge, recorder and visible-tool lister.
 * @returns handles that reconcile tool registration and release it.
 */
export declare function registerTools(ctx: PluginContext, gates: RegisterToolsDependencies): {
    sync: () => void;
    dispose: () => void;
};
export { resetWindows };
