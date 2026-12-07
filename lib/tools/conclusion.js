/**
 * Conclusion checker.
 *
 * Runs on `agent/turn-stopping`. One typed question decides whether the final
 * message claims work is done, and whether the turn's raw tool output backs
 * that claim. A `nao_sustentada` verdict steers the agent into one more step,
 * which is the only way to keep a turn open in this harness.
 */

export const id = 'conclusion';

export const questions = {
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

/**
 * Cheap pre-filter: a turn with no tool call cannot have evidence, and a final
 * message that does not look like a completion claim is not worth a call.
 * The typed question still decides; this only avoids obvious waste.
 *
 * @param {object} options
 * @param {boolean} options.hadToolCalls
 * @param {string} options.finalText
 * @returns {boolean}
 */
export function shouldJudge({ hadToolCalls, finalText }) {
  if (String(finalText ?? '').trim().length === 0) return false;
  if (!hadToolCalls) return false;
  return true;
}

/**
 * @param {object} answer
 * @param {object} config - `conclusion` section.
 * @param {number} askBelow - global certainty threshold.
 * @returns {{action: 'allow'|'steer'|'log', reason?: string, certainty: number, unsupported: number}}
 */
export function decide(answer, config, askBelow) {
  const probabilities = answer?.alegacao?.probabilities ?? {};
  const unsupported = typeof probabilities.nao_sustentada === 'number' ? probabilities.nao_sustentada : 0;
  const certainty = answer?.alegacao?.confidence ?? Math.max(0, ...Object.values(probabilities).map(Number));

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
