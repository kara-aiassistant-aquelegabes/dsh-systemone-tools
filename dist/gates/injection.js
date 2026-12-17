/**
 * External-content injection filter listener.
 *
 * Runs on `tools/post-execute`: the returned text is split into candidate
 * blocks, each candidate is judged, and explicit instructions are replaced by
 * a marker before the model sees the content.
 */
import { logDirOf, makeRecorder } from '../log.js';
import { isSubagent } from '../session.js';
import { textOf } from '../state.js';
import * as injection from '../tools/injection.js';
/**
 * Read the origin of a tool call for the injection state.
 *
 * @param args - raw tool arguments.
 * @returns URL, path or clipped argument text.
 */
function sourceOf(args) {
    if (args === null || typeof args !== 'object')
        return '(unknown)';
    const record = args;
    const candidate = record.url ?? record.href ?? record.command;
    if (typeof candidate === 'string')
        return candidate;
    try {
        return JSON.stringify(args).slice(0, 200);
    }
    catch {
        return '(unknown)';
    }
}
/**
 * Mount the injection filter listener on one plugin context.
 *
 * @param ctx - plugin context with the tool hooks.
 * @param deps - effective config reader and shared judge.
 */
export function mountInjectionGate(ctx, deps) {
    const logger = ctx.logger?.('systemone-tools');
    ctx.on('tools/post-execute', async (exec, result, next) => {
        try {
            const config = deps.configOf();
            const section = config.injection;
            if (section?.enabled !== true)
                return await next();
            if (section.runInSubagents === false && isSubagent(exec.agent, logger))
                return await next();
            if (exec.name === undefined || !section.tools.includes(exec.name))
                return await next();
            if (result?.isError === true)
                return await next();
            const text = textOf(result.content);
            if (text.trim().length === 0)
                return await next();
            const candidates = injection.blocks(text, section);
            if (candidates.length === 0)
                return await next();
            const originals = text.split(/\n\s*\n/).map((part) => part.trim());
            const deadline = Date.now() + section.budgetMs;
            const verdicts = [];
            for (const candidate of candidates) {
                if (Date.now() > deadline)
                    break;
                const state = `ORIGIN:\n${sourceOf(exec.arguments)}\nEXCERPT:\n${candidate.text}`;
                const outcome = await deps.judge('injection', state, injection.questions, exec.signal);
                if (outcome.answers === undefined)
                    continue;
                verdicts.push({ index: candidate.index, ...injection.decide(outcome.answers, section) });
            }
            const changed = verdicts.filter((verdict) => verdict.action !== 'keep');
            if (changed.length === 0)
                return await next();
            const { text: rewritten, removed, noted } = injection.rewrite(text, verdicts, originals);
            makeRecorder(logDirOf(config), config.log?.enabled !== false)({
                kind: 'decision',
                tool: 'injection',
                action: removed > 0 ? 'remove' : 'note',
                removed,
                noted,
                judged: verdicts.length,
                candidates: candidates.length,
            });
            return { kind: 'accept', content: [{ type: 'text', text: rewritten }] };
        }
        catch (error) {
            logger?.warn?.(`injection filter failed: ${error instanceof Error ? error.message : String(error)}`);
            return await next();
        }
    });
}
