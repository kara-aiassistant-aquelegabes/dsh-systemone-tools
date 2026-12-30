/**
 * DSH settings helpers used by the web search configuration tool.
 *
 * The settings service is the only sanctioned writer for volatile fields and
 * namespace selections. These helpers read descriptors with revisions, apply
 * path operations and report missing or read-only services without throwing.
 *
 * @module @kara/dsh-systemone-tools/web-search/settings
 */
import type { SettingsPathOp, SettingsService } from '../types.js';
/** Settings namespace carrying this plugin's own configuration. */
export declare const PLUGIN_NAMESPACE = "systemone-tools";
/** Settings namespace carrying the web seam provider selection. */
export declare const WEB_NAMESPACE = "web";
/** One namespace view read from the settings descriptor. */
export interface NamespaceDescriptor {
    readonly value: Record<string, unknown>;
    readonly revision: number;
}
/** Result of applying one settings mutation. */
export type SettingsOutcome = {
    ok: true;
} | {
    ok: false;
    action: 'unavailable' | 'error';
    reason: string;
};
/** Whether a value is a plain object whose keys can be inspected. */
export declare function isPlainObject(value: unknown): value is Record<string, unknown>;
/** Build the settings operation that selects one search provider. */
export declare function buildSelectOp(id: string): SettingsPathOp;
/**
 * Read one settings namespace descriptor from `describe`, supporting both the
 * host array shape and the remote `{ namespaces }` wrapper.
 *
 * @param settings - settings service, when available.
 * @param ns - namespace id.
 * @returns plain value and revision, or undefined when unreadable.
 */
export declare function readNamespaceDescriptor(settings: SettingsService | undefined, ns: string): NamespaceDescriptor | undefined;
/** Resolve the settings service through the host service reader. */
export declare function settingsServiceOf(serviceOf: ((name: string) => unknown) | undefined): SettingsService | undefined;
/** Return why settings writes are unavailable, or undefined when they are available. */
export declare function settingsProblem(settings: SettingsService | undefined): string | undefined;
/**
 * Apply path operations to one settings namespace using its current revision.
 *
 * @param settings - settings service.
 * @param ns - namespace id.
 * @param ops - ordered path operations.
 * @returns ok or an unavailable/error outcome with reason.
 */
export declare function applySettingsOps(settings: SettingsService | undefined, ns: string, ops: readonly SettingsPathOp[]): Promise<SettingsOutcome>;
/** Read the selected search provider from the web settings namespace. */
export declare function selectedProviderOf(settings: SettingsService | undefined): string | null;
/** Check one credential name through the optional readiness probe. */
export declare function keyReadyOf(keyReady: ((envName: string) => Promise<boolean>) | undefined, envName: string): Promise<boolean | undefined>;
/**
 * Build the warnings of selecting a provider that is disabled or lacks a key.
 *
 * @param id - provider id.
 * @param entry - effective enabled flag and credential name.
 * @param keyReady - optional credential readiness probe.
 * @returns warning list, empty when selection is clean.
 */
export declare function selectionWarnings(id: string, entry: {
    enabled: boolean;
    apiKeyEnv: string;
}, keyReady: ((envName: string) => Promise<boolean>) | undefined): Promise<string[]>;
