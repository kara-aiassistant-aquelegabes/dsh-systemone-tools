/**
 * Classification rules of the shell risk gate.
 *
 * Decides whether one command line deserves a provider call and which segments
 * carry the git, install and GitHub carve-outs. Kept apart from the gate's
 * state builder and policy decision so each file owns one concern.
 */
import type { BashRiskConfig } from '../types.js';
/** Substrings that keep a `gh` invocation judged, lowercased before use. */
export declare const defaultJudgedGh: string[];
/** Substrings that make a git invocation worth judging. Lowercased before use. */
export declare const defaultDestructiveGit: string[];
/** Substrings that keep a package-manager invocation under judgement. */
export declare const defaultJudgedPackage: string[];
export type SegmentVerdict = 'skip' | 'judge' | 'plain';
/** Shell risk configuration fields read by the classifier. */
export interface BashRiskRulesConfig {
    exemptPatterns?: readonly string[];
    inspectPatterns?: readonly string[];
    git?: {
        enabled?: boolean;
        destructive?: readonly string[];
    };
    install?: {
        enabled?: boolean;
        judged?: readonly string[];
    };
    github?: {
        enabled?: boolean;
        judged?: readonly string[];
    };
}
/**
 * Whether a command line deserves a provider call.
 *
 * @param command - command line as written by the model.
 * @param config - bashRisk section.
 * @returns true when the gate should inspect it.
 */
export declare function shouldInspect(command: string, config: BashRiskRulesConfig): boolean;
export type { BashRiskConfig };
