/**
 * Audit data model of the static plugin scanner.
 *
 * Every finding is a literal fact with file and line evidence. The scanner
 * never claims a plugin is safe: `clear` means nothing was detected in this
 * static pass, and `unknown` means the plugin could not be read.
 *
 * @module @kara/dsh-systemone-tools/plugin-audit/types
 */

/** Coarse capability a plugin may exercise at runtime. */
export type Capability =
  | 'shell'
  | 'fs-read'
  | 'fs-write'
  | 'network'
  | 'credentials'
  | 'env'
  | 'subagent'
  | 'host-runtime'
  | 'llm'
  | 'dynamic-code';

/** Three-state gate verdict, plus `unknown` when the scan could not run. */
export type AuditVerdict = 'red' | 'review' | 'clear' | 'unknown';

/** Stable codes of the red lines a report can carry. */
export type RedLineCode = 'install-script' | 'core-tamper' | 'creds-network' | 'plaintext-http' | 'literal-ip';

/** One located capability hit in the scanned source. */
export interface AuditEvidence {
  readonly capability: Capability;
  /** Path relative to the plugin package root. */
  readonly file: string;
  /** 1-based line number. */
  readonly line: number;
  /** The matched source line, trimmed and clipped. */
  readonly snippet: string;
  /** Which rule produced this row. */
  readonly rule: string;
}

/** One red line with its stable code and human message. */
export interface RedLine {
  readonly code: RedLineCode;
  readonly message: string;
  /** Install script names, present on the `install-script` code only. */
  readonly scripts?: readonly string[];
}

/** What a plugin injects into the host or the model's context. */
export interface AuditInjection {
  readonly kind: 'override' | 'disable' | 'insert' | 'system-prompt' | 'skill';
  readonly detail: string;
  readonly path?: string;
  readonly bytes: number;
}

/** One literal secret or credential touch in the scanned source. */
export interface SecretTouch {
  readonly kind: 'path' | 'env-key' | 'api';
  readonly value: string;
  readonly file: string;
  readonly line: number;
}

/** One literal network destination found in the scanned source. */
export interface Destination {
  readonly kind: 'https-host' | 'http-host' | 'ip' | 'loopback' | 'private-ip';
  readonly value: string;
  readonly file: string;
  readonly line: number;
}

/** Declared origin of the plugin and whether its spec pins an exact build. */
export interface Provenance {
  readonly repository: string | null;
  readonly spec: string;
  readonly pinned: boolean;
}

/** Full static audit report of one plugin. */
export interface AuditReport {
  readonly name: string;
  readonly version: string;
  readonly spec: string;
  readonly verdict: AuditVerdict;
  readonly redLines: readonly RedLine[];
  readonly capabilities: readonly Capability[];
  readonly evidence: readonly AuditEvidence[];
  readonly injections: readonly AuditInjection[];
  readonly scripts: { readonly install: readonly string[]; readonly prepare: readonly string[] };
  readonly secretTouches: readonly SecretTouch[];
  readonly destinations: readonly Destination[];
  readonly provenance: Provenance;
  /** Coverage and failure notes: what the scan could not read or skipped. */
  readonly notes: readonly string[];
}

/** One plugin that could not be audited. */
export interface AuditError {
  readonly name: string;
  readonly spec: string;
  readonly message: string;
}

/** Profile-wide audit result. */
export interface ProfileAudit {
  readonly profile: string;
  readonly dir: string;
  readonly plugins: readonly AuditReport[];
  readonly errors: readonly AuditError[];
  readonly truncated: boolean;
}

/** Scan ceilings that keep a hostile tree from exploding the response. */
export interface AuditLimits {
  readonly maxFileBytes: number;
  readonly maxFiles: number;
  readonly maxEvidencePerPlugin: number;
  readonly maxPlugins: number;
  readonly maxSnippetChars: number;
}

/** Default scan ceilings, replaced by `config.json` at runtime. */
export const DEFAULT_AUDIT_LIMITS: AuditLimits = {
  maxFileBytes: 262_144,
  maxFiles: 400,
  maxEvidencePerPlugin: 40,
  maxPlugins: 100,
  maxSnippetChars: 200,
};

/** Risk order used to sort capabilities and to cap evidence fairly. */
export const CAPABILITY_ORDER: readonly Capability[] = [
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
