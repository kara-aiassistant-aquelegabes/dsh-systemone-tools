import { type AuditOptions } from './collect.js';
import { type AuditReport, type ProfileAudit } from './types.js';
/**
 * Statically audit one unpacked plugin package directory.
 *
 * @param dir - package directory to read.
 * @param spec - install spec the caller knows it by.
 * @param options - optional scan limit overrides.
 * @returns the audit report.
 * @throws when the directory is missing or holds nothing readable.
 */
export declare function auditPluginDir(dir: string, spec: string, options?: AuditOptions): AuditReport;
/**
 * Statically audit every installed plugin of one profile.
 *
 * @param profileDir - the profile directory holding `package.json`.
 * @param options - optional scan limit overrides.
 * @returns reports sorted red first, plus per-plugin read errors.
 */
export declare function auditProfileDir(profileDir: string, options?: AuditOptions): ProfileAudit;
