import type { Logger, PluginContext } from './types.js';
/** Skill name shown in the session catalog. */
export declare const SKILL_NAME = "systemone-tools";
/** Trigger description shown in the session catalog. */
export declare const SKILL_DESCRIPTION = "Use when deciding whether to call a System One tool (systemone_command_risk, systemone_conclusion_check, systemone_injection_scan, systemone_decide, systemone_tool_fit, systemone_skill_fit) or when a System One tool-fit, skill-fit or conclusion notice appears. Explains each tool, when it can be used, what it returns and when a probability is not worth a call.";
/**
 * Register the embedded skill on a context that carries `skills`.
 *
 * @param ctx - context with the skill registry service.
 * @param logger - optional logger for a failing skill read or registration.
 * @returns the registry disposer, or undefined when registration failed.
 */
export declare function registerSystemoneSkill(ctx: PluginContext, logger?: Logger): (() => void) | undefined;
