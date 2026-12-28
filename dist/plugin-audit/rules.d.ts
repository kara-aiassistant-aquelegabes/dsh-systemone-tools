/**
 * Deterministic rules of the static plugin scanner.
 *
 * The tables below are the whole opinion of the scanner: a capability row
 * exists only when a call site with the DSH interface shape matched, and
 * comments are stripped before scanning so prose never counts as code.
 * Rules only report presence; they never infer absence of risk.
 *
 * @module @kara/dsh-systemone-tools/plugin-audit/rules
 */
import type { AuditEvidence, AuditInjection, Capability, Destination, SecretTouch } from './types.js';
/** One capability rule: a call-site pattern and its stable rule id. */
export interface CapabilityRule {
    readonly capability: Capability;
    readonly rule: string;
    readonly pattern: RegExp;
}
/** Capability rules, matched against comment-stripped source lines. */
export declare const CAPABILITY_RULES: readonly CapabilityRule[];
/**
 * Strip line and block comments while preserving line numbers and strings.
 *
 * Comment characters become spaces, newlines stay, and quoted text is kept,
 * so a commented-out call never counts as a capability. Regex literals are
 * tracked too: a `//` inside `/https?:\/\//` must not swallow the code that
 * follows it on the line. A quote right after a word character is JSX text,
 * not a string opener, and is kept as plain text.
 *
 * @param content - the source text.
 * @returns the source with comments blanked out.
 */
export declare function stripComments(content: string): string;
/**
 * Scan one stripped source file for capability evidence.
 *
 * @param file - path relative to the package root.
 * @param stripped - comment-stripped source text.
 * @param maxSnippetChars - evidence snippet ceiling.
 * @returns one evidence row per matching rule and line.
 */
export declare function scanCapabilities(file: string, stripped: string, maxSnippetChars: number): AuditEvidence[];
/**
 * Find prompt and runtime-skill registrations in one stripped source file.
 *
 * @param file - path relative to the package root.
 * @param stripped - comment-stripped source text.
 * @returns one injection finding per registering line, with its kind.
 */
export declare function scanPromptRegistrations(file: string, stripped: string): AuditInjection[];
/**
 * Whether a host name only ever names this machine or documentation space.
 *
 * @param host - the literal host from a URL.
 * @returns true for loopback, private, local and documentation hosts.
 */
export declare function isLocalOrDocumentationHost(host: string): boolean;
/**
 * Whether an IPv4 literal is loopback, private or otherwise not a public peer.
 *
 * @param ip - the dotted quad.
 * @returns true when the address is not a public unicast destination.
 */
export declare function isPrivateOrLoopbackIpv4(ip: string): boolean;
/**
 * Find literal destinations in one stripped source file.
 *
 * @param file - path relative to the package root.
 * @param stripped - comment-stripped source text.
 * @returns one destination finding per literal occurrence.
 */
export declare function scanDestinations(file: string, stripped: string): Destination[];
/**
 * Find secret touches in one stripped source file.
 *
 * @param file - path relative to the package root.
 * @param stripped - comment-stripped source text.
 * @returns env-key, path and credential-API touches with line numbers.
 */
export declare function scanSecretTouches(file: string, stripped: string): SecretTouch[];
/**
 * Whether an install spec pins an exact build instead of a moving range.
 *
 * @param spec - the install spec from the profile manifest.
 * @returns true for exact versions and commit-addressed git specs.
 */
export declare function isPinnedSpec(spec: string): boolean;
/**
 * Normalize a manifest `repository` field into a browsable URL.
 *
 * @param repository - the raw manifest value.
 * @returns the URL text, or null when the manifest declares none.
 */
export declare function repositoryHref(repository: unknown): string | null;
