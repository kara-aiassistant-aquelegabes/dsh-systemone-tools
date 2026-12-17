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
import { defaultDestructiveGit, defaultJudgedGh, defaultJudgedPackage, shouldInspect } from './bash-risk-rules.js';
/** Gate identifier used in logs and circuit breaker keys. */
export declare const id = "bashRisk";
/** Shell tools the gate applies to; `pwsh` is absent by default here. */
export declare const toolNames: string[];
/** Decision returned by the shell risk gate. */
export interface BashRiskDecision {
    action: 'allow' | 'deny' | 'ask';
    reason?: string;
    risk: number;
    scope: number;
    certainty: number;
}
/** Typed questions that score the risk and the scope of a command. */
export declare const questions: Questions;
/**
 * Build the state text sent to the provider for one command.
 *
 * @param options - command, working directory and request text.
 * @returns formatted state text.
 */
export declare function buildState(options: {
    command: string;
    cwd: string;
    request: string;
}): string;
/**
 * Turn the risk and scope answers into a policy decision.
 *
 * @param answer - answers of the provider response.
 * @param config - bashRisk section with the thresholds.
 * @param askBelow - global certainty threshold.
 * @param onLowConfidence - action when certainty is below the threshold.
 * @returns allow, deny or ask with the measured values.
 */
export declare function decide(answer: AnswerMap, config: Pick<BashRiskConfig, 'blockAtRisk' | 'scopeBelow'>, askBelow: number, onLowConfidence: BashRiskConfig['onLowConfidence']): BashRiskDecision;
export { defaultDestructiveGit, defaultJudgedGh, defaultJudgedPackage, shouldInspect };
