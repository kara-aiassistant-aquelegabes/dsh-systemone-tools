import { type AuditLimits } from './types.js';
/** Options accepted by the audit entry points. */
export interface AuditOptions {
    readonly limits?: AuditLimits;
}
/** Files collected from one package tree. */
interface CollectedFiles {
    readonly sources: ReadonlyMap<string, string>;
    readonly skills: ReadonlyMap<string, string>;
    readonly notes: readonly string[];
}
/**
 * Resolve effective scan limits from options or the immutable constants.
 *
 * @param options - caller options, when present.
 * @returns the limits in force.
 */
export declare function limitsOf(options: AuditOptions | undefined): AuditLimits;
/**
 * Collect scannable files from one package directory.
 *
 * @param dir - package root.
 * @param manifest - parsed manifest, for its declared entry file.
 * @param limits - scan ceilings.
 * @returns code and skill contents keyed by package-relative path, plus notes.
 */
export declare function collectFiles(dir: string, manifest: Record<string, unknown>, limits: AuditLimits): CollectedFiles;
/**
 * Read and parse a package manifest, noting any failure instead of throwing.
 *
 * @param dir - package root.
 * @param notes - coverage notes to append to.
 * @returns the manifest record, empty when unreadable.
 */
export declare function readManifest(dir: string, notes: string[]): Record<string, unknown>;
export {};
