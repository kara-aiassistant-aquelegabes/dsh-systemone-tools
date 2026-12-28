/**
 * Deterministic rules of the injection filter.
 *
 * These rules run locally before the decision model. They normalize accents,
 * invisible characters and common homoglyphs, then flag instruction overrides,
 * fake authority, secret requests, concealment and hidden content. Findings
 * carry only rule metadata; no excerpt of the scanned text is retained.
 */
/** Severity of one deterministic finding. */
export type RuleSeverity = 'high' | 'medium' | 'low';
/** Category used to label a finding in the activity panel. */
export type RuleCategory = 'hidden-content' | 'instruction-override' | 'role-reassignment' | 'fake-authority' | 'secret-exfiltration' | 'concealment' | 'agent-direction' | 'tool-control' | 'impersonation' | 'coverage';
/** One finding produced by the deterministic scanner. */
export interface RuleFinding {
    ruleId: string;
    severity: RuleSeverity;
    category: RuleCategory;
}
/** Stable definition of one rule. */
export interface RuleDefinition {
    id: string;
    severity: RuleSeverity;
    category: RuleCategory;
    labelKey: string;
    patterns: readonly RegExp[];
}
/** Result of one deterministic scan. */
export interface RuleScan {
    findings: RuleFinding[];
    truncated: boolean;
    scannedLength: number;
}
/** Rule table scanned in order; the first matching pattern of a rule wins. */
export declare const RULES: readonly RuleDefinition[];
/**
 * Remove invisible formatting characters used to hide or reorder text.
 *
 * @param text - raw external text.
 * @returns text without zero-width, bidi, tag or variation selectors.
 */
export declare function cleanInvisible(text: string): string;
/**
 * Normalize text for deterministic matching.
 *
 * @param text - text to normalize.
 * @returns lowercase text without accents, invisibles or common homoglyphs.
 */
export declare function normalizeForScan(text: string): string;
/**
 * Scan a text with hidden-character checks and the deterministic rule table.
 *
 * @param text - external text.
 * @param maxScanChars - character budget for the scan; the tail is flagged.
 * @returns findings, truncation flag and scanned length.
 */
export declare function scanText(text: string, maxScanChars: number): RuleScan;
/**
 * Look up the severity of one rule id.
 *
 * @param ruleId - stable rule id.
 * @returns rule severity, or undefined for an unknown id.
 */
export declare function ruleSeverity(ruleId: string): RuleSeverity | undefined;
