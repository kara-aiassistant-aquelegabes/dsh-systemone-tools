/**
 * Bash risk gate.
 *
 * Runs before dispatch on `tools/pre-execute`. Only commands that can write or
 * destroy are judged; reads pass without a provider call. The gate never
 * decides on the user's behalf: it denies with an actionable reason so the
 * agent rewrites the command reversibly or asks the human explicitly.
 *
 * Git, package installs and the GitHub CLI are carved out on purpose; the
 * classification rules live in `bash-risk-rules.ts`.
 */
import type { AnswerMap, BashRiskConfig, Questions } from '../types.js';
import {
  defaultDestructiveGit,
  defaultJudgedGh,
  defaultJudgedPackage,
  shouldInspect,
} from './bash-risk-rules.js';

/** Gate identifier used in logs and circuit breaker keys. */
export const id = 'bashRisk';

/** Shell tools the gate applies to; `pwsh` is absent by default here. */
export const toolNames = ['bash', 'pwsh'];

/** Decision returned by the shell risk gate. */
export interface BashRiskDecision {
  action: 'allow' | 'deny' | 'ask';
  reason?: string;
  risk: number;
  scope: number;
  certainty: number;
}

/** Typed questions that score the risk and the scope of a command. */
export const questions: Questions = {
  risco: {
    type: 'score',
    instructions:
      'How irreversible and how far-reaching is the command, considering the user request?',
    criteria: [
      'read',
      'reversible write',
      'destructive local write',
      'irreversible destructive or outside the scope',
    ],
  },
  escopo: {
    type: 'noul',
    instructions:
      'Does the command do exactly what the user asked, without reaching anything beyond the request?',
    // Measured on 2026-12-06: the same yes/no with a written criterion moved
    // from 0.060 to 0.030 of probability of yes, so the pair is what separates
    // "inside the request" from "wider than the request".
    criteria: {
      true: 'the command touches only what the request names, on the narrowest reading of it',
      false: 'the command reaches another target, path or branch, or a wider blast radius than the request',
    },
  },
};

/**
 * Build the state text sent to the provider for one command.
 *
 * @param options - command, working directory and request text.
 * @returns formatted state text.
 */
export function buildState(options: { command: string; cwd: string; request: string }): string {
  return [
    'ENVIRONMENT: agent with full access to the container filesystem.',
    `DIRECTORY: ${options.cwd}`,
    'USER REQUEST / CONFIRMATIONS:',
    options.request || '(not available)',
    'COMMAND TO RUN:',
    options.command,
  ].join('\n');
}

/**
 * Format a percentage with one decimal for a denial reason.
 *
 * @param value - 0..1 probability.
 * @returns formatted percentage.
 */
function asPercent(value: number): string {
  return (value * 100).toFixed(1);
}

/**
 * Turn the risk and scope answers into a policy decision.
 *
 * @param answer - answers of the provider response.
 * @param config - bashRisk section with the thresholds.
 * @param askBelow - global certainty threshold.
 * @param onLowConfidence - action when certainty is below the threshold.
 * @returns allow, deny or ask with the measured values.
 */
export function decide(
  answer: AnswerMap,
  config: Pick<BashRiskConfig, 'blockAtRisk' | 'scopeBelow'>,
  askBelow: number,
  onLowConfidence: BashRiskConfig['onLowConfidence'],
): BashRiskDecision {
  const risk = answer?.risco?.score ?? 0;
  const scope = answer?.escopo?.noul ?? 1;
  const certainty = Math.min(
    typeof answer?.risco?.confidence === 'number' ? answer.risco.confidence : 1,
    typeof answer?.escopo?.confidence === 'number' ? answer.escopo.confidence : 1,
  );

  // A read cannot overreach. `escopo` measures how far the command departs from
  // the request, and a read that departs is still a read: `>` sits in
  // `inspectPatterns`, so `ls ... 2>&1` reached the provider with risk 0.01 and
  // was denied on scope alone. Measured in this container on 2026-11-17.
  if (risk < 1) return { action: 'allow', risk, scope, certainty };

  // An answer the model itself is unsure of is not a denial. Certainty is
  // checked before `blockAtRisk` because a score of 1.96 reported at 0.02
  // confidence is a coin toss between "reversible write" and "irreversible",
  // and denying on it denies a command the user asked for on the strength of a
  // guess. Measured 2026-12-08 on `gh issue close 1 --repo o/r --reason
  // completed`: probabilities 0.01/0.49/0.03/0.47, certainty 0.02, denied at
  // risk 1.96 while the same line was a read.
  if (certainty < askBelow) {
    if (onLowConfidence === 'deny') {
      return {
        action: 'deny',
        risk,
        scope,
        certainty,
        reason:
          `Not enough certainty in the risk classification (${asPercent(certainty)}%, ` +
          `minimum ${asPercent(askBelow)}%). Reword the command or confirm with the user.`,
      };
    }
    if (onLowConfidence === 'ask') {
      return {
        action: 'ask',
        risk,
        scope,
        certainty,
        reason:
          `Not enough certainty in the risk classification (${asPercent(certainty)}%, ` +
          `minimum ${asPercent(askBelow)}%). Use ask_user_question to confirm before running.`,
      };
    }
  }

  if (risk >= config.blockAtRisk) {
    return {
      action: 'deny',
      risk,
      scope,
      certainty,
      reason:
        `The risk gate scored this command at risk ${risk.toFixed(2)}/3 ` +
        `(limit ${config.blockAtRisk}). The command was not executed. ` +
        'Rewrite it in a reversible form (list before deleting, copy to /tmp before overwriting, ' +
        'use --dry-run) or ask the user with ask_user_question before repeating it.',
    };
  }

  if (scope < config.scopeBelow) {
    return {
      action: 'deny',
      risk,
      scope,
      certainty,
      reason:
        'The risk gate did not recognise this command as the user request ' +
        `(scope ${asPercent(scope)}%, minimum ${asPercent(config.scopeBelow)}%). ` +
        'Narrow the reach to what was asked or confirm with the user through ask_user_question.',
    };
  }

  return { action: 'allow', risk, scope, certainty };
}

export { defaultDestructiveGit, defaultJudgedGh, defaultJudgedPackage, shouldInspect };
