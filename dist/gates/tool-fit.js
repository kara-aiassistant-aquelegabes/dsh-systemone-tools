/**
 * Tool fit gate listener.
 *
 * On the first step carrying a human user message, scores the tools visible
 * to the agent against that request and appends one advisory notice to the
 * accepted step. The notice only recommends tools; it never executes or
 * restricts them.
 */
import crypto from 'node:crypto';
import { logDirOf, makeRecorder } from '../log.js';
import { pct } from '../policy.js';
import { isSubagent } from '../session.js';
import * as toolFit from '../tools/tool-fit.js';
/** DSH notices that reuse `source.kind: "user"` but were not typed by a human. */
const SYNTHETIC_USER_NOTICES = [
    /^Continue task tree .+ from its saved progress\./,
    /^User removed task tree .+ from this session\./,
    /^Reference attachments for the goal objective\.$/,
];
/**
 * Extract user-authored text from the claimed messages, ignoring notices.
 *
 * @param messages - messages of the pre-step payload.
 * @returns joined human request text.
 */
function humanRequestOf(messages) {
    if (!Array.isArray(messages))
        return '';
    const parts = [];
    for (const message of messages) {
        if (message?.role !== 'user' || message?.source?.kind !== 'user')
            continue;
        const content = message.content;
        const text = typeof content === 'string'
            ? content.trim()
            : Array.isArray(content)
                ? content
                    .filter((block) => block?.type === 'text' && typeof block.text === 'string')
                    .map((block) => block.text ?? '')
                    .join('\n')
                    .trim()
                : '';
        if (text.length === 0 || SYNTHETIC_USER_NOTICES.some((pattern) => pattern.test(text)))
            continue;
        parts.push(text);
    }
    return parts.join('\n');
}
/**
 * Build the advisory notice appended to the accepted step.
 *
 * @param selected - tools selected by the fitter.
 * @returns injected user message with the advisory list.
 */
function toolFitNotice(selected) {
    const list = selected.map((entry) => `${entry.name} (${pct(entry.probability)})`).join(', ');
    const text = `[systemone tool fit] Tools available in this context that fit the user request: ${list}. Prefer calling them directly when they fit; this recommendation is advisory.`;
    return {
        id: crypto.randomUUID(),
        role: 'user',
        content: [{ type: 'text', text }],
        source: {
            kind: 'systemone-tool-fit',
            form: 'notice',
            summary: `tool fit suggested ${selected.map((entry) => entry.name).join(', ')}`.slice(0, 120),
        },
    };
}
/**
 * Mount the tool fit gate listener on one plugin context.
 *
 * @param ctx - plugin context with the pre-step hook.
 * @param deps - effective config reader, shared judge and tool registry getter.
 */
export function mountToolFitGate(ctx, deps) {
    const logger = ctx.logger?.('systemone-tools');
    ctx.on('agent/pre-step', async (payload, next) => {
        const decision = await next();
        try {
            if (decision?.kind === 'reject' || payload?.signal?.aborted)
                return decision;
            const config = deps.configOf();
            const section = config.toolFit;
            if (section?.enabled !== true)
                return decision;
            if (section.runInSubagents === false && isSubagent(payload?.agent, logger))
                return decision;
            const request = humanRequestOf(payload?.messages);
            const toolsService = deps.toolsOf();
            if (request.length === 0 || typeof toolsService?.getAll !== 'function')
                return decision;
            const tools = toolsService.getAll(payload.agent);
            if (!Array.isArray(tools) || tools.length === 0)
                return decision;
            const outcome = await toolFit.scoreTools({
                tools,
                request,
                config: section,
                judge: deps.judge,
                signal: payload.signal,
                judgeTool: 'toolFit',
            });
            if (outcome.ok !== true)
                return decision;
            if (outcome.offered === 0)
                return decision;
            const record = makeRecorder(logDirOf(config), config.log?.enabled !== false);
            const threshold = section.fitAbove;
            if (outcome.selected.length === 0) {
                record({
                    kind: 'decision',
                    tool: 'toolFit',
                    action: 'none',
                    offered: outcome.offered,
                    evaluated: outcome.evaluated,
                    threshold,
                    ...(outcome.model === undefined ? {} : { model: outcome.model }),
                });
                return decision;
            }
            record({
                kind: 'decision',
                tool: 'toolFit',
                action: 'suggest',
                selected: outcome.selected.map((entry) => entry.name),
                offered: outcome.offered,
                evaluated: outcome.evaluated,
                threshold,
                ...(outcome.model === undefined ? {} : { model: outcome.model }),
            });
            return { ...decision, messages: [...(decision.messages ?? []), toolFitNotice(outcome.selected)] };
        }
        catch (error) {
            logger?.warn?.(`tool fit gate failed: ${error instanceof Error ? error.message : String(error)}`);
            return decision;
        }
    });
}
