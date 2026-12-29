/**
 * A search provider backed by the Exa Search API.
 *
 * It registers on the DSH web service beside the clean fetch provider, so
 * the existing `web_search` tool gains an indexed source without a new
 * model-facing tool. The provider is opt-in: it reports unavailable while
 * `webSearchExa.enabled` is off, and it never sends a request without a
 * resolvable key. To use it, enable the switch and point
 * `web.searchProvider` at `systemone-exa`.
 *
 * @module @kara/dsh-systemone-tools/web-search/provider
 */
import type { FetchFn, FetchResponseLike } from '../clean-fetch/provider.js';

/** Stable provider id; this is what `searchProvider` selects. */
export const EXA_SEARCH_PROVIDER_ID = 'systemone-exa';

/** Exa search types this provider may send. */
export type ExaSearchType = 'lite' | 'auto' | 'deep-lite' | 'deep';

/** User-managed Exa web search configuration section. */
export interface WebSearchExaConfig {
  enabled: boolean;
  apiKeyEnv: string;
  baseURL: string;
  searchType: ExaSearchType;
  includeText: boolean;
  includeTextMaxChars: number;
  timeoutMs: number;
  maxResponseBytes: number;
}

/** Partial Exa configuration as it arrives from the plugin configuration row. */
export interface WebSearchExaConfigInput {
  enabled?: boolean;
  apiKeyEnv?: string;
  baseURL?: string;
  searchType?: string;
  includeText?: boolean;
  includeTextMaxChars?: number;
  timeoutMs?: number;
  maxResponseBytes?: number;
}

/** One citeable source in the shape the web service registry accepts. */
export interface WebSearchSourceLike {
  readonly url: string;
  readonly title?: string;
  readonly snippet?: string;
  readonly summary?: string;
  readonly publishedAt?: string;
}

/** Normalized search outcome handed back to the web seam. */
export interface WebSearchResultLike {
  readonly sources: readonly WebSearchSourceLike[];
  readonly truncated: boolean;
}

/** Search request shape the web service passes to one provider. */
export interface WebSearchRequestLike {
  readonly query: string;
  readonly maxResults?: number;
  readonly llmProvider?: string;
}

/** Search provider shape the web service registry accepts. */
export interface WebSearchProviderLike {
  readonly id: string;
  readonly title?: string;
  readonly description?: Record<string, string>;
  available(): boolean;
  ready?(llmProvider?: string): Promise<boolean>;
  search(request: WebSearchRequestLike, signal?: AbortSignal): Promise<WebSearchResultLike>;
}

/** Web access service surface the Exa provider registers into. */
export interface WebSearchServiceLike {
  registerSearchProvider(provider: WebSearchProviderLike): (() => void) | void;
  [key: string]: unknown;
}

/** Credential resolver shape, injectable so tests never read a real store. */
export type ExaKeyResolver = (envName: string) => Promise<string | undefined>;

/** Default fetch backed by the global `fetch`, narrowed to the used shape. */
const defaultFetch: FetchFn = (input, init) => fetch(input, init as RequestInit);

/** Search types accepted in place of an unknown configured value. */
const SEARCH_TYPES: readonly ExaSearchType[] = ['lite', 'auto', 'deep-lite', 'deep'];

/** Resolved defaults, so the plugin config and its tests agree on every value. */
export const DEFAULT_WEB_SEARCH_EXA_CONFIG: WebSearchExaConfig = {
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
function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

/** Normalize a configured API root, falling back when it is not a clean HTTPS root. */
function normalizeBaseURL(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) return DEFAULT_WEB_SEARCH_EXA_CONFIG.baseURL;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username.length > 0 || url.password.length > 0 || url.search.length > 0 || url.hash.length > 0) {
      return DEFAULT_WEB_SEARCH_EXA_CONFIG.baseURL;
    }
    const path = url.pathname.replace(/\/+$/, '');
    return `${url.origin}${path}`;
  } catch {
    return DEFAULT_WEB_SEARCH_EXA_CONFIG.baseURL;
  }
}

/** Build the search endpoint from a normalized API root without doubling `/search`. */
function searchEndpoint(baseURL: string): string {
  return baseURL.endsWith('/search') ? baseURL : `${baseURL}/search`;
}

/** Merge a partial configuration section over the defaults, validating every field. */
export function resolveWebSearchExaConfig(input: WebSearchExaConfigInput | undefined): WebSearchExaConfig {
  const raw: WebSearchExaConfigInput = input !== null && typeof input === 'object' ? input : {};
  const defaults = DEFAULT_WEB_SEARCH_EXA_CONFIG;
  const apiKeyEnv = typeof raw.apiKeyEnv === 'string' && raw.apiKeyEnv.trim().length > 0 ? raw.apiKeyEnv.trim() : defaults.apiKeyEnv;
  const searchType = SEARCH_TYPES.includes(raw.searchType as ExaSearchType)
    ? (raw.searchType as ExaSearchType)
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
function collapsedText(value: unknown, cap: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const collapsed = value.replace(/\s+/g, ' ').trim();
  if (collapsed.length === 0) return undefined;
  return collapsed.length > cap ? collapsed.slice(0, cap) : collapsed;
}

/** Join Exa highlight strings into one bounded snippet. */
function snippetFromHighlights(value: unknown): string | undefined {
  if (!Array.isArray(value)) return undefined;
  const parts = value
    .map((item) => collapsedText(item, 1000))
    .filter((item): item is string => item !== undefined);
  if (parts.length === 0) return undefined;
  const joined = parts.join(' ');
  return joined.length > 1000 ? joined.slice(0, 1000) : joined;
}

/** Convert an Exa publication date to ISO 8601 when it parses. */
function publishedAtFrom(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : undefined;
}

/** Validate and normalize one result URL, or return undefined when unusable. */
function sourceUrlFrom(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined;
    if (url.username.length > 0 || url.password.length > 0) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

/** Project one Exa result record into a citeable source. */
function sourceFromResult(value: unknown, config: WebSearchExaConfig): WebSearchSourceLike | undefined {
  if (value === null || typeof value !== 'object') return undefined;
  const record = value as Record<string, unknown>;
  const url = sourceUrlFrom(record.url);
  if (url === undefined) return undefined;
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
export function mapExaSearchResponse(payload: unknown, config: WebSearchExaConfig): WebSearchResultLike {
  if (payload === null || typeof payload !== 'object') throw new Error('Exa search returned an invalid response');
  const results = (payload as Record<string, unknown>).results;
  if (!Array.isArray(results)) throw new Error('Exa search returned an invalid response');
  const seen = new Set<string>();
  const sources: WebSearchSourceLike[] = [];
  for (const item of results) {
    const source = sourceFromResult(item, config);
    if (source === undefined || seen.has(source.url)) continue;
    seen.add(source.url);
    sources.push(source);
  }
  return { sources, truncated: false };
}

/** Read a response body under the byte cap, streaming when possible. */
async function readCappedBody(response: FetchResponseLike, cap: number): Promise<Uint8Array> {
  const reader = response.body?.getReader?.();
  if (reader === undefined) {
    const buffered = new Uint8Array(await response.arrayBuffer());
    if (buffered.byteLength > cap) throw new Error(`response body exceeds ${cap} bytes`);
    return buffered;
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value !== undefined) {
      total += value.byteLength;
      if (total > cap) {
        try { await reader.cancel?.(); } catch { /* The refusal below is the outcome either way. */ }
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
function abortError(): Error {
  const error = new Error('Exa search aborted');
  error.name = 'AbortError';
  return error;
}

/** Options of one Exa search provider instance. */
export interface ExaSearchProviderOptions {
  readonly config: () => WebSearchExaConfigInput | undefined;
  readonly resolveKey: ExaKeyResolver;
  readonly fetchFn?: FetchFn;
}

/** A search provider backed by the Exa Search API. */
export class ExaSearchProvider implements WebSearchProviderLike {
  /** Registry id. */
  readonly id = EXA_SEARCH_PROVIDER_ID;

  /** Display name shown in the provider picker. */
  readonly title = 'Exa (System One)';

  /** What this provider does and what it costs, shown under its name in the picker. */
  readonly description: Record<string, string> = {
    en: 'Searches the public web through the Exa index. Can incur Exa charges and needs the configured API key.',
    pt: 'Busca na web pública pelo índice da Exa. Pode gerar cobranças da Exa e precisa da chave de API configurada.',
    es: 'Busca en la web pública mediante el índice de Exa. Puede generar cargos de Exa y necesita la clave de API configurada.',
    zh: '通过 Exa 索引搜索公共网络。可能会产生 Exa 费用，并需要已配置的 API 密钥。',
  };

  /** Live configuration reader, resolved fresh on every operation. */
  private readonly configOf: () => WebSearchExaConfigInput | undefined;

  /** Credential resolver consulted on every search and readiness check. */
  private readonly resolveKeyFor: ExaKeyResolver;

  /** Fetch function, injectable for offline tests. */
  private readonly fetchFn: FetchFn;

  /** Create one provider from a live config reader and a credential resolver. */
  constructor(options: ExaSearchProviderOptions) {
    this.configOf = options.config;
    this.resolveKeyFor = options.resolveKey;
    this.fetchFn = options.fetchFn ?? defaultFetch;
  }

  /** Usable only while the Exa web search switch is on. */
  available(): boolean {
    try {
      return resolveWebSearchExaConfig(this.configOf()).enabled;
    } catch {
      return false;
    }
  }

  /** Ready only while enabled and a key resolves, with no network call. */
  async ready(): Promise<boolean> {
    const config = resolveWebSearchExaConfig(this.configOf());
    if (!config.enabled) return false;
    try {
      const key = await this.resolveKeyFor(config.apiKeyEnv);
      return typeof key === 'string' && key.length > 0;
    } catch {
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
  async search(request: WebSearchRequestLike, signal?: AbortSignal): Promise<WebSearchResultLike> {
    const config = resolveWebSearchExaConfig(this.configOf());
    const query = typeof request?.query === 'string' ? request.query.trim() : '';
    if (query.length === 0) throw new Error('Exa search query must not be blank');
    if (signal?.aborted) throw abortError();
    if (!config.enabled) throw new Error('Exa web search provider is disabled');
    const key = await this.resolveKeyFor(config.apiKeyEnv);
    if (signal?.aborted) throw abortError();
    if (typeof key !== 'string' || key.length === 0) {
      throw new Error(`Exa API key is not configured (${config.apiKeyEnv})`);
    }
    const numResults = clampInt(request.maxResults, 1, 20, 10);
    const contents: Record<string, unknown> = { highlights: true };
    if (config.includeText) contents.text = { maxCharacters: config.includeTextMaxChars };
    const body = JSON.stringify({ query, type: config.searchType, numResults, contents });

    const controller = new AbortController();
    let timedOut = false;
    /** Abort the combined controller when the caller signal fires. */
    const forwardAbort = (): void => controller.abort();
    if (signal !== undefined) signal.addEventListener('abort', forwardAbort, { once: true });
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, config.timeoutMs);
    try {
      let response: FetchResponseLike;
      try {
        response = await this.fetchFn(searchEndpoint(config.baseURL), {
          method: 'POST',
          redirect: 'error',
          headers: { 'content-type': 'application/json', 'x-api-key': key },
          body,
          signal: controller.signal,
        });
      } catch (error) {
        if (signal?.aborted) throw abortError();
        if (timedOut) throw new Error('Exa search timed out');
        const detail = error instanceof Error ? error.message : 'unknown error';
        throw new Error(`Exa search request failed: ${detail}`);
      }
      if (response.status < 200 || response.status >= 300) {
        try { await response.body?.cancel(); } catch { /* The refusal below is the outcome either way. */ }
        throw new Error(`Exa search failed with HTTP ${response.status}`);
      }
      const bytes = await readCappedBody(response, config.maxResponseBytes);
      let payload: unknown;
      try {
        payload = JSON.parse(new TextDecoder('utf-8').decode(bytes)) as unknown;
      } catch {
        throw new Error('Exa search returned invalid JSON');
      }
      return mapExaSearchResponse(payload, config);
    } finally {
      clearTimeout(timer);
      if (signal !== undefined) signal.removeEventListener('abort', forwardAbort);
    }
  }
}
