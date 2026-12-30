/**
 * Live configured search provider registered with the web service.
 *
 * The provider reads its raw configuration entry on every call, so enabling,
 * disabling or editing the entry takes effect without re-registering. Keys are
 * resolved only when readiness or a search asks for them, never for
 * availability, and no error text ever carries the key, the query or the
 * response body.
 *
 * @module @kara/dsh-systemone-tools/web-search/provider
 */
import { normalizeProviderEntry } from './registry.js';
import { postJson } from './transport.js';
import type {
  KeyResolver,
  NormalizedSearchProviderConfig,
  SearchFetchFn,
  WebSearchAdapter,
  WebSearchProviderLike,
  WebSearchRequestLike,
  WebSearchResultLike,
} from './types.js';
import { isValidSearchBaseUrl } from './url.js';
import { isRecord } from './values.js';

/** Default result limit when the request does not specify one. */
const DEFAULT_MAX_RESULTS = 10;

/** Largest result limit accepted from a request. */
const MAX_RESULTS_CEILING = 20;

/** Options of one configured search provider instance. */
export interface ConfiguredSearchProviderOptions {
  readonly id: string;
  readonly adapter: WebSearchAdapter;
  readonly getRawEntry: () => unknown;
  readonly resolveKey: KeyResolver;
  readonly fetchFn?: SearchFetchFn;
}

/**
 * Format an unknown thrown value as one message line.
 *
 * @param error - thrown value.
 * @returns its message text.
 */
function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'unknown error';
}

/**
 * Clamp a requested result limit into the accepted 1..20 range.
 *
 * @param value - requested maxResults value.
 * @returns an integer between 1 and 20, defaulting to 10.
 */
function clampMaxResults(value: unknown): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return DEFAULT_MAX_RESULTS;
  return Math.min(MAX_RESULTS_CEILING, Math.max(1, Math.trunc(value)));
}

/**
 * Read a numeric transport limit from normalized options with fallbacks.
 *
 * @param value - option value from the normalized entry.
 * @param adapterDefault - adapter default value.
 * @param hardDefault - last-resort constant.
 * @returns the chosen finite number.
 */
function numberLimit(value: unknown, adapterDefault: unknown, hardDefault: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof adapterDefault === 'number' && Number.isFinite(adapterDefault)) return adapterDefault;
  return hardDefault;
}

/** A search provider whose availability and requests follow its live configuration entry. */
export class ConfiguredSearchProvider implements WebSearchProviderLike {
  /** Registry id of this provider. */
  readonly id: string;

  /** Adapter bound to this provider instance. */
  private readonly adapter: WebSearchAdapter;

  /** Live raw entry reader of the configuration section. */
  private readonly getRawEntry: () => unknown;

  /** Credential resolver used by readiness checks and searches. */
  private readonly resolveKey: KeyResolver;

  /** Fetch implementation, injectable for offline tests. */
  private readonly fetchFn: SearchFetchFn | undefined;

  /** Create one provider bound to an id, an adapter and a live entry reader. */
  constructor(options: ConfiguredSearchProviderOptions) {
    this.id = options.id;
    this.adapter = options.adapter;
    this.getRawEntry = options.getRawEntry;
    this.resolveKey = options.resolveKey;
    this.fetchFn = options.fetchFn;
  }

  /** Display title from the live normalized entry, falling back to the adapter title. */
  get title(): string {
    return this.liveEntry()?.title ?? this.adapter.defaultTitle;
  }

  /** Localized description supplied by the adapter. */
  get description(): Record<string, string> {
    return this.adapter.description;
  }

  /** Usable only while the live entry is enabled with a valid base URL; never resolves the key. */
  available(): boolean {
    const entry = this.liveEntry();
    return entry !== undefined && entry.enabled && isValidSearchBaseUrl(entry.baseURL);
  }

  /** Ready when enabled, valid and the resolved key is non-empty; never touches the network. */
  async ready(_llmProvider?: string): Promise<boolean> {
    const entry = this.liveEntry();
    if (entry === undefined || !entry.enabled || !isValidSearchBaseUrl(entry.baseURL)) return false;
    try {
      const key = await this.resolveKey(entry.apiKeyEnv);
      return typeof key === 'string' && key.trim() !== '';
    } catch {
      return false;
    }
  }

  /**
   * Run one search through the adapter and the shared JSON POST transport.
   *
   * @param request - query and optional result limit.
   * @param signal - optional caller cancellation.
   * @returns the normalized search result with `truncated: false`.
   */
  async search(request: WebSearchRequestLike, signal?: AbortSignal): Promise<WebSearchResultLike> {
    const raw = this.readRawEntry();
    if (!isRecord(raw)) {
      throw new Error(`search provider "${this.id}" is not configured`);
    }
    let entry: NormalizedSearchProviderConfig;
    try {
      entry = normalizeProviderEntry(this.id, raw);
    } catch (error) {
      throw new Error(`search provider "${this.id}" is not configured correctly: ${errorMessage(error)}`);
    }
    if (entry.adapter !== this.adapter.kind) {
      throw new Error(`search provider "${this.id}" adapter changed and needs a registry sync`);
    }
    if (!entry.enabled) {
      throw new Error(`search provider "${this.id}" is disabled`);
    }
    if (!isValidSearchBaseUrl(entry.baseURL)) {
      throw new Error(
        `search provider "${this.id}" baseURL must be an HTTPS URL without credentials, query or fragment`,
      );
    }
    const rawQuery: unknown = (request as { query?: unknown } | undefined)?.query;
    const query = typeof rawQuery === 'string' ? rawQuery.trim() : '';
    if (query === '') {
      throw new Error(`search provider "${this.id}" requires a non-empty query`);
    }
    let key: string | undefined;
    try {
      key = await this.resolveKey(entry.apiKeyEnv);
    } catch {
      throw new Error(`search provider "${this.id}" could not resolve an API key from ${entry.apiKeyEnv}`);
    }
    if (typeof key !== 'string' || key.trim() === '') {
      throw new Error(`search provider "${this.id}" requires an API key in ${entry.apiKeyEnv}`);
    }
    const rawMaxResults: unknown = (request as { maxResults?: unknown } | undefined)?.maxResults;
    const maxResults = clampMaxResults(rawMaxResults);
    const options = entry.options;
    const timeoutMs = numberLimit(options.timeoutMs, this.adapter.defaults.options.timeoutMs, 15_000);
    const maxResponseBytes = numberLimit(
      options.maxResponseBytes,
      this.adapter.defaults.options.maxResponseBytes,
      2_000_000,
    );
    const adapterRequest = this.adapter.buildRequest({
      query,
      maxResults,
      key: key.trim(),
      entry,
      options,
    });
    const payload = await postJson({
      url: adapterRequest.url,
      headers: adapterRequest.headers,
      body: adapterRequest.body,
      timeoutMs,
      maxResponseBytes,
      providerName: this.adapter.defaultTitle,
      fetchFn: this.fetchFn,
      signal,
    });
    const result = this.adapter.mapResponse(payload, options);
    return { ...result, truncated: false };
  }

  /**
   * Normalize the live entry when it is valid for the bound adapter.
   *
   * @returns the normalized entry, or undefined when unavailable or invalid.
   */
  private liveEntry(): NormalizedSearchProviderConfig | undefined {
    const raw = this.readRawEntry();
    if (!isRecord(raw)) return undefined;
    try {
      const entry = normalizeProviderEntry(this.id, raw);
      return entry.adapter === this.adapter.kind ? entry : undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * Read the raw entry without letting a configuration reader failure escape.
   *
   * @returns the raw entry, or undefined when the reader fails.
   */
  private readRawEntry(): unknown {
    try {
      return this.getRawEntry();
    } catch {
      return undefined;
    }
  }
}
