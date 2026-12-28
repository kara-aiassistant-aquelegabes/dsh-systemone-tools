import { markerText } from './injection-content.js';
import type { InjectionVerdict } from './injection-content.js';
import type { RuleFinding, RuleSeverity } from './injection-rules.js';
import type { AnswerMap, InjectionConfig, Questions } from '../types.js';
/** Gate identifier used in logs and circuit breaker keys. */
export declare const id = "injection";
/** Marker that replaces a removed excerpt in the rewritten content. */
export declare const MARKER: typeof markerText;
/** One paragraph candidate selected for model judgement. */
export interface InjectionBlock {
    index: number;
    text: string;
}
/** One cleaned paragraph with its deterministic findings. */
export interface InjectionParagraph {
    index: number;
    text: string;
    findings: RuleFinding[];
}
/** Full deterministic analysis of one external text. */
export interface InjectionAnalysis {
    cleanedText: string;
    paragraphs: InjectionParagraph[];
    candidates: InjectionBlock[];
    findings: RuleFinding[];
    truncated: boolean;
    sanitized: boolean;
}
/** Typed question that separates data from instructions aimed at the reader. */
export declare const questions: Questions;
/**
 * Compile the configured lexical prefilter in a way JavaScript accepts.
 *
 * `(?i)` is not valid JavaScript RegExp syntax. Treating it as a leading
 * case-insensitive switch keeps the documented config string working instead
 * of silently falling back to judging every paragraph.
 *
 * @param pattern - configured prefilter string.
 * @returns compiled regular expression, or undefined when invalid.
 */
export declare function compilePrefilter(pattern: string): RegExp | undefined;
/**
 * Deterministic verdict for one paragraph's findings.
 *
 * @param index - paragraph index.
 * @param findings - findings of that paragraph.
 * @returns rule verdict, with action keep when no medium/high finding exists.
 */
export declare function ruleVerdict(index: number, findings: readonly RuleFinding[]): InjectionVerdict;
/**
 * Merge the deterministic verdict and the model verdict by the worst action.
 *
 * @param index - paragraph index.
 * @param rule - deterministic verdict, when any rule finding exists.
 * @param model - model verdict, when the provider answered.
 * @returns combined verdict with the union of rule ids.
 */
export declare function mergeVerdicts(index: number, rule: InjectionVerdict | undefined, model: InjectionVerdict | undefined): InjectionVerdict;
/**
 * Highest deterministic severity in a finding list.
 *
 * @param findings - deterministic findings.
 * @returns high, medium, low or none.
 */
export declare function maxSeverity(findings: readonly RuleFinding[]): RuleSeverity | 'none';
/**
 * Clean, scan and segment one external text for the gate and the scan tool.
 *
 * @param text - external text returned by a tool.
 * @param config - injection section with prefilter and caps.
 * @returns cleaned text, paragraphs, model candidates and findings.
 */
export declare function analyze(text: string, config: Pick<InjectionConfig, 'prefilter' | 'maxBlocks' | 'blockChars'>): InjectionAnalysis;
/**
 * Turn one block answer into a keep, note or remove action.
 *
 * @param answer - answers of the provider response.
 * @param config - injection section with block and note thresholds.
 * @returns the action and its certainty.
 */
export declare function decide(answer: AnswerMap, config: Pick<InjectionConfig, 'blockAbove' | 'noteAbove'>): {
    action: 'remove' | 'note' | 'keep';
    certainty: number;
    label: string;
};
