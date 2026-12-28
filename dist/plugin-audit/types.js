/**
 * Audit data model of the static plugin scanner.
 *
 * Every finding is a literal fact with file and line evidence. The scanner
 * never claims a plugin is safe: `clear` means nothing was detected in this
 * static pass, and `unknown` means the plugin could not be read.
 *
 * @module @kara/dsh-systemone-tools/plugin-audit/types
 */
/** Default scan ceilings, replaced by `config.json` at runtime. */
export const DEFAULT_AUDIT_LIMITS = {
    maxFileBytes: 262_144,
    maxFiles: 400,
    maxEvidencePerPlugin: 40,
    maxPlugins: 100,
    maxSnippetChars: 200,
};
/** Risk order used to sort capabilities and to cap evidence fairly. */
export const CAPABILITY_ORDER = [
    'shell',
    'credentials',
    'dynamic-code',
    'network',
    'fs-write',
    'fs-read',
    'env',
    'subagent',
    'host-runtime',
    'llm',
];
