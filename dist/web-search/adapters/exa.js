import { searchEndpoint } from '../url.js';
import { clipSearchText, isRecord, pushSource } from '../values.js';
/** Accepted Exa option field names. */
const EXA_OPTION_KEYS = [
    'searchType',
    'includeText',
    'includeTextMaxChars',
    'timeoutMs',
    'maxResponseBytes',
];
/** Fast membership set over the accepted option field names. */
const EXA_OPTION_KEY_SET = new Set(EXA_OPTION_KEYS);
/** Maximum characters kept from the joined highlights of one Exa result. */
const EXA_SNIPPET_MAX_CHARS = 1000;
/**
 * Validate and fill the Exa adapter options.
 *
 * @param input - candidate options object.
 * @returns normalized options with defaults applied.
 */
function normalizeExaOptions(input) {
    const value = input === undefined ? {} : input;
    if (!isRecord(value)) {
        throw new Error('Exa options must be an object');
    }
    for (const key of Object.keys(value)) {
        if (!EXA_OPTION_KEY_SET.has(key)) {
            throw new Error(`Exa options contain an unknown option "${key}"`);
        }
    }
    const searchType = value.searchType === undefined ? 'lite' : value.searchType;
    if (searchType !== 'lite' && searchType !== 'auto' && searchType !== 'deep-lite' && searchType !== 'deep') {
        throw new Error('Exa option "searchType" must be "lite", "auto", "deep-lite" or "deep"');
    }
    const includeText = value.includeText === undefined ? false : value.includeText;
    if (typeof includeText !== 'boolean') {
        throw new Error('Exa option "includeText" must be a boolean');
    }
    const includeTextMaxChars = value.includeTextMaxChars === undefined ? 4_000 : value.includeTextMaxChars;
    if (typeof includeTextMaxChars !== 'number'
        || !Number.isFinite(includeTextMaxChars)
        || includeTextMaxChars < 500
        || includeTextMaxChars > 20_000) {
        throw new Error('Exa option "includeTextMaxChars" must be a number between 500 and 20000');
    }
    const timeoutMs = value.timeoutMs === undefined ? 15_000 : value.timeoutMs;
    if (typeof timeoutMs !== 'number' || !Number.isFinite(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 120_000) {
        throw new Error('Exa option "timeoutMs" must be a number between 1000 and 120000');
    }
    const maxResponseBytes = value.maxResponseBytes === undefined ? 2_000_000 : value.maxResponseBytes;
    if (typeof maxResponseBytes !== 'number'
        || !Number.isFinite(maxResponseBytes)
        || maxResponseBytes < 1_000
        || maxResponseBytes > 20_000_000) {
        throw new Error('Exa option "maxResponseBytes" must be a number between 1000 and 20000000');
    }
    return { searchType, includeText, includeTextMaxChars, timeoutMs, maxResponseBytes };
}
/**
 * Join non-empty highlight strings of one Exa result into a capped snippet.
 *
 * @param highlights - raw highlights field of one result.
 * @returns the joined and capped snippet, or undefined when no highlight is usable.
 */
function exaHighlightsSnippet(highlights) {
    if (!Array.isArray(highlights))
        return undefined;
    const parts = [];
    for (const entry of highlights) {
        const text = clipSearchText(entry);
        if (text !== undefined)
            parts.push(text);
    }
    if (parts.length === 0)
        return undefined;
    return clipSearchText(parts.join(' '), EXA_SNIPPET_MAX_CHARS);
}
/**
 * Build the Exa POST /search request.
 *
 * @param options - query, result limit, key, normalized entry and options.
 * @returns the request URL, headers and JSON body.
 */
function buildExaRequest(options) {
    const normalized = normalizeExaOptions(options.options);
    const contents = { highlights: true };
    if (normalized.includeText) {
        contents.text = { maxCharacters: normalized.includeTextMaxChars };
    }
    return {
        url: searchEndpoint(options.entry.baseURL).toString(),
        headers: {
            'x-api-key': options.key,
            'Content-Type': 'application/json',
            Accept: 'application/json',
        },
        body: {
            query: options.query,
            type: normalized.searchType,
            numResults: options.maxResults,
            contents,
        },
    };
}
/**
 * Map one Exa response payload into the web seam result vocabulary.
 *
 * @param payload - parsed JSON response body.
 * @param _options - normalized adapter options.
 * @returns the normalized search result.
 */
function mapExaResponse(payload, _options) {
    if (!isRecord(payload) || !Array.isArray(payload.results)) {
        throw new Error('Exa search returned an invalid response');
    }
    const sources = [];
    const seen = new Set();
    for (const item of payload.results) {
        if (!isRecord(item))
            continue;
        pushSource(sources, seen, {
            url: item.url,
            title: item.title,
            snippet: exaHighlightsSnippet(item.highlights),
            summary: clipSearchText(item.text),
            publishedAt: item.publishedDate,
        });
    }
    return { sources, truncated: false };
}
/** Exa adapter implementing the web search provider contract. */
export const exaAdapter = {
    kind: 'exa',
    defaultTitle: 'Exa (System One)',
    description: {
        en: 'Searches the web with the Exa API, returning semantically ranked sources with highlights and optional page text.',
        pt: 'Pesquisa na web com a API Exa, retornando fontes ranqueadas semanticamente com destaques e texto opcional da página.',
        es: 'Busca en la web con la API de Exa, devolviendo fuentes clasificadas semánticamente con fragmentos destacados y texto opcional de la página.',
        zh: '使用 Exa API 搜索网络，返回带高亮摘录及可选页面文本的语义排序来源。',
    },
    defaults: {
        apiKeyEnv: 'EXA_API_KEY',
        baseURL: 'https://api.exa.ai',
        options: {
            searchType: 'lite',
            includeText: false,
            includeTextMaxChars: 4_000,
            timeoutMs: 15_000,
            maxResponseBytes: 2_000_000,
        },
    },
    optionKeys: EXA_OPTION_KEYS,
    normalizeOptions: (input) => ({ ...normalizeExaOptions(input) }),
    buildRequest: buildExaRequest,
    mapResponse: mapExaResponse,
};
