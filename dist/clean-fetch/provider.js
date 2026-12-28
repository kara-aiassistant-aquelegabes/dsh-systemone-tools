/**
 * A fetch provider that cleans pages before the harness reads them.
 *
 * It mirrors the transport hygiene of the built-in HTTP provider (public
 * HTTP(S) only, no embedded credentials, bounded URL length, same-origin
 * redirects, byte and time caps) and adds one step: the decoded HTML passes
 * through `cleanHtml`, which removes advertising containers, newsletter
 * boxes, app bars and short call-to-action blocks before any character cap
 * is applied.
 *
 * The provider is opt-in. It is registered with the web service but reports
 * itself unavailable while `cleanFetch.enabled` is off, so a second usable
 * fetch provider never makes the harness choice ambiguous for deployments
 * that did not ask for it. To use it, enable the switch and point
 * `web.fetchProvider` at `systemone-clean-http`.
 *
 * @module @kara/dsh-systemone-tools/clean-fetch/provider
 */
import { cleanHtml } from './clean-html.js';
/** Stable provider id; this is what `fetchProvider` selects. */
export const CLEAN_FETCH_PROVIDER_ID = 'systemone-clean-http';
/** Default fetch backed by the global `fetch`, narrowed to the used shape. */
const defaultFetch = (input, init) => fetch(input, init);
/** Hosts that must never be fetched (loopback, private ranges, link-local). */
const BLOCKED_HOST_PATTERNS = [
    /(^|\.)localhost$/i,
    /(^|\.)local$/i,
    /^127\./,
    /^10\./,
    /^192\.168\./,
    /^172\.(1[6-9]|2\d|3[01])\./,
    /^169\.254\./,
    /^0\./,
    /^::1$/,
    /^::$/,
    /^fe[89ab][0-9a-f]:/i,
    /^f[cd][0-9a-f]{2}:/i,
];
/** Which content types are decoded as text. */
const TEXTUAL_CONTENT_TYPE = /^(?:text\/|application\/(?:xhtml\+xml|xml|json|[a-z0-9!#$&^_.+-]+\+(?:json|xml)))/i;
/** Maximum accepted URL length, matching the built-in HTTP fetch provider. */
const MAX_URL_LENGTH = 2048;
/** Merge a partial configuration section over the default limits. */
export function resolveCleanFetchLimits(input) {
    const limits = { ...DEFAULT_CLEAN_FETCH_LIMITS };
    if (input !== null && typeof input === 'object') {
        for (const [key, value] of Object.entries(input)) {
            if (value !== undefined && value !== null && value !== '') {
                limits[key] = value;
            }
        }
    }
    return {
        maxResponseBytes: Number(limits.maxResponseBytes),
        maxBodyChars: Number(limits.maxBodyChars),
        timeoutMs: Number(limits.timeoutMs),
        maxRedirects: Number(limits.maxRedirects),
        userAgent: String(limits.userAgent),
    };
}
/** A fetch provider that strips promotional blocks from HTML before returning. */
export class CleanFetchProvider {
    /** Registry id. */
    id = CLEAN_FETCH_PROVIDER_ID;
    /** Display name shown in the provider picker. */
    title = 'Clean HTTP (System One)';
    /** What this provider does, shown under its name in the picker. */
    description = {
        en: 'Fetches public pages and removes advertising, newsletter and app-promotion blocks before the page reaches the model.',
        pt: 'Busca páginas públicas e remove blocos de publicidade, newsletter e divulgação de aplicativo antes de a página chegar ao modelo.',
        es: 'Obtiene páginas públicas y elimina bloques de publicidad, boletines y promoción de aplicaciones antes de que la página llegue al modelo.',
        zh: '获取公共页面，并在页面到达模型之前删除广告、订阅和应用推广区块。',
    };
    /** Resolved transport and size limits. */
    limits;
    /** Switch reader consulted by `available()`. */
    isEnabled;
    /** Fetch function, injectable for offline tests. */
    fetchFn;
    /** Create one provider with resolved limits and an optional switch reader. */
    constructor(options) {
        this.limits = options.limits;
        this.isEnabled = options.isEnabled;
        this.fetchFn = options.fetchFn ?? defaultFetch;
    }
    /** Usable only while the clean fetch switch is on. */
    available() {
        return this.isEnabled === undefined ? true : this.isEnabled();
    }
    /**
     * Retrieve one URL, cleaning an HTML body.
     *
     * @param request - the URL to fetch.
     * @param signal - optional caller cancellation.
     * @returns the retrieval outcome; non-2xx responses resolve descriptively.
     */
    async fetch(request, signal) {
        const controller = new AbortController();
        /** Abort the combined controller when the caller signal fires. */
        const forwardAbort = () => controller.abort();
        if (signal !== undefined) {
            if (signal.aborted)
                controller.abort();
            else
                signal.addEventListener('abort', forwardAbort, { once: true });
        }
        const timer = setTimeout(() => controller.abort(), this.limits.timeoutMs);
        try {
            return await this.followAndRead(request.url, controller.signal);
        }
        finally {
            clearTimeout(timer);
            if (signal !== undefined)
                signal.removeEventListener('abort', forwardAbort);
        }
    }
    /**
     * Follow same-origin redirects, then read the final response.
     *
     * @param initialUrl - the URL the caller asked for.
     * @param signal - the combined timeout and caller signal.
     * @returns the final fetched and cleaned page.
     */
    async followAndRead(initialUrl, signal) {
        let currentUrl = this.validateUrl(initialUrl);
        let redirectsFollowed = 0;
        for (;;) {
            const response = await this.fetchFn(currentUrl.toString(), {
                method: 'GET',
                redirect: 'manual',
                headers: {
                    'user-agent': this.limits.userAgent,
                    accept: 'text/html,application/xhtml+xml,text/*;q=0.9,application/json;q=0.8',
                },
                signal,
            });
            if (response.status >= 300 && response.status < 400) {
                if (redirectsFollowed >= this.limits.maxRedirects) {
                    await response.body?.cancel();
                    throw new Error(`exceeded the maximum of ${this.limits.maxRedirects} redirects`);
                }
                const location = response.headers.get('location');
                if (location === null) {
                    await response.body?.cancel();
                    throw new Error(`redirect response (HTTP ${response.status}) without a Location header`);
                }
                const target = new URL(location, currentUrl);
                this.assertPublicUrl(target);
                if (target.origin !== currentUrl.origin) {
                    await response.body?.cancel();
                    throw new Error(`cross-origin redirect to ${target.origin} is not followed automatically`);
                }
                await response.body?.cancel();
                currentUrl = target;
                redirectsFollowed += 1;
                continue;
            }
            return await this.readBody(response, currentUrl);
        }
    }
    /**
     * Reject anything that is not a public HTTP(S) destination.
     *
     * @param raw - the URL as requested.
     * @returns the parsed URL.
     */
    validateUrl(raw) {
        if (raw.length > MAX_URL_LENGTH) {
            throw new Error(`URL exceeds the maximum length of ${MAX_URL_LENGTH}`);
        }
        let url;
        try {
            url = new URL(raw);
        }
        catch {
            throw new Error(`invalid URL "${raw}"`);
        }
        this.assertPublicUrl(url);
        return url;
    }
    /**
     * Reject non-HTTP(S) schemes and private destinations.
     *
     * @param url - the parsed URL to check.
     */
    assertPublicUrl(url) {
        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
            throw new Error(`only http and https are supported, got "${url.protocol}"`);
        }
        if (url.username.length > 0 || url.password.length > 0) {
            throw new Error('credentials in URLs are not allowed');
        }
        if (url.href.length > MAX_URL_LENGTH) {
            throw new Error(`URL exceeds the maximum length of ${MAX_URL_LENGTH}`);
        }
        const host = url.hostname.replace(/^\[|\]$/g, '');
        if (host === '')
            throw new Error('URL has no host');
        if (BLOCKED_HOST_PATTERNS.some((pattern) => pattern.test(host))) {
            throw new Error(`refusing to fetch a private or loopback address (${host})`);
        }
    }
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
    async readCappedBody(response) {
        const cap = this.limits.maxResponseBytes;
        const reader = response.body?.getReader?.();
        if (reader === undefined) {
            const buffered = new Uint8Array(await response.arrayBuffer());
            if (buffered.byteLength > cap) {
                throw new Error(`response body exceeds ${cap} bytes`);
            }
            return buffered;
        }
        const chunks = [];
        let total = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done)
                break;
            if (value !== undefined) {
                total += value.byteLength;
                if (total > cap) {
                    try {
                        await reader.cancel?.();
                    }
                    catch { /* The refusal below is the outcome either way. */ }
                    throw new Error(`response body exceeds ${cap} bytes`);
                }
                chunks.push(value);
            }
        }
        const joined = new Uint8Array(total);
        let offset = 0;
        for (const chunk of chunks) {
            joined.set(chunk, offset);
            offset += chunk.byteLength;
        }
        return joined;
    }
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
    async readBody(response, finalUrl) {
        const contentType = response.headers.get('content-type');
        if (contentType === null || !TEXTUAL_CONTENT_TYPE.test(contentType)) {
            await response.body?.cancel();
            throw new Error(`unsupported content type "${contentType ?? 'unknown'}"`);
        }
        const declaredCharset = /charset="?([^";]+)"?/i.exec(contentType);
        let decoder;
        try {
            decoder = new TextDecoder(declaredCharset ? (declaredCharset[1] ?? '').trim() : 'utf-8');
        }
        catch {
            await response.body?.cancel();
            throw new Error(`unsupported charset in "${contentType}"`);
        }
        const buffer = await this.readCappedBody(response);
        const isHtml = /html/i.test(contentType);
        let text = decoder.decode(buffer);
        if (isHtml)
            text = cleanHtml(text);
        let truncated = false;
        if (text.length > this.limits.maxBodyChars) {
            text = text.slice(0, this.limits.maxBodyChars);
            truncated = true;
        }
        return {
            url: finalUrl.toString(),
            statusCode: response.status,
            body: { kind: isHtml ? 'html' : 'text', content: text },
            truncated,
        };
    }
}
/** Resolved defaults, so the plugin config and its tests agree on every limit. */
export const DEFAULT_CLEAN_FETCH_LIMITS = {
    maxResponseBytes: 5_000_000,
    maxBodyChars: 100_000,
    timeoutMs: 30_000,
    maxRedirects: 5,
    userAgent: 'deepseek-harness/0.0.1 (+https://github.com/deepseek-ai)',
};
