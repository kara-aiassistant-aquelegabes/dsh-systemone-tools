/**
 * External-content injection filter listener.
 *
 * Runs on `tools/post-execute`: the effective result is cleaned and scanned by
 * deterministic rules, candidate paragraphs are judged by the decision model,
 * and the combined verdict removes or annotates paragraphs before the entire
 * text is wrapped in a fresh canary fence.
 */
import { logDirOf, makeRecorder } from '../log.js';
import * as injection from '../tools/injection.js';
import { fenceExternal, rebuildTextBlocks, rewriteParagraphs, textBlocksText } from '../tools/injection-content.js';
import { gateApplies } from './switch.js';
/**
 * Read the origin of a tool call for the injection state sent to the model.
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
 * Read only the host of the source URL for the activity log.
 *
 * @param exec - tool call payload.
 * @returns host without scheme, path or query, or null.
 */
export function originHostOf(exec) {
    const args = exec.arguments;
    const candidate = args?.url ?? args?.href;
    if (typeof candidate !== 'string')
        return null;
    try {
        const parsed = new URL(candidate);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')
            return null;
        return parsed.host.length > 0 ? parsed.host.slice(0, 120) : null;
    }
    catch {
        return null;
    }
}
/**
 * Mount the injection filter listener on one plugin context.
 *
 * @param ctx - plugin context with the tool hooks.
 * @param deps - effective config reader and shared judge.
 */
export function mountInjectionGate(ctx, deps) {
    const logger = ctx.logger;
    ctx.on('tools/post-execute', async (exec, result, next) => {
        const config = deps.configOf();
        const section = config.injection;
        if (!gateApplies(config, 'injection', exec.agent, logger))
            return await next();
        if (exec.name === undefined || !section.tools.includes(exec.name))
            return await next();
        if (result?.isError === true)
            return await next();
        let downstream;
        try {
            downstream = (await next());
        }
        catch (error) {
            logger?.warn?.(`injection filter failed: ${error instanceof Error ? error.message : String(error)}`);
            throw error;
        }
        try {
            if (downstream?.kind === 'block')
                return downstream;
            const hasDecisionContent = Array.isArray(downstream?.content);
            if (!hasDecisionContent && downstream?.value !== undefined && downstream.value !== null)
                return downstream;
            const blocks = hasDecisionContent
                ? downstream?.content
                : Array.isArray(result?.content)
                    ? result.content
                    : [];
            const rawText = textBlocksText(blocks);
            if (rawText.trim().length === 0)
                return downstream ?? { kind: 'accept' };
            const analysis = injection.analyze(rawText, section);
            const verdicts = new Map();
            for (const paragraph of analysis.paragraphs) {
                const verdict = injection.ruleVerdict(paragraph.index, paragraph.findings);
                if (verdict.action !== 'keep')
                    verdicts.set(paragraph.index, verdict);
            }
            const deadline = Date.now() + section.budgetMs;
            let judged = 0;
            let model;
            for (const candidate of analysis.candidates) {
                if (Date.now() > deadline)
                    break;
                const state = `ORIGIN:\n${sourceOf(exec.arguments)}\nEXCERPT:\n${candidate.text}`;
                const outcome = await deps.judge('injection', state, injection.questions, exec.signal);
                if (outcome.answers === undefined)
                    continue;
                judged += 1;
                if (outcome.model !== undefined)
                    model = outcome.model;
                const answer = injection.decide(outcome.answers, section);
                const paragraph = analysis.paragraphs[candidate.index];
                const rule = injection.ruleVerdict(candidate.index, paragraph?.findings ?? []);
                const merged = injection.mergeVerdicts(candidate.index, rule, { index: candidate.index, ...answer });
                if (merged.action === 'keep')
                    verdicts.delete(candidate.index);
                else
                    verdicts.set(candidate.index, merged);
            }
            const { text: rewritten, removed, noted } = rewriteParagraphs(analysis.cleanedText, [...verdicts.values()]);
            const truncationNotice = analysis.truncated
                ? '[injection filter: rule scan truncated; the remaining text was not inspected]\n'
                : '';
            const fencedText = `${truncationNotice}${fenceExternal(rewritten)}`;
            const newBlocks = rebuildTextBlocks(blocks, fencedText);
            const rules = analysis.findings.map((finding) => finding.ruleId);
            const risk = removed > 0
                ? 'high'
                : noted > 0 || analysis.truncated
                    ? 'medium'
                    : analysis.sanitized || rules.length > 0
                        ? 'low'
                        : 'none';
            if (removed > 0 || noted > 0 || rules.length > 0 || analysis.sanitized || analysis.truncated) {
                makeRecorder(logDirOf(config), config.log?.enabled !== false)({
                    kind: 'decision',
                    tool: 'injection',
                    source: 'gate',
                    target: exec.name,
                    originHost: originHostOf(exec),
                    action: removed > 0 ? 'remove' : noted > 0 ? 'note' : 'clean',
                    risk,
                    rules,
                    removed,
                    noted,
                    judged,
                    candidates: analysis.candidates.length,
                    sanitized: analysis.sanitized,
                    fenced: true,
                    truncated: analysis.truncated,
                    ...(model === undefined ? {} : { model }),
                });
            }
            return {
                kind: 'accept',
                content: newBlocks,
                ...(downstream?.additionalContexts === undefined
                    ? {}
                    : { additionalContexts: downstream.additionalContexts }),
            };
        }
        catch (error) {
            logger?.warn?.(`injection filter failed: ${error instanceof Error ? error.message : String(error)}`);
            return downstream ?? { kind: 'accept' };
        }
    }, { prepend: true });
}
