import type { SettingsPathOp } from '../types.js';
import type { WebSearchConfig, WebSearchProviderEntryConfig } from './types.js';
/** Credential name prefix the agent tool may invent for a custom provider. */
export declare const AGENT_API_KEY_PREFIX = "SYSTEMONE_WEB_SEARCH_";
/** Maximum accepted length of a provider display title. */
export declare const MAX_TITLE_LENGTH = 80;
/** One provider entry as the agent tool receives it. */
export interface SetInput {
    adapter?: string;
    enabled?: boolean;
    title?: string;
    apiKeyEnv?: string;
    baseURL?: string;
    options?: unknown;
}
/** Result of a validation or plan build. */
export type PlanResult<T> = ({
    ok: true;
} & T) | {
    ok: false;
    reason: string;
};
/** Plan for creating or updating one provider entry. */
export interface SetPlan {
    readonly id: string;
    readonly entry: WebSearchProviderEntryConfig;
    readonly created: boolean;
    readonly builtin: boolean;
    readonly settingsOps: readonly SettingsPathOp[];
    readonly overlayEntry?: Record<string, unknown>;
}
/** Plan for removing one custom provider entry. */
export interface RemovePlan {
    readonly id: string;
}
/** Format an unknown thrown value as one bounded message line. */
export declare function describeError(error: unknown): string;
/** Whether one provider id belongs to the built-in defaults. */
export declare function isBuiltinProvider(id: string): boolean;
/** Read one raw provider entry from a web search config section. */
export declare function currentProvider(config: WebSearchConfig | undefined, id: string): WebSearchProviderEntryConfig | undefined;
/**
 * Validate a set request and build the resulting entry, settings operations and
 * overlay entry.
 *
 * @param idInput - provider id from the tool call.
 * @param input - provided fields; omitted fields are preserved.
 * @param config - effective web search config section.
 * @returns plan on success, failure reason otherwise.
 */
export declare function buildSetPlan(idInput: string, input: SetInput, config: WebSearchConfig | undefined): PlanResult<SetPlan>;
/**
 * Validate a remove request for one overlay-managed custom provider.
 *
 * @param idInput - provider id from the tool call.
 * @param config - effective web search config section.
 * @param overlayProviders - provider entries currently stored in the overlay.
 * @returns removal plan on success, failure reason otherwise.
 */
export declare function buildRemovePlan(idInput: string, config: WebSearchConfig | undefined, overlayProviders: Record<string, Record<string, unknown>>): PlanResult<RemovePlan>;
