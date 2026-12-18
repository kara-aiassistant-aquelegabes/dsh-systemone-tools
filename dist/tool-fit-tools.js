/**
 * Fit tools: tool fit and skill fit on demand.
 *
 * Both score a live registry catalog against the request the caller passes
 * and return the selected entries. They recommend entries; they never execute
 * tools or load skills.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { gateEnabled } from './gates/switch.js';
import { admit } from './rate-limit.js';
import { cwdOf } from './session.js';
import { agentOf, jsonSafe, renderJson } from './tool-support.js';
import * as skillFit from './tools/skill-fit.js';
import * as toolFit from './tools/tool-fit.js';
/**
 * Build the tool fit and skill fit definitions.
 *
 * @param deps - config reader, judge, audit recorder, tool lister and skill registry getter.
 * @returns definitions keyed by tool switch name.
 */
export function buildFitToolDefinitions(deps) {
    const { configOf, judge, record, listTools, skillsOf } = deps;
    return {
        toolFit: defineTool({
            name: 'systemone_tool_fit',
            description: 'Ranks the tools available in this context against a user request with the calibrated decision model and returns the tools whose fit probability crosses the threshold. A request can match several tools. Use it when you are unsure which available tool applies, or when a request may need more than one tool. It recommends tools; it does not execute them.',
            parameters: {
                request: {
                    type: 'string',
                    required: true,
                    description: 'The user request text to match against the available tools.',
                },
            },
            output: { schema: { type: 'json' }, render: renderJson },
            async execute(args, exec) {
                const config = configOf();
                const section = config.toolFit;
                if (!gateEnabled(config, 'toolFit'))
                    return jsonSafe({ action: 'unavailable', reason: 'tool fit gate off' });
                const request = String(args?.request ?? '').trim();
                if (request.length === 0) {
                    return jsonSafe({ action: 'invalid', reason: 'empty request: pass the user request text' });
                }
                let tools = [];
                try {
                    tools = typeof listTools === 'function' ? listTools(agentOf(exec)) : [];
                }
                catch (error) {
                    return jsonSafe({
                        action: 'unavailable',
                        reason: `tool registry unavailable: ${error instanceof Error ? error.message : String(error)}`,
                    });
                }
                if (toolFit.catalog(tools, section).length === 0) {
                    return jsonSafe({
                        resolved: false,
                        tools: [],
                        offered: 0,
                        evaluated: 0,
                        threshold: section.fitAbove,
                        reason: 'no model-callable tools in this context',
                    });
                }
                const sessionKey = agentOf(exec)?.session?.id ?? 'global';
                if (!admit(`toolFit:${sessionKey}`, section.maxPerMinute)) {
                    return jsonSafe({
                        action: 'unavailable',
                        reason: `limit of ${section.maxPerMinute} tool fit calls per minute in this session; use what you already know`,
                    });
                }
                const outcome = await toolFit.scoreTools({
                    tools,
                    request,
                    config: section,
                    judge,
                    signal: exec.signal,
                    judgeTool: 'toolFitTool',
                });
                if (outcome.ok !== true) {
                    return jsonSafe({ action: 'unavailable', reason: String(outcome.reason ?? 'no answer') });
                }
                const threshold = section.fitAbove;
                if (outcome.offered === 0) {
                    return jsonSafe({
                        resolved: false,
                        tools: [],
                        offered: 0,
                        evaluated: 0,
                        threshold,
                        reason: 'no model-callable tools in this context',
                    });
                }
                record({
                    kind: 'decision',
                    tool: 'toolFitTool',
                    action: outcome.selected.length > 0 ? 'match' : 'none',
                    selected: outcome.selected.map((entry) => entry.name),
                    offered: outcome.offered,
                    evaluated: outcome.evaluated,
                    threshold,
                    ...(outcome.model === undefined ? {} : { model: outcome.model }),
                });
                return jsonSafe({
                    resolved: outcome.selected.length > 0,
                    tools: outcome.selected,
                    offered: outcome.offered,
                    evaluated: outcome.evaluated,
                    threshold,
                    ...(outcome.model === undefined ? {} : { model: outcome.model }),
                });
            },
        }),
        skillFit: defineTool({
            name: 'systemone_skill_fit',
            description: 'Ranks the model-invocable skills available in this context against a user request with the calibrated decision model and returns the skills whose fit probability crosses the threshold. A request can match several skills. Use it when you are unsure which available skill applies, or before acting on a request that may match a skill. It recommends skills; load a suggested skill with the skill tool, and it does not execute anything.',
            parameters: {
                request: {
                    type: 'string',
                    required: true,
                    description: 'The user request text to match against the available skills.',
                },
            },
            output: { schema: { type: 'json' }, render: renderJson },
            async execute(args, exec) {
                const config = configOf();
                const section = config.skillFit;
                if (!gateEnabled(config, 'skillFit'))
                    return jsonSafe({ action: 'unavailable', reason: 'skill fit gate off' });
                const request = String(args?.request ?? '').trim();
                if (request.length === 0) {
                    return jsonSafe({ action: 'invalid', reason: 'empty request: pass the user request text' });
                }
                const skillsService = skillsOf();
                if (typeof skillsService?.list !== 'function') {
                    return jsonSafe({ action: 'unavailable', reason: 'skill registry unavailable' });
                }
                const agent = agentOf(exec);
                let skills = [];
                try {
                    skills = await skillsService.list({
                        cwd: cwdOf(agent),
                        scope: agent,
                        signal: exec.signal,
                    });
                }
                catch (error) {
                    return jsonSafe({
                        action: 'unavailable',
                        reason: `skill registry unavailable: ${error instanceof Error ? error.message : String(error)}`,
                    });
                }
                if (skillFit.catalog(skills, section).length === 0) {
                    return jsonSafe({
                        resolved: false,
                        skills: [],
                        offered: 0,
                        evaluated: 0,
                        threshold: section.fitAbove,
                        reason: 'no model-invocable skills in this context',
                    });
                }
                const sessionKey = agentOf(exec)?.session?.id ?? 'global';
                if (!admit(`skillFit:${sessionKey}`, section.maxPerMinute)) {
                    return jsonSafe({
                        action: 'unavailable',
                        reason: `limit of ${section.maxPerMinute} skill fit calls per minute in this session; use what you already know`,
                    });
                }
                const outcome = await skillFit.scoreSkills({
                    skills,
                    request,
                    config: section,
                    judge,
                    signal: exec.signal,
                    judgeTool: 'skillFitTool',
                });
                if (outcome.ok !== true) {
                    return jsonSafe({ action: 'unavailable', reason: String(outcome.reason ?? 'no answer') });
                }
                const threshold = section.fitAbove;
                if (outcome.offered === 0) {
                    return jsonSafe({
                        resolved: false,
                        skills: [],
                        offered: 0,
                        evaluated: 0,
                        threshold,
                        reason: 'no model-invocable skills in this context',
                    });
                }
                record({
                    kind: 'decision',
                    tool: 'skillFitTool',
                    action: outcome.selected.length > 0 ? 'match' : 'none',
                    selected: outcome.selected.map((entry) => entry.name),
                    offered: outcome.offered,
                    evaluated: outcome.evaluated,
                    threshold,
                    ...(outcome.model === undefined ? {} : { model: outcome.model }),
                });
                return jsonSafe({
                    resolved: outcome.selected.length > 0,
                    skills: outcome.selected,
                    offered: outcome.offered,
                    evaluated: outcome.evaluated,
                    threshold,
                    ...(outcome.model === undefined ? {} : { model: outcome.model }),
                });
            },
        }),
    };
}
