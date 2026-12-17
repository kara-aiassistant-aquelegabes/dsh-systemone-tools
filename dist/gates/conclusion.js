/**
 * Conclusion checker listener.
 *
 * Runs on `agent/turn-stopping`: builds the evidence of the current and the
 * previous turn, asks the decision model whether the final claim is backed by
 * it, and steers the agent into another step when it is not.
 */
import crypto from 'node:crypto';
import { tunables } from '../config-loader.js';
import { logDirOf, makeRecorder, stateHash } from '../log.js';
import { eventsOf, finalAssistantText, isSubagent } from '../session.js';
import { planReviewDismissed, turnEvidence } from '../state.js';
import * as conclusion from '../tools/conclusion.js';
/** Steering rounds already spent per session and turn. */
const rounds = new Map();
/** Last evidence hash already steered per session and turn. */
const lastHash = new Map();
/**
 * Build the corrective user message the loop consumes at its next step.
 *
 * @param text - reason written by the checker.
 * @returns injected user message.
 */
function corrective(text) {
    return {
        id: crypto.randomUUID(),
        role: 'user',
        content: [{ type: 'text', text: `[conclusion checker] ${text}` }],
        source: {
            kind: 'systemone-conclusion',
            form: 'notice',
            summary: 'the conclusion checker asked for evidence before closing the turn',
        },
    };
}
/** Keep the per-session maps bounded. */
function prune() {
    for (const map of [rounds, lastHash]) {
        if (map.size <= tunables.sessionMapMaxEntries)
            continue;
        const first = map.keys().next().value;
        if (first !== undefined)
            map.delete(first);
    }
}
/**
 * Mount the conclusion checker listener on one plugin context.
 *
 * @param ctx - plugin context with the turn-stopping hook.
 * @param deps - effective config reader and shared judge.
 */
export function mountConclusionGate(ctx, deps) {
    const logger = ctx.logger?.('systemone-tools');
    ctx.on('agent/turn-stopping', async (payload) => {
        try {
            const config = deps.configOf();
            const section = config.conclusion;
            if (section?.enabled !== true)
                return;
            if (section.runInSubagents === false && isSubagent(payload?.agent, logger))
                return;
            const agent = payload?.agent;
            const turn = typeof payload?.turn === 'number' ? payload.turn : 0;
            if (agent === undefined || typeof agent.steer !== 'function')
                return;
            const key = `${agent.session?.id ?? 'session'}:${turn}`;
            const round = rounds.get(key) ?? 0;
            if (round >= section.maxRounds)
                return;
            const events = eventsOf(agent, logger);
            if (planReviewDismissed({ events, turn }))
                return;
            const finalText = finalAssistantText(events, turn);
            const evidence = turnEvidence({
                events,
                turn,
                budget: section.stateChars,
                includeTools: section.includeTools,
                excludeTools: section.excludeTools,
            });
            const hadToolCalls = /^TOOL /m.test(evidence);
            if (!conclusion.shouldJudge({ hadToolCalls, finalText }))
                return;
            const hash = stateHash(evidence);
            if (lastHash.get(key) === hash)
                return;
            const outcome = await deps.judge('conclusion', evidence, conclusion.questions, payload.signal);
            if (outcome.answers === undefined) {
                if (config.failOpen === false) {
                    rounds.set(key, round + 1);
                    agent.steer?.(corrective(`Conclusion checker unavailable (${outcome.skipped ?? outcome.failed}). Declare the evidence yourself or treat it as open.`));
                }
                return;
            }
            const decision = conclusion.decide(outcome.answers, section, config.askBelow);
            makeRecorder(logDirOf(config), config.log?.enabled !== false)({
                kind: 'decision',
                tool: 'conclusion',
                action: decision.action,
                unsupported: Number(decision.unsupported?.toFixed?.(3) ?? decision.unsupported),
                certainty: Number(decision.certainty?.toFixed?.(3) ?? decision.certainty),
                stateHash: hash,
                turn,
                model: outcome.model,
            });
            if (decision.action !== 'steer')
                return;
            lastHash.set(key, hash);
            rounds.set(key, round + 1);
            prune();
            agent.steer?.(corrective(decision.reason ?? ''));
        }
        catch (error) {
            logger?.warn?.(`conclusion gate failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    });
}
