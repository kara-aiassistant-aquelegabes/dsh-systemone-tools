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
export const MAX_SEARCH_BASE_URL_LENGTH = 2048;
/** Error text shared by every base URL refusal. */
const SEARCH_BASE_URL_ERROR = 'search baseURL must be an HTTPS URL without credentials, query or fragment';
/**
 * Parse and validate one provider base URL.
 *
 * @param value - candidate base URL from the configuration.
 * @returns the parsed URL, or undefined when the value is not an acceptable base URL.
 */
export function parseSearchBaseUrl(value) {
    if (typeof value !== 'string')
        return undefined;
    const trimmed = value.trim();
    if (trimmed === '' || trimmed.length > MAX_SEARCH_BASE_URL_LENGTH)
        return undefined;
    let url;
    try {
        url = new URL(trimmed);
    }
    catch {
        return undefined;
    }
    if (url.protocol !== 'https:')
        return undefined;
    if (url.username !== '' || url.password !== '')
        return undefined;
    if (url.search !== '')
        return undefined;
    if (url.hash !== '')
        return undefined;
    return url;
}
/**
 * Whether a value is an acceptable provider base URL.
 *
 * @param value - candidate base URL from the configuration.
 * @returns true when the value parses as an HTTPS URL without credentials, query or fragment.
 */
export function isValidSearchBaseUrl(value) {
    return parseSearchBaseUrl(value) !== undefined;
}
/**
 * Resolve the search endpoint of one provider from its base URL.
 *
 * Trailing slashes on the base path are trimmed and `/search` is appended.
 *
 * @param baseURL - provider base URL.
 * @returns the endpoint URL.
 */
export function searchEndpoint(baseURL) {
    const base = parseSearchBaseUrl(baseURL);
    if (base === undefined) {
        throw new Error(SEARCH_BASE_URL_ERROR);
    }
    const path = base.pathname.replace(/\/+$/, '');
    base.pathname = `${path}/search`;
    return base;
}
