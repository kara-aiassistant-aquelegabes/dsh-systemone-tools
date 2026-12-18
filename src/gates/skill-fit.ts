/**
 * Skill fit gate listener.
 *
 * On the first step carrying a human user message, scores the model-invocable
 * skills available in the session against that request and appends one
 * advisory notice to the accepted step. The notice only recommends skills; it
 * never loads or restricts them.
 */
import crypto from 'node:crypto';
import { logDirOf, makeRecorder } from '../log.js';
import { pct } from '../policy.js';
import { cwdOf } from '../session.js';
import * as skillFit from '../tools/skill-fit.js';
import type { ScoredSkill } from '../tools/skill-fit.js';
import type { JudgeFn } from '../judge.js';
import { humanRequestOf } from './request.js';
import { gateApplies } from './switch.js';
import type {
  ConfigShape,
  InjectedMessage,
  PreStepPayload,
  PreStepDecision,
  PluginContext,
  SkillRegistryService,
} from '../types.js';

/**
 * Build the advisory notice appended to the accepted step.
 *
 * @param selected - skills selected by the fitter.
 * @returns injected user message with the advisory list.
 */
function skillFitNotice(selected: readonly ScoredSkill[]): InjectedMessage {
  const list = selected.map((entry) => `${entry.name} (${pct(entry.probability)})`).join(', ');
  const text = `[systemone skill fit] Skills available in this context that fit the user request: ${list}. Load a suggested skill with the skill tool when it fits; this recommendation is advisory.`;
  return {
    id: crypto.randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: {
      kind: 'systemone-skill-fit',
      form: 'notice',
      summary: `skill fit suggested ${selected.map((entry) => entry.name).join(', ')}`.slice(0, 120),
    },
  };
}

/**
 * Mount the skill fit gate listener on one plugin context.
 *
 * @param ctx - plugin context with the pre-step hook.
 * @param deps - effective config reader, shared judge and skill registry getter.
 */
export function mountSkillFitGate(
  ctx: PluginContext,
  deps: {
    configOf: () => ConfigShape;
    judge: JudgeFn;
    skillsOf: () => SkillRegistryService | undefined;
  },
): void {
  const logger = ctx.logger;

  ctx.on(
    'agent/pre-step',
    async (payload: PreStepPayload, next: () => Promise<PreStepDecision>): Promise<PreStepDecision> => {
      const decision = await next();
      try {
        if (decision?.kind === 'reject' || payload?.signal?.aborted) return decision;
        const config = deps.configOf();
        const section = config.skillFit;
        if (!gateApplies(config, 'skillFit', payload?.agent, logger)) return decision;
        const request = humanRequestOf(payload?.messages);
        const skillsService = deps.skillsOf();
        if (request.length === 0 || typeof skillsService?.list !== 'function') return decision;

        let skills: unknown[] = [];
        try {
          skills = await skillsService.list({
            cwd: cwdOf(payload?.agent, logger),
            scope: payload?.agent,
            signal: payload?.signal,
          });
        } catch (error) {
          logger?.warn?.(`skill fit gate skipped: ${error instanceof Error ? error.message : String(error)}`);
          return decision;
        }
        if (!Array.isArray(skills) || skills.length === 0) return decision;

        const outcome = await skillFit.scoreSkills({
          skills,
          request,
          config: section,
          judge: deps.judge,
          signal: payload.signal,
          judgeTool: 'skillFit',
        });
        if (outcome.ok !== true) return decision;
        if (outcome.offered === 0) return decision;

        const record = makeRecorder(logDirOf(config), config.log?.enabled !== false);
        const threshold = section.fitAbove;
        if (outcome.selected.length === 0) {
          record({
            kind: 'decision',
            tool: 'skillFit',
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
          tool: 'skillFit',
          action: 'suggest',
          selected: outcome.selected.map((entry) => entry.name),
          offered: outcome.offered,
          evaluated: outcome.evaluated,
          threshold,
          ...(outcome.model === undefined ? {} : { model: outcome.model }),
        });
        return { ...decision, messages: [...(decision.messages ?? []), skillFitNotice(outcome.selected)] };
      } catch (error) {
        logger?.warn?.(`skill fit gate failed: ${error instanceof Error ? error.message : String(error)}`);
        return decision;
      }
    },
  );
}
