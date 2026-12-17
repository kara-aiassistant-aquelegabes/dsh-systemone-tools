/**
 * Conclusion checker.
 *
 * Runs on `agent/turn-stopping`. One typed question decides whether the final
 * message claims work is done, and whether the turn's raw tool output backs
 * that claim. A `nao_sustentada` verdict steers the agent into one more step,
 * which is the only way to keep a turn open in this harness.
 */
import type { AnswerMap, ConclusionConfig, Questions } from '../types.js';

/** Gate identifier used in logs and circuit breaker keys. */
export const id = 'conclusion';

/** Typed question that grades a final completion claim. */
export const questions: Questions = {
  alegacao: {
    type: 'choice',
    instructions:
      'The agent final message claims that work is done or that something works. ' +
      'Does the tool evidence of the current turn, alone or together with the previous turn, support that claim? ' +
      'Evidence from the previous turn only counts for what the claim inherits from it; what appears only in the current turn does not back the other one.',
    criteria: {
      sem_alegacao: 'the message does not claim completion of work, it only talks or describes what it would do',
      sustentada: 'the evidence shown confirms what was claimed, output and exit code included',
      nao_sustentada:
        'the evidence is missing, came from another target, or contradicts the claim (error, non-zero exit code)',
    },
  },
};

/** Decision returned by the conclusion checker. */
export interface ConclusionDecision {
  action: 'allow' | 'steer' | 'log';
  unsupported: number;
  certainty: number;
  reason?: string;
}

/**
 * Cheap pre-filter: a turn with no tool call cannot have evidence, and a final
 * message that does not look like a completion claim is not worth a call.
 * The typed question still decides; this only avoids obvious waste.
 *
 * @param options - whether the turn had tool calls and its final text.
 * @returns whether the turn deserves a provider call.
 */
export function shouldJudge(options: { hadToolCalls: boolean; finalText: string }): boolean {
  if (String(options.finalText ?? '').trim().length === 0) return false;
  if (!options.hadToolCalls) return false;
  return true;
}

/**
 * Turn the typed answer into a conclusion policy action.
 *
 * @param answer - answers of the provider response.
 * @param config - conclusion section with `blockBelow`.
 * @param askBelow - global certainty threshold.
 * @returns allow, steer or log with the measured probabilities.
 */
export function decide(
  answer: AnswerMap,
  config: Pick<ConclusionConfig, 'blockBelow'>,
  askBelow: number,
): ConclusionDecision {
  const entry = answer?.alegacao;
  const probabilities = entry?.probabilities ?? {};
  const unsupported = typeof probabilities.nao_sustentada === 'number' ? probabilities.nao_sustentada : 0;
  const certainty =
    entry?.confidence ?? Math.max(0, ...Object.values(probabilities).map(Number));

  if (unsupported > config.blockBelow) {
    return {
      action: 'steer',
      unsupported,
      certainty,
      reason:
        'The conclusion checker found no evidence backing the final claim ' +
        `(nao_sustentada ${(unsupported * 100).toFixed(1)}%). ` +
        'Either run the check and show the output, or reword the message as an explicit open item.',
    };
  }

  if (certainty < askBelow) {
    return { action: 'log', unsupported, certainty, reason: 'inconclusive verdict, no block' };
  }

  return { action: 'allow', unsupported, certainty };
}
