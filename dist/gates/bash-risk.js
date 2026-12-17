/**
 * Shell risk gate listener.
 *
 * Judges commands that can write or destroy on `tools/pre-execute`, before
 * dispatch. Reads pass without a provider call; denials carry an actionable
 * reason so the agent can rewrite the command reversibly or ask the user.
 */
import { logDirOf, makeRecorder, stateHash } from '../log.js';
import { cwdOf, eventsOf, isSubagent } from '../session.js';
import { requestContext } from '../state.js';
import * as bashRisk from '../tools/bash-risk.js';
/**
 * Mount the shell risk gate listener on one plugin context.
 *
 * @param ctx - plugin context with the tool hooks.
 * @param deps - effective config reader and shared judge.
 */
export function mountBashRiskGate(ctx, deps) {
    const logger = ctx.logger?.('systemone-tools');
    ctx.on('tools/pre-execute', async (exec, next) => {
        try {
            const config = deps.configOf();
            const section = config.bashRisk;
            if (section?.enabled !== true)
                return await next();
            if (section.runInSubagents === false && isSubagent(exec.agent, logger))
                return await next();
            if (exec.name === undefined || !bashRisk.toolNames.includes(exec.name))
                return await next();
            const command = exec.arguments?.command;
            if (typeof command !== 'string' || !bashRisk.shouldInspect(command, section))
                return await next();
            const state = bashRisk.buildState({
                command,
                cwd: cwdOf(exec.agent, logger),
                request: requestContext({ events: eventsOf(exec.agent, logger), command }),
            });
            const outcome = await deps.judge('bashRisk', state, bashRisk.questions, exec.signal);
            if (outcome.answers === undefined) {
                if (config.failOpen === false) {
                    return {
                        kind: 'deny',
                        reason: `Risk gate unavailable (${outcome.skipped ?? outcome.failed}); failOpen is off.`,
                    };
                }
                return await next();
            }
            const decision = bashRisk.decide(outcome.answers, section, config.askBelow, section.onLowConfidence);
            makeRecorder(logDirOf(config), config.log?.enabled !== false)({
                kind: 'decision',
                tool: 'bashRisk',
                action: decision.action,
                risk: decision.risk,
                scope: Number(decision.scope?.toFixed?.(3) ?? decision.scope),
                certainty: Number(decision.certainty?.toFixed?.(3) ?? decision.certainty),
                commandHash: stateHash(command),
                model: outcome.model,
            });
            if (decision.action === 'deny')
                return { kind: 'deny', reason: decision.reason };
            if (decision.action === 'ask') {
                return {
                    kind: 'ask',
                    reason: decision.reason,
                    displayReason: { en: decision.reason, pt: decision.reason },
                };
            }
            return await next();
        }
        catch (error) {
            logger?.warn?.(`bash gate failed: ${error instanceof Error ? error.message : String(error)}`);
            return await next();
        }
    });
}
