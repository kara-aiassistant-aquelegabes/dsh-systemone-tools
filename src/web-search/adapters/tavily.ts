/**
 * Tavily search adapter.
 *
 * It builds the strict POST /search request and maps the response into the
 * web seam vocabulary: ranked HTTP(S) sources with snippets and summaries, an
 * optional synthesized answer and no content truncation flag.
 *
 * @module @kara/dsh-systemone-tools/web-search/adapters/tavily
 */
import type {
  WebSearchAdapter,
  WebSearchAdapterRequest,
  WebSearchBuildRequestOptions,
  WebSearchResultLike,
  WebSearchSourceLike,
} from '../types.js';
import { searchEndpoint } from '../url.js';
import { clipSearchText, isRecord, pushSource } from '../values.js';

/** Validated Tavily adapter options. */
type TavilyOptions = {
  searchDepth: 'basic' | 'advanced';
  includeAnswer: boolean;
  timeoutMs: number;
  maxResponseBytes: number;
};

/** Accepted Tavily option field names. */
const TAVILY_OPTION_KEYS = ['searchDepth', 'includeAnswer', 'timeoutMs', 'maxResponseBytes'] as const;

/** Fast membership set over the accepted option field names. */
const TAVILY_OPTION_KEY_SET: ReadonlySet<string> = new Set(TAVILY_OPTION_KEYS);

/**
 * Validate and fill the Tavily adapter options.
 *
 * @param input - candidate options object.
 * @returns normalized options with defaults applied.
 */
function normalizeTavilyOptions(input: unknown): TavilyOptions {
  const value = input === undefined ? {} : input;
  if (!isRecord(value)) {
    throw new Error('Tavily options must be an object');
  }
  for (const key of Object.keys(value)) {
    if (!TAVILY_OPTION_KEY_SET.has(key)) {
      throw new Error(`Tavily options contain an unknown option "${key}"`);
    }
  }
  const searchDepth = value.searchDepth === undefined ? 'basic' : value.searchDepth;
  if (searchDepth !== 'basic' && searchDepth !== 'advanced') {
    throw new Error('Tavily option "searchDepth" must be "basic" or "advanced"');
  }
  const includeAnswer = value.includeAnswer === undefined ? false : value.includeAnswer;
  if (typeof includeAnswer !== 'boolean') {
    throw new Error('Tavily option "includeAnswer" must be a boolean');
  }
  const timeoutMs = value.timeoutMs === undefined ? 15_000 : value.timeoutMs;
  if (typeof timeoutMs !== 'number' || !Number.isFinite(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 120_000) {
    throw new Error('Tavily option "timeoutMs" must be a number between 1000 and 120000');
  }
  const maxResponseBytes = value.maxResponseBytes === undefined ? 2_000_000 : value.maxResponseBytes;
  if (
    typeof maxResponseBytes !== 'number'
    || !Number.isFinite(maxResponseBytes)
    || maxResponseBytes < 1_000
    || maxResponseBytes > 20_000_000
  ) {
    throw new Error('Tavily option "maxResponseBytes" must be a number between 1000 and 20000000');
  }
  return { searchDepth, includeAnswer, timeoutMs, maxResponseBytes };
}

/**
 * Build the Tavily POST /search request.
 *
 * @param options - query, result limit, key, normalized entry and options.
 * @returns the request URL, headers and JSON body.
 */
function buildTavilyRequest(options: WebSearchBuildRequestOptions): WebSearchAdapterRequest {
  const normalized = normalizeTavilyOptions(options.options);
  return {
    url: searchEndpoint(options.entry.baseURL).toString(),
    headers: {
      Authorization: `Bearer ${options.key}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: {
      query: options.query,
      search_depth: normalized.searchDepth,
      max_results: options.maxResults,
      include_answer: normalized.includeAnswer,
    },
  };
}

/**
 * Map one Tavily response payload into the web seam result vocabulary.
 *
 * @param payload - parsed JSON response body.
 * @param options - normalized adapter options.
 * @returns the normalized search result.
 */
function mapTavilyResponse(payload: unknown, options: Record<string, unknown>): WebSearchResultLike {
  if (!isRecord(payload) || !Array.isArray(payload.results)) {
    throw new Error('Tavily search returned an invalid response');
  }
  const sources: WebSearchSourceLike[] = [];
  const seen = new Set<string>();
  for (const item of payload.results) {
    if (!isRecord(item)) continue;
    pushSource(sources, seen, {
      url: item.url,
      title: item.title,
      snippet: item.content,
      summary: item.content,
      publishedAt: item.published_date,
    });
  }
  const answer = options.includeAnswer === true ? clipSearchText(payload.answer) : undefined;
  if (answer === undefined) {
    return { sources, truncated: false };
  }
  return { content: answer, sources, truncated: false };
}

/** Tavily adapter implementing the web search provider contract. */
export const tavilyAdapter: WebSearchAdapter = {
  kind: 'tavily',
  defaultTitle: 'Tavily (System One)',
  description: {
    en: 'Searches the web with the Tavily API, returning ranked sources with content snippets and an optional synthesized answer.',
    pt: 'Pesquisa na web com a API Tavily, retornando fontes ranqueadas com trechos de conteúdo e uma resposta sintetizada opcional.',
    es: 'Busca en la web con la API de Tavily, devolviendo fuentes clasificadas con fragmentos de contenido y una respuesta sintetizada opcional.',
    zh: '使用 Tavily API 搜索网络，返回带内容摘录的排序来源以及可选的综合答案。',
  },
  defaults: {
    apiKeyEnv: 'TAVILY_API_KEY',
    baseURL: 'https://api.tavily.com',
    options: {
      searchDepth: 'basic',
      includeAnswer: false,
      timeoutMs: 15_000,
      maxResponseBytes: 2_000_000,
    },
  },
  optionKeys: TAVILY_OPTION_KEYS,
  normalizeOptions: (input: unknown): Record<string, unknown> => ({ ...normalizeTavilyOptions(input) }),
  buildRequest: buildTavilyRequest,
  mapResponse: mapTavilyResponse,
};
