import type { Logger, PluginContext } from './types.js';
/** Skill name shown in the session catalog. */
export declare const SKILL_NAME = "systemone-tools";
/** Trigger description shown in the session catalog. */
export declare const SKILL_DESCRIPTION = "Use when deciding whether to call one of the eight System One tools (systemone_command_risk, systemone_conclusion_check, systemone_injection_scan, systemone_decide, systemone_tool_fit, systemone_skill_fit, systemone_plugin_audit, systemone_web_search_config), when you installed or are about to install a plugin and need a static audit, when you need to inspect or change the configurable web search providers (Tavily and Exa), or when a System One tool-fit, skill-fit or conclusion notice appears. Explains each tool, when to use it, what it returns and when a probability is not worth a call.";
/**
 * Register the embedded skill on a context that carries `skills`.
 *
 * @param ctx - context with the skill registry service.
 * @param logger - optional logger for a failing skill read or registration.
 * @returns the registry disposer, or undefined when registration failed.
 */
export declare function registerSystemoneSkill(ctx: PluginContext, logger?: Logger): (() => void) | undefined;
