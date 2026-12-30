/**
 * Embedded `systemone-tools` skill.
 *
 * The plugin registers one runtime skill explaining the eight System One
 * tools and the automatic gates. The body ships as a packaged asset and is
 * read on mount, so the skill catalog shows the current text without a
 * rebuild.
 */
import fs from 'node:fs';
import type { Logger, PluginContext } from './types.js';

/** Skill name shown in the session catalog. */
export const SKILL_NAME = 'systemone-tools';

/** Trigger description shown in the session catalog. */
export const SKILL_DESCRIPTION =
  'Use when deciding whether to call one of the eight System One tools (systemone_command_risk, systemone_conclusion_check, systemone_injection_scan, systemone_decide, systemone_tool_fit, systemone_skill_fit, systemone_plugin_audit, systemone_web_search_config), when you installed or are about to install a plugin and need a static audit, when you need to inspect or change the configurable web search providers (Tavily and Exa), or when a System One tool-fit, skill-fit or conclusion notice appears. Explains each tool, when to use it, what it returns and when a probability is not worth a call.';

/** Packaged skill body path. */
const SKILL_BODY_URL = new URL('../assets/systemone-tools.md', import.meta.url);

/**
 * Register the embedded skill on a context that carries `skills`.
 *
 * @param ctx - context with the skill registry service.
 * @param logger - optional logger for a failing skill read or registration.
 * @returns the registry disposer, or undefined when registration failed.
 */
export function registerSystemoneSkill(ctx: PluginContext, logger?: Logger): (() => void) | undefined {
  try {
    const content = `${fs.readFileSync(SKILL_BODY_URL, 'utf8').trimEnd()}\n`;
    const dispose = ctx.skills?.register({
      name: SKILL_NAME,
      description: SKILL_DESCRIPTION,
      content,
      source: 'runtime',
      provider: 'systemone-tools',
    });
    return typeof dispose === 'function' ? dispose : undefined;
  } catch (error) {
    logger?.warn?.(`systemone skill registration failed: ${error instanceof Error ? error.message : String(error)}`);
    return undefined;
  }
}
