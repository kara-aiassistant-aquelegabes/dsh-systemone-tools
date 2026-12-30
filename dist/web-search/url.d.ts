/**
 * Base URL validation and endpoint resolution for the web search providers.
 *
 * A provider base URL is an HTTPS origin, optionally with a path prefix:
 * plain HTTP, embedded credentials, query strings, fragments and plain empty
 * or oversized values are refused before any request is made.
 *
 * @module @kara/dsh-systemone-tools/web-search/url
 */
/** Maximum accepted provider base URL length, after trimming. */
export declare const MAX_SEARCH_BASE_URL_LENGTH = 2048;
/**
 * Parse and validate one provider base URL.
 *
 * @param value - candidate base URL from the configuration.
 * @returns the parsed URL, or undefined when the value is not an acceptable base URL.
 */
export declare function parseSearchBaseUrl(value: unknown): URL | undefined;
/**
 * Whether a value is an acceptable provider base URL.
 *
 * @param value - candidate base URL from the configuration.
 * @returns true when the value parses as an HTTPS URL without credentials, query or fragment.
 */
export declare function isValidSearchBaseUrl(value: unknown): boolean;
/**
 * Resolve the search endpoint of one provider from its base URL.
 *
 * Trailing slashes on the base path are trimmed and `/search` is appended.
 *
 * @param baseURL - provider base URL.
 * @returns the endpoint URL.
 */
export declare function searchEndpoint(baseURL: unknown): URL;
