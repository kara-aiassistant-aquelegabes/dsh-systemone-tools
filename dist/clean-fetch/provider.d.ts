/** Stable provider id; this is what `fetchProvider` selects. */
export declare const CLEAN_FETCH_PROVIDER_ID = "systemone-clean-http";
/** Transport and size limits of the clean fetch provider. */
export interface CleanFetchLimits {
    readonly maxResponseBytes: number;
    readonly maxBodyChars: number;
    readonly timeoutMs: number;
    readonly maxRedirects: number;
    readonly userAgent: string;
}
/** Partial limits as they arrive from the plugin configuration row. */
export interface CleanFetchLimitsInput {
    maxResponseBytes?: number;
    maxBodyChars?: number;
    timeoutMs?: number;
    maxRedirects?: number;
    userAgent?: string;
}
/** User-managed clean fetch configuration section. */
export interface CleanFetchConfig {
    enabled: boolean;
    maxResponseBytes: number;
    maxBodyChars: number;
    timeoutMs: number;
    maxRedirects: number;
    userAgent: string;
}
/** Fetch provider shape the web service registry accepts. */
export interface WebFetchProviderLike {
    readonly id: string;
    readonly title?: string;
    readonly description?: Record<string, string>;
    available(): boolean;
    fetch(request: {
        readonly url: string;
    }, signal?: AbortSignal): Promise<unknown>;
}
/** Web access service surface the clean fetch provider registers into. */
export interface WebServiceLike {
    registerFetchProvider(provider: WebFetchProviderLike): (() => void) | void;
    [key: string]: unknown;
}
/** Minimal response shape the provider needs from a fetch call. */
export interface FetchResponseLike {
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
export type FetchFn = (input: string, init?: {
    method?: string;
    redirect?: string;
    headers?: Record<string, string>;
    signal?: AbortSignal;
}) => Promise<FetchResponseLike>;
/** Normalized fetch outcome handed back to the web seam. */
export interface CleanFetchResult {
    readonly url: string;
    readonly statusCode: number;
    readonly body: {
        readonly kind: 'html' | 'text';
        readonly content: string;
    };
    readonly truncated: boolean;
}
/** Options of one clean fetch provider instance. */
export interface CleanFetchProviderOptions {
    readonly limits: CleanFetchLimits;
    readonly isEnabled?: () => boolean;
    readonly fetchFn?: FetchFn;
}
/**
 * Merge a partial configuration section over the default limits.
 *
 * @param input - partial limits from the configuration row, when present.
 * @returns the resolved limits with every default applied.
 */
export declare function resolveCleanFetchLimits(input: CleanFetchLimitsInput | undefined): CleanFetchLimits;
/** A fetch provider that strips promotional blocks from HTML before returning. */
export declare class CleanFetchProvider {
    /** Registry id. */
    readonly id = "systemone-clean-http";
    /** Display name shown in the provider picker. */
    readonly title = "Clean HTTP (System One)";
    /** What this provider does, shown under its name in the picker. */
    readonly description: Record<string, string>;
    /** Resolved transport and size limits. */
    private readonly limits;
    /** Switch reader consulted by `available()`. */
    private readonly isEnabled;
    /** Fetch function, injectable for offline tests. */
    private readonly fetchFn;
    /**
     * Create one provider with resolved limits and an optional switch reader.
     *
     * @param options - limits, optional switch reader and optional fetch function.
     */
    constructor(options: CleanFetchProviderOptions);
    /** Usable only while the clean fetch switch is on. */
    available(): boolean;
    /**
     * Retrieve one URL, cleaning an HTML body.
     *
     * @param request - the URL to fetch.
     * @param signal - optional caller cancellation.
     * @returns the retrieval outcome; non-2xx responses resolve descriptively.
     */
    fetch(request: {
        readonly url: string;
    }, signal?: AbortSignal): Promise<CleanFetchResult>;
    /**
     * Follow same-origin redirects, then read the final response.
     *
     * @param initialUrl - the URL the caller asked for.
     * @param signal - the combined timeout and caller signal.
     * @returns the final fetched and cleaned page.
     */
    private followAndRead;
    /**
     * Reject anything that is not a public HTTP(S) destination.
     *
     * @param raw - the URL as requested.
     * @returns the parsed URL.
     */
    private validateUrl;
    /**
     * Reject non-HTTP(S) schemes and private destinations.
     *
     * @param url - the parsed URL to check.
     */
    private assertPublicUrl;
    /**
     * Read the response body under the byte cap, streaming when possible.
     *
     * A reader-backed body is consumed chunk by chunk and cancelled as soon
     * as the cap is exceeded, so a hostile server cannot force an unbounded
     * allocation before the refusal. Bodies without a reader fall back to
     * `arrayBuffer()` and the same cap check right after.
     *
     * @param response - the final HTTP response.
     * @returns the buffered body bytes, at most the configured cap.
     */
    private readCappedBody;
    /**
     * Read, cap, and decode the body; clean it when it is HTML.
     *
     * Cleaning runs before the character cap: the promotional share of a page
     * can exceed the whole body cap, so cutting first would spend the budget
     * on blocks that were about to be removed and lose real content.
     *
     * @param response - the final HTTP response.
     * @param finalUrl - the URL after allowed redirects.
     * @returns the decoded, cleaned and capped body.
     */
    private readBody;
}
/** Resolved defaults, so the plugin config and its tests agree on every limit. */
export declare const DEFAULT_CLEAN_FETCH_LIMITS: CleanFetchLimits;
