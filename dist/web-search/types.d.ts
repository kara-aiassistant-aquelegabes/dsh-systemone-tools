/**
 * Structural contracts of the web search providers.
 *
 * The plugin does not import any DSH runtime package. These interfaces model
 * the narrow seam the providers touch: the search provider shape registered
 * on `ctx.web`, the request and result vocabulary, the adapter contract that
 * turns one search API into that shape, and the configuration entry managed by
 * the Host schema and the agent tool.
 *
 * @module @kara/dsh-systemone-tools/web-search/types
 */
/** One search request as the web seam passes it to a provider. */
export interface WebSearchRequestLike {
    readonly query: string;
    readonly maxResults?: number;
    readonly llmProvider?: string;
}
/** One citeable source returned to the web seam. */
export interface WebSearchSourceLike {
    readonly url: string;
    readonly title?: string;
    readonly snippet?: string;
    readonly summary?: string;
    readonly publishedAt?: string;
}
/** Normalized search result handed back to the web seam. */
export interface WebSearchResultLike {
    readonly content?: string;
    readonly sources: readonly WebSearchSourceLike[];
    readonly truncated: boolean;
}
/** Search provider shape registered with `ctx.web.registerSearchProvider`. */
export interface WebSearchProviderLike {
    readonly id: string;
    readonly title?: string;
    readonly description?: Record<string, string>;
    available(): boolean;
    ready?(llmProvider: string | undefined): Promise<boolean>;
    search(request: WebSearchRequestLike, signal?: AbortSignal): Promise<WebSearchResultLike>;
}
/** One registered provider as listed by the web service. */
export interface WebSearchProviderInfoLike {
    readonly id: string;
    readonly title?: string;
}
/** Search and fetch provider lists exposed by the web service. */
export interface WebProviderListLike {
    readonly search?: readonly WebSearchProviderInfoLike[];
    readonly fetch?: readonly {
        readonly id: string;
    }[];
}
/** Web service surface the search providers register into. */
export interface WebSearchServiceLike {
    registerSearchProvider(provider: WebSearchProviderLike): (() => void) | void;
    listProviders?(): WebProviderListLike;
    [key: string]: unknown;
}
/** User-managed configuration of one provider instance. */
export interface WebSearchProviderEntryConfig {
    adapter: string;
    enabled: boolean;
    title: string;
    apiKeyEnv: string;
    baseURL: string;
    options: Record<string, unknown>;
}
/** User-managed web search configuration section. */
export interface WebSearchConfig {
    file?: string;
    providers: Record<string, WebSearchProviderEntryConfig>;
}
/** Normalized provider entry with defaults applied and options validated. */
export interface NormalizedSearchProviderConfig {
    readonly id: string;
    readonly adapter: string;
    readonly enabled: boolean;
    readonly title: string;
    readonly apiKeyEnv: string;
    readonly baseURL: string;
    readonly options: Record<string, unknown>;
}
/** Resolver of a credential reference or environment variable name. */
export type KeyResolver = (envName: string) => Promise<string | undefined>;
/** Minimal response shape the search transport reads from a fetch call. */
export interface SearchFetchResponseLike {
    readonly status: number;
    readonly headers: {
        get(name: string): string | null;
    };
    readonly body?: {
        cancel(): Promise<void> | void;
        getReader?: () => {
            read(): Promise<{
                done: boolean;
                value?: Uint8Array;
            }>;
            cancel?: () => Promise<void> | void;
        };
    } | null;
    arrayBuffer(): Promise<ArrayBuffer>;
}
/** Fetch function shape, injectable so tests never touch the network. */
export type SearchFetchFn = (input: string, init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
    redirect?: string;
}) => Promise<SearchFetchResponseLike>;
/** One provider HTTP request built by an adapter. */
export interface WebSearchAdapterRequest {
    readonly url: string;
    readonly headers: Record<string, string>;
    readonly body: unknown;
}
/** Options passed to an adapter when it builds one provider request. */
export interface WebSearchBuildRequestOptions {
    readonly query: string;
    readonly maxResults: number;
    readonly key: string;
    readonly entry: NormalizedSearchProviderConfig;
    readonly options: Record<string, unknown>;
}
/** Adapter contract: one search API mapped to the web seam vocabulary. */
export interface WebSearchAdapter {
    readonly kind: string;
    readonly defaultTitle: string;
    readonly description: Record<string, string>;
    readonly defaults: {
        readonly apiKeyEnv: string;
        readonly baseURL: string;
        readonly options: Record<string, unknown>;
    };
    readonly optionKeys: readonly string[];
    normalizeOptions(input: unknown): Record<string, unknown>;
    buildRequest(options: WebSearchBuildRequestOptions): WebSearchAdapterRequest;
    mapResponse(payload: unknown, options: Record<string, unknown>): WebSearchResultLike;
}
/** One configuration error found while normalizing provider entries. */
export interface WebSearchConfigError {
    readonly id: string;
    readonly message: string;
}
/** Result of normalizing the raw configuration section. */
export interface ResolvedWebSearchConfig {
    readonly entries: Map<string, NormalizedSearchProviderConfig>;
    readonly errors: readonly WebSearchConfigError[];
}
/** Registered providers and current configuration errors of one registry. */
export interface WebSearchStatus {
    readonly registered: readonly string[];
    readonly enabled: readonly string[];
    readonly errors: readonly WebSearchConfigError[];
}
/** Structural logger accepted by the registry. */
export interface SearchLoggerLike {
    warn?(message: string): void;
}
