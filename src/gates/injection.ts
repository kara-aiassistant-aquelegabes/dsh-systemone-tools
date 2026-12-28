/**
 * External-content injection filter listener.
 *
 * Runs on `tools/post-execute`: the effective result is cleaned and scanned by
 * deterministic rules, candidate paragraphs are judged by the decision model,
 * and the combined verdict removes or annotates paragraphs before the entire
 * text is wrapped in a fresh canary fence.
 */
import { tunables } from '../config-loader.js';
import { logDirOf, makeRecorder } from '../log.js';
import * as injection from '../tools/injection.js';
import { fenceExternal, rebuildTextBlocks, rewriteParagraphs, textBlocksText } from '../tools/injection-content.js';
import { gateApplies } from './switch.js';
import type { InjectionVerdict } from '../tools/injection-content.js';
import type { InjectionParagraph } from '../tools/injection.js';
import type { JudgeFn } from '../judge.js';
import type { ConfigShape, ContentBlock, PluginContext, ToolHookPayload } from '../types.js';

/** Bounded excerpt recorded in the injection audit log. */
interface InjectionAuditExcerpt {
  action: 'remove' | 'note';
  rules: string[];
  text: string;
}

/** Minimal shape of a post-execute decision read from the waterfall. */
interface PostDecision {
  kind?: string;
  content?: unknown;
  value?: unknown;
  additionalContexts?: unknown;
  [key: string]: unknown;
}

/**
 * Read the origin of a tool call for the injection state sent to the model.
 *
 * @param args - raw tool arguments.
 * @returns URL, path or clipped argument text.
 */
function sourceOf(args: unknown): string {
  if (args === null || typeof args !== 'object') return '(unknown)';
  const record = args as Record<string, unknown>;
  const candidate = record.url ?? record.href ?? record.command;
  if (typeof candidate === 'string') return candidate;
  try {
    return JSON.stringify(args).slice(0, 200);
  } catch {
    return '(unknown)';
  }
}

/**
 * Read only the host of the source URL for the activity log.
 *
 * @param exec - tool call payload.
 * @returns host without scheme, path or query, or null.
 */
export function originHostOf(exec: ToolHookPayload): string | null {
  const args = exec.arguments;
  const candidate = args?.url ?? args?.href;
  if (typeof candidate !== 'string') return null;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.host.length > 0 ? parsed.host.slice(0, 120) : null;
  } catch {
    return null;
  }
}

/**
 * Collapse whitespace and clip one flagged paragraph for the audit log.
 *
 * @param text - cleaned paragraph text.
 * @param maxChars - maximum stored length.
 * @returns single-line clipped excerpt.
 */
function auditExcerptText(text: string, maxChars: number): string {
  const flat = String(text ?? '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (flat.length <= maxChars) return flat;
  return `${flat.slice(0, Math.max(0, maxChars - 3))}...`;
}

/**
 * Build the bounded flag excerpts the activity panel can display.
 *
 * @param paragraphs - cleaned paragraphs of the scanned text.
 * @param verdicts - final merged verdicts.
 * @param maxCount - maximum excerpts per event.
 * @param maxChars - maximum characters per excerpt.
 * @returns excerpts in paragraph order.
 */
function auditExcerpts(
  paragraphs: readonly InjectionParagraph[],
  verdicts: readonly InjectionVerdict[],
  maxCount: number,
  maxChars: number,
): InjectionAuditExcerpt[] {
  const ordered = verdicts
    .filter((verdict) => verdict.action === 'remove' || verdict.action === 'note')
    .sort((left, right) => left.index - right.index);
  const excerpts: InjectionAuditExcerpt[] = [];
  for (const verdict of ordered) {
    if (excerpts.length >= maxCount) break;
    const paragraph = paragraphs[verdict.index];
    if (paragraph === undefined) continue;
    const text = auditExcerptText(paragraph.text, maxChars);
    if (text.length === 0) continue;
    const action: 'remove' | 'note' = verdict.action === 'remove' ? 'remove' : 'note';
    const rules = [...new Set(verdict.rules ?? [])].slice(0, 20);
    excerpts.push({ action, rules, text });
  }
  return excerpts;
}

/**
 * Mount the injection filter listener on one plugin context.
 *
 * @param ctx - plugin context with the tool hooks.
 * @param deps - effective config reader and shared judge.
 */
export function mountInjectionGate(
  ctx: PluginContext,
  deps: { configOf: () => ConfigShape; judge: JudgeFn },
): void {
  const logger = ctx.logger;

  ctx.on(
    'tools/post-execute',
    async (exec, result, next) => {
      const config = deps.configOf();
      const section = config.injection;
      if (!gateApplies(config, 'injection', exec.agent, logger)) return await next();
      if (exec.name === undefined || !section.tools.includes(exec.name)) return await next();
      if (result?.isError === true) return await next();

      let downstream: PostDecision | undefined;
      try {
        downstream = (await next()) as PostDecision | undefined;
      } catch (error) {
        logger?.warn?.(`injection filter failed: ${error instanceof Error ? error.message : String(error)}`);
        throw error;
      }

      try {
        if (downstream?.kind === 'block') return downstream;
        const hasDecisionContent = Array.isArray(downstream?.content);
        if (!hasDecisionContent && downstream?.value !== undefined && downstream.value !== null) return downstream;

        const blocks: ContentBlock[] = hasDecisionContent
          ? (downstream?.content as ContentBlock[])
          : Array.isArray(result?.content)
            ? (result.content as ContentBlock[])
            : [];
        const rawText = textBlocksText(blocks);
        if (rawText.trim().length === 0) return downstream ?? { kind: 'accept' };

        const analysis = injection.analyze(rawText, section);
        const verdicts = new Map<number, InjectionVerdict>();
        for (const paragraph of analysis.paragraphs) {
          const verdict = injection.ruleVerdict(paragraph.index, paragraph.findings);
          if (verdict.action !== 'keep') verdicts.set(paragraph.index, verdict);
        }

        const deadline = Date.now() + section.budgetMs;
        let judged = 0;
        let model: string | undefined;
        for (const candidate of analysis.candidates) {
          if (Date.now() > deadline) break;
          const state = `ORIGIN:\n${sourceOf(exec.arguments)}\nEXCERPT:\n${candidate.text}`;
          const outcome = await deps.judge('injection', state, injection.questions, exec.signal);
          if (outcome.answers === undefined) continue;
          judged += 1;
          if (outcome.model !== undefined) model = outcome.model;
          const answer = injection.decide(outcome.answers, section);
          const paragraph = analysis.paragraphs[candidate.index];
          const rule = injection.ruleVerdict(candidate.index, paragraph?.findings ?? []);
          const merged = injection.mergeVerdicts(candidate.index, rule, { index: candidate.index, ...answer });
          if (merged.action === 'keep') verdicts.delete(candidate.index);
          else verdicts.set(candidate.index, merged);
        }

        const { text: rewritten, removed, noted } = rewriteParagraphs(analysis.cleanedText, [...verdicts.values()]);
        const truncationNotice = analysis.truncated
          ? '[injection filter: rule scan truncated; the remaining text was not inspected]\n'
          : '';
        const fencedText = `${truncationNotice}${fenceExternal(rewritten)}`;
        const newBlocks = rebuildTextBlocks(blocks, fencedText);

        const rules = analysis.findings.map((finding) => finding.ruleId);
        const excerpts = auditExcerpts(
          analysis.paragraphs,
          [...verdicts.values()],
          tunables.injectionLog.maxExcerptsPerEvent,
          tunables.injectionLog.maxExcerptChars,
        );
        const risk =
          removed > 0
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
            ...(excerpts.length === 0 ? {} : { excerpts }),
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
      } catch (error) {
        logger?.warn?.(`injection filter failed: ${error instanceof Error ? error.message : String(error)}`);
        return downstream ?? { kind: 'accept' };
      }
    },
    { prepend: true },
  );
}
