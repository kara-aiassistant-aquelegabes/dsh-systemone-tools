import type { JudgeFn } from '../judge.js';
import type { ConfigShape, PluginContext, SkillRegistryService } from '../types.js';
/**
 * Mount the skill fit gate listener on one plugin context.
 *
 * @param ctx - plugin context with the pre-step hook.
 * @param deps - effective config reader, shared judge and skill registry getter.
 */
export declare function mountSkillFitGate(ctx: PluginContext, deps: {
    configOf: () => ConfigShape;
    judge: JudgeFn;
    skillsOf: () => SkillRegistryService | undefined;
}): void;
