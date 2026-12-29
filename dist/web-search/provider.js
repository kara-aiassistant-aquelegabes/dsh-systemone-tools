/** Stable provider id; this is what `searchProvider` selects. */
export const EXA_SEARCH_PROVIDER_ID = 'systemone-exa';
/** Default fetch backed by the global `fetch`, narrowed to the used shape. */
const defaultFetch = (input, init) => fetch(input, init);
/** Search types accepted in place of an unknown configured value. */
const SEARCH_TYPES = ['lite', 'auto', 'deep-lite', 'deep'];
/** Resolved defaults, so the plugin config and its tests agree on every value. */
export const DEFAULT_WEB_SEARCH_EXA_CONFIG = {
    enabled: false,
    apiKeyEnv: 'EXA_API_KEY',
    baseURL: 'https://api.exa.ai',
    searchType: 'lite',
    includeText: false,
    includeTextMaxChars: 4000,
    timeoutMs: 15_000,
    maxResponseBytes: 2_000_000,
};
/** Clamp one numeric setting into its range, falling back when not finite. */
function clampInt(value, min, max, fallback) {
    if (typeof value !== 'number' || !Number.isFinite(value))
        return fallback;
    return Math.min(max, Math.max(min, Math.floor(value)));
}
/** Normalize a configured API root, falling back when it is not a clean HTTPS root. */
function normalizeBaseURL(value) {
    if (typeof value !== 'string' || value.trim().length === 0)
        return DEFAULT_WEB_SEARCH_EXA_CONFIG.baseURL;
    try {
        const url = new URL(value.trim());
        if (url.protocol !== 'https:' || url.username.length > 0 || url.password.length > 0 || url.search.length > 0 || url.hash.length > 0) {
            return DEFAULT_WEB_SEARCH_EXA_CONFIG.baseURL;
        }
        const path = url.pathname.replace(/\/+$/, '');
        return `${url.origin}${path}`;
    }
    catch {
        return DEFAULT_WEB_SEARCH_EXA_CONFIG.baseURL;
    }
}
/** Build the search endpoint from a normalized API root without doubling `/search`. */
function searchEndpoint(baseURL) {
    return baseURL.endsWith('/search') ? baseURL : `${baseURL}/search`;
}
/** Merge a partial configuration section over the defaults, validating every field. */
export function resolveWebSearchExaConfig(input) {
    const raw = input !== null && typeof input === 'object' ? input : {};
    const defaults = DEFAULT_WEB_SEARCH_EXA_CONFIG;
    const apiKeyEnv = typeof raw.apiKeyEnv === 'string' && raw.apiKeyEnv.trim().length > 0 ? raw.apiKeyEnv.trim() : defaults.apiKeyEnv;
    const searchType = SEARCH_TYPES.includes(raw.searchType)
        ? raw.searchType
        : defaults.searchType;
    return {
        enabled: raw.enabled === true,
        apiKeyEnv,
        baseURL: normalizeBaseURL(raw.baseURL ?? defaults.baseURL),
        searchType,
        includeText: raw.includeText === true,
        includeTextMaxChars: clampInt(raw.includeTextMaxChars, 500, 20_000, defaults.includeTextMaxChars),
        timeoutMs: clampInt(raw.timeoutMs, 1000, 120_000, defaults.timeoutMs),
        maxResponseBytes: clampInt(raw.maxResponseBytes, 1000, 20_000_000, defaults.maxResponseBytes),
    };
}
/** Collapse whitespace in one string field and cap it, or return undefined when empty. */
function collapsedText(value, cap) {
    if (typeof value !== 'string')
        return undefined;
    const collapsed = value.replace(/\s+/g, ' ').trim();
    if (collapsed.length === 0)
        return undefined;
    return collapsed.length > cap ? collapsed.slice(0, cap) : collapsed;
}
/** Join Exa highlight strings into one bounded snippet. */
function snippetFromHighlights(value) {
    if (!Array.isArray(value))
        return undefined;
    const parts = value
        .map((item) => collapsedText(item, 1000))
        .filter((item) => item !== undefined);
    if (parts.length === 0)
        return undefined;
    const joined = parts.join(' ');
    return joined.length > 1000 ? joined.slice(0, 1000) : joined;
}
/** Convert an Exa publication date to ISO 8601 when it parses. */
function publishedAtFrom(value) {
    if (typeof value !== 'string')
        return undefined;
    const time = Date.parse(value);
    return Number.isFinite(time) ? new Date(time).toISOString() : undefined;
}
/** Validate and normalize one result URL, or return undefined when unusable. */
function sourceUrlFrom(value) {
    if (typeof value !== 'string')
        return undefined;
    try {
        const url = new URL(value.trim());
        if (url.protocol !== 'http:' && url.protocol !== 'https:')
            return undefined;
        if (url.username.length > 0 || url.password.length > 0)
            return undefined;
        return url.toString();
    }
    catch {
        return undefined;
    }
}
/** Project one Exa result record into a citeable source. */
function sourceFromResult(value, config) {
    if (value === null || typeof value !== 'object')
        return undefined;
    const record = value;
    const url = sourceUrlFrom(record.url);
    if (url === undefined)
        return undefined;
    const title = collapsedText(record.title, 500);
    const snippet = snippetFromHighlights(record.highlights);
    const summary = collapsedText(record.text, config.includeTextMaxChars);
    const publishedAt = publishedAtFrom(record.publishedDate);
    return {
        url,
        ...(title !== undefined ? { title } : {}),
        ...(snippet !== undefined ? { snippet } : {}),
        ...(summary !== undefined ? { summary } : {}),
        ...(publishedAt !== undefined ? { publishedAt } : {}),
    };
}
/** Map one Exa search response body into the normalized search outcome. */
export function mapExaSearchResponse(payload, config) {
    if (payload === null || typeof payload !== 'object')
        throw new Error('Exa search returned an invalid response');
    const results = payload.results;
    if (!Array.isArray(results))
        throw new Error('Exa search returned an invalid response');
    const seen = new Set();
    const sources = [];
    for (const item of results) {
        const source = sourceFromResult(item, config);
        if (source === undefined || seen.has(source.url))
            continue;
        seen.add(source.url);
        sources.push(source);
    }
    return { sources, truncated: false };
}
/** Read a response body under the byte cap, streaming when possible. */
async function readCappedBody(response, cap) {
    const reader = response.body?.getReader?.();
    if (reader === undefined) {
        const buffered = new Uint8Array(await response.arrayBuffer());
        if (buffered.byteLength > cap)
            throw new Error(`response body exceeds ${cap} bytes`);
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
/** Build the cancellation error handed back when the caller aborts. */
function abortError() {
    const error = new Error('Exa search aborted');
    error.name = 'AbortError';
    return error;
}
/** A search provider backed by the Exa Search API. */
export class ExaSearchProvider {
    /** Registry id. */
    id = EXA_SEARCH_PROVIDER_ID;
    /** Display name shown in the provider picker. */
    title = 'Exa (System One)';
    /** What this provider does and what it costs, shown under its name in the picker. */
    description = {
        en: 'Searches the public web through the Exa index. Can incur Exa charges and needs the configured API key.',
        pt: 'Busca na web pública pelo índice da Exa. Pode gerar cobranças da Exa e precisa da chave de API configurada.',
        es: 'Busca en la web pública mediante el índice de Exa. Puede generar cargos de Exa y necesita la clave de API configurada.',
        zh: '通过 Exa 索引搜索公共网络。可能会产生 Exa 费用，并需要已配置的 API 密钥。',
    };
    /** Live configuration reader, resolved fresh on every operation. */
    configOf;
    /** Credential resolver consulted on every search and readiness check. */
    resolveKeyFor;
    /** Fetch function, injectable for offline tests. */
    fetchFn;
    /** Create one provider from a live config reader and a credential resolver. */
    constructor(options) {
        this.configOf = options.config;
        this.resolveKeyFor = options.resolveKey;
        this.fetchFn = options.fetchFn ?? defaultFetch;
    }
    /** Usable only while the Exa web search switch is on. */
    available() {
        try {
            return resolveWebSearchExaConfig(this.configOf()).enabled;
        }
        catch {
            return false;
        }
    }
    /** Ready only while enabled and a key resolves, with no network call. */
    async ready() {
        const config = resolveWebSearchExaConfig(this.configOf());
        if (!config.enabled)
            return false;
        try {
            const key = await this.resolveKeyFor(config.apiKeyEnv);
            return typeof key === 'string' && key.length > 0;
        }
        catch {
            return false;
        }
    }
    /**
     * Run one Exa search and map its results to citeable sources.
     *
     * @param request - the query and the optional result bound.
     * @param signal - optional caller cancellation.
     * @returns normalized sources in Exa order, deduplicated by URL.
     */
    async search(request, signal) {
        const config = resolveWebSearchExaConfig(this.configOf());
        const query = typeof request?.query === 'string' ? request.query.trim() : '';
        if (query.length === 0)
            throw new Error('Exa search query must not be blank');
        if (signal?.aborted)
            throw abortError();
        if (!config.enabled)
            throw new Error('Exa web search provider is disabled');
        const key = await this.resolveKeyFor(config.apiKeyEnv);
        if (signal?.aborted)
            throw abortError();
        if (typeof key !== 'string' || key.length === 0) {
            throw new Error(`Exa API key is not configured (${config.apiKeyEnv})`);
        }
        const numResults = clampInt(request.maxResults, 1, 20, 10);
        const contents = { highlights: true };
        if (config.includeText)
            contents.text = { maxCharacters: config.includeTextMaxChars };
        const body = JSON.stringify({ query, type: config.searchType, numResults, contents });
        const controller = new AbortController();
        let timedOut = false;
        /** Abort the combined controller when the caller signal fires. */
        const forwardAbort = () => controller.abort();
        if (signal !== undefined)
            signal.addEventListener('abort', forwardAbort, { once: true });
        const timer = setTimeout(() => {
            timedOut = true;
            controller.abort();
        }, config.timeoutMs);
        try {
            let response;
            try {
                response = await this.fetchFn(searchEndpoint(config.baseURL), {
                    method: 'POST',
                    redirect: 'error',
                    headers: { 'content-type': 'application/json', 'x-api-key': key },
                    body,
                    signal: controller.signal,
                });
            }
            catch (error) {
                if (signal?.aborted)
                    throw abortError();
                if (timedOut)
                    throw new Error('Exa search timed out');
                const detail = error instanceof Error ? error.message : 'unknown error';
                throw new Error(`Exa search request failed: ${detail}`);
            }
            if (response.status < 200 || response.status >= 300) {
                try {
                    await response.body?.cancel();
                }
                catch { /* The refusal below is the outcome either way. */ }
                throw new Error(`Exa search failed with HTTP ${response.status}`);
            }
            const bytes = await readCappedBody(response, config.maxResponseBytes);
            let payload;
            try {
                payload = JSON.parse(new TextDecoder('utf-8').decode(bytes));
            }
            catch {
                throw new Error('Exa search returned invalid JSON');
            }
            return mapExaSearchResponse(payload, config);
        }
        finally {
            clearTimeout(timer);
            if (signal !== undefined)
                signal.removeEventListener('abort', forwardAbort);
        }
    }
}
