/**
 * A search provider backed by the Exa Search API.
 *
 * It registers on the DSH web service beside the clean fetch provider, so
 * the existing `web_search` tool gains an indexed source without a new
 * model-facing tool. The provider is opt-in: it reports unavailable while
 * `webSearchExa.enabled` is off, and it never sends a request without a
 * resolvable key. To use it, enable the switch and point
 * `web.searchProvider` at `systemone-exa`.
 *
 * @module @kara/dsh-systemone-tools/web-search/provider
 */
import type { FetchFn } from '../clean-fetch/provider.js';
/** Stable provider id; this is what `searchProvider` selects. */
export declare const EXA_SEARCH_PROVIDER_ID = "systemone-exa";
/** Exa search types this provider may send. */
export type ExaSearchType = 'lite' | 'auto' | 'deep-lite' | 'deep';
/** User-managed Exa web search configuration section. */
export interface WebSearchExaConfig {
    enabled: boolean;
    apiKeyEnv: string;
    baseURL: string;
    searchType: ExaSearchType;
    includeText: boolean;
    includeTextMaxChars: number;
    timeoutMs: number;
    maxResponseBytes: number;
}
/** Partial Exa configuration as it arrives from the plugin configuration row. */
export interface WebSearchExaConfigInput {
    enabled?: boolean;
    apiKeyEnv?: string;
    baseURL?: string;
    searchType?: string;
    includeText?: boolean;
    includeTextMaxChars?: number;
    timeoutMs?: number;
    maxResponseBytes?: number;
}
/** One citeable source in the shape the web service registry accepts. */
export interface WebSearchSourceLike {
    readonly url: string;
    readonly title?: string;
    readonly snippet?: string;
    readonly summary?: string;
    readonly publishedAt?: string;
}
/** Normalized search outcome handed back to the web seam. */
export interface WebSearchResultLike {
    readonly sources: readonly WebSearchSourceLike[];
    readonly truncated: boolean;
}
/** Search request shape the web service passes to one provider. */
export interface WebSearchRequestLike {
    readonly query: string;
    readonly maxResults?: number;
    readonly llmProvider?: string;
}
/** Search provider shape the web service registry accepts. */
export interface WebSearchProviderLike {
    readonly id: string;
    readonly title?: string;
    readonly description?: Record<string, string>;
    available(): boolean;
    ready?(llmProvider?: string): Promise<boolean>;
    search(request: WebSearchRequestLike, signal?: AbortSignal): Promise<WebSearchResultLike>;
}
/** Web access service surface the Exa provider registers into. */
export interface WebSearchServiceLike {
    registerSearchProvider(provider: WebSearchProviderLike): (() => void) | void;
    [key: string]: unknown;
}
/** Credential resolver shape, injectable so tests never read a real store. */
export type ExaKeyResolver = (envName: string) => Promise<string | undefined>;
/** Resolved defaults, so the plugin config and its tests agree on every value. */
export declare const DEFAULT_WEB_SEARCH_EXA_CONFIG: WebSearchExaConfig;
/** Merge a partial configuration section over the defaults, validating every field. */
export declare function resolveWebSearchExaConfig(input: WebSearchExaConfigInput | undefined): WebSearchExaConfig;
/** Map one Exa search response body into the normalized search outcome. */
export declare function mapExaSearchResponse(payload: unknown, config: WebSearchExaConfig): WebSearchResultLike;
/** Options of one Exa search provider instance. */
export interface ExaSearchProviderOptions {
    readonly config: () => WebSearchExaConfigInput | undefined;
    readonly resolveKey: ExaKeyResolver;
    readonly fetchFn?: FetchFn;
}
/** A search provider backed by the Exa Search API. */
export declare class ExaSearchProvider implements WebSearchProviderLike {
    /** Registry id. */
    readonly id = "systemone-exa";
    /** Display name shown in the provider picker. */
    readonly title = "Exa (System One)";
    /** What this provider does and what it costs, shown under its name in the picker. */
    readonly description: Record<string, string>;
    /** Live configuration reader, resolved fresh on every operation. */
    private readonly configOf;
    /** Credential resolver consulted on every search and readiness check. */
    private readonly resolveKeyFor;
    /** Fetch function, injectable for offline tests. */
    private readonly fetchFn;
    /** Create one provider from a live config reader and a credential resolver. */
    constructor(options: ExaSearchProviderOptions);
    /** Usable only while the Exa web search switch is on. */
    available(): boolean;
    /** Ready only while enabled and a key resolves, with no network call. */
    ready(): Promise<boolean>;
    /**
     * Run one Exa search and map its results to citeable sources.
     *
     * @param request - the query and the optional result bound.
     * @param signal - optional caller cancellation.
     * @returns normalized sources in Exa order, deduplicated by URL.
     */
    search(request: WebSearchRequestLike, signal?: AbortSignal): Promise<WebSearchResultLike>;
}
