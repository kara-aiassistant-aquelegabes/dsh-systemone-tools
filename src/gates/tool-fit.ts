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
import * as toolFit from '../tools/tool-fit.js';
import type { ScoredTool } from '../tools/tool-fit.js';
import type { JudgeFn } from '../judge.js';
import { humanRequestOf } from './request.js';
import { gateApplies } from './switch.js';
import type {
  ConfigShape,
  InjectedMessage,
  PreStepPayload,
  PreStepDecision,
  PluginContext,
  ToolRegistryService,
} from '../types.js';

/**
 * Build the advisory notice appended to the accepted step.
 *
 * @param selected - tools selected by the fitter.
 * @returns injected user message with the advisory list.
 */
function toolFitNotice(selected: readonly ScoredTool[]): InjectedMessage {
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
export function mountToolFitGate(
  ctx: PluginContext,
  deps: {
    configOf: () => ConfigShape;
    judge: JudgeFn;
    toolsOf: () => ToolRegistryService | undefined;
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
      const section = config.toolFit;
      if (!gateApplies(config, 'toolFit', payload?.agent, logger)) return decision;
      const request = humanRequestOf(payload?.messages);
      const toolsService = deps.toolsOf();
      if (request.length === 0 || typeof toolsService?.getAll !== 'function') return decision;

      const tools = toolsService.getAll(payload.agent);
      if (!Array.isArray(tools) || tools.length === 0) return decision;
      const outcome = await toolFit.scoreTools({
        tools,
        request,
        config: section,
        judge: deps.judge,
        signal: payload.signal,
        judgeTool: 'toolFit',
      });
      if (outcome.ok !== true) return decision;
      if (outcome.offered === 0) return decision;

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
    } catch (error) {
      logger?.warn?.(`tool fit gate failed: ${error instanceof Error ? error.message : String(error)}`);
      return decision;
    }
    },
  );
}
