/**
 * JSON POST transport shared by the web search providers.
 *
 * Every search request is a single POST with a JSON body, no followed
 * redirects, a combined caller cancellation and timeout signal, a streaming
 * response byte cap and fixed error messages that never echo the API key, the
 * query, the request headers or the response body.
 *
 * @module @kara/dsh-systemone-tools/web-search/transport
 */
import type { SearchFetchFn } from './types.js';
/** Default fetch backed by the global `fetch`, narrowed to the used shape. */
export declare const defaultSearchFetch: SearchFetchFn;
/** Options of one JSON POST request. */
export interface SearchPostJsonOptions {
    readonly url: string;
    readonly headers: Record<string, string>;
    readonly body: unknown;
    readonly timeoutMs: number;
    readonly maxResponseBytes: number;
    readonly providerName: string;
    readonly fetchFn?: SearchFetchFn;
    readonly signal?: AbortSignal;
}
/**
 * POST one JSON body and parse the JSON response under fixed safety limits.
 *
 * @param options - request target, headers, body, limits and cancellation signal.
 * @returns the parsed JSON response payload.
 */
export declare function postJson(options: SearchPostJsonOptions): Promise<unknown>;
