import type { KeyResolver, SearchFetchFn, WebSearchAdapter, WebSearchProviderLike, WebSearchRequestLike, WebSearchResultLike } from './types.js';
/** Options of one configured search provider instance. */
export interface ConfiguredSearchProviderOptions {
    readonly id: string;
    readonly adapter: WebSearchAdapter;
    readonly getRawEntry: () => unknown;
    readonly resolveKey: KeyResolver;
    readonly fetchFn?: SearchFetchFn;
}
/** A search provider whose availability and requests follow its live configuration entry. */
export declare class ConfiguredSearchProvider implements WebSearchProviderLike {
    /** Registry id of this provider. */
    readonly id: string;
    /** Adapter bound to this provider instance. */
    private readonly adapter;
    /** Live raw entry reader of the configuration section. */
    private readonly getRawEntry;
    /** Credential resolver used by readiness checks and searches. */
    private readonly resolveKey;
    /** Fetch implementation, injectable for offline tests. */
    private readonly fetchFn;
    /** Create one provider bound to an id, an adapter and a live entry reader. */
    constructor(options: ConfiguredSearchProviderOptions);
    /** Display title from the live normalized entry, falling back to the adapter title. */
    get title(): string;
    /** Localized description supplied by the adapter. */
    get description(): Record<string, string>;
    /** Usable only while the live entry is enabled with a valid base URL; never resolves the key. */
    available(): boolean;
    /** Ready when enabled, valid and the resolved key is non-empty; never touches the network. */
    ready(_llmProvider?: string): Promise<boolean>;
    /**
     * Run one search through the adapter and the shared JSON POST transport.
     *
     * @param request - query and optional result limit.
     * @param signal - optional caller cancellation.
     * @returns the normalized search result with `truncated: false`.
     */
    search(request: WebSearchRequestLike, signal?: AbortSignal): Promise<WebSearchResultLike>;
    /**
     * Normalize the live entry when it is valid for the bound adapter.
     *
     * @returns the normalized entry, or undefined when unavailable or invalid.
     */
    private liveEntry;
    /**
     * Read the raw entry without letting a configuration reader failure escape.
     *
     * @returns the raw entry, or undefined when the reader fails.
     */
    private readRawEntry;
}
