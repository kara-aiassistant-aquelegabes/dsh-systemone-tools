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
  fetch(request: { readonly url: string }, signal?: AbortSignal): Promise<unknown>;
}

/** Web access service surface the clean fetch provider registers into. */
export interface WebServiceLike {
  registerFetchProvider(provider: WebFetchProviderLike): (() => void) | void;
  [key: string]: unknown;
}

/** Minimal response shape the provider needs from a fetch call. */
export interface FetchResponseLike {
  readonly status: number;
  readonly headers: { get(name: string): string | null };
  readonly body?: {
    cancel(): Promise<void> | void;
    getReader?: () => {
      read(): Promise<{ done: boolean; value?: Uint8Array }>;
      cancel?: () => Promise<void> | void;
    };
  } | null;
  arrayBuffer(): Promise<ArrayBuffer>;
}

/** Fetch function shape, injectable so tests never touch the network. */
export type FetchFn = (
  input: string,
  init?: {
    method?: string;
    redirect?: string;
    headers?: Record<string, string>;
    signal?: AbortSignal;
  },
) => Promise<FetchResponseLike>;

/** Default fetch backed by the global `fetch`, narrowed to the used shape. */
const defaultFetch: FetchFn = (input, init) => fetch(input, init as RequestInit);

/** Hosts that must never be fetched (loopback, private ranges, link-local). */
const BLOCKED_HOST_PATTERNS: readonly RegExp[] = [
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

/** Normalized fetch outcome handed back to the web seam. */
export interface CleanFetchResult {
  readonly url: string;
  readonly statusCode: number;
  readonly body: { readonly kind: 'html' | 'text'; readonly content: string };
  readonly truncated: boolean;
}

/** Options of one clean fetch provider instance. */
export interface CleanFetchProviderOptions {
  readonly limits: CleanFetchLimits;
  readonly isEnabled?: () => boolean;
  readonly fetchFn?: FetchFn;
}

/** Merge a partial configuration section over the default limits. */
export function resolveCleanFetchLimits(input: CleanFetchLimitsInput | undefined): CleanFetchLimits {
  const limits: CleanFetchLimitsInput = { ...DEFAULT_CLEAN_FETCH_LIMITS };
  if (input !== null && typeof input === 'object') {
    for (const [key, value] of Object.entries(input)) {
      if (value !== undefined && value !== null && value !== '') {
        (limits as Record<string, unknown>)[key] = value;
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
  readonly id = CLEAN_FETCH_PROVIDER_ID;

  /** Display name shown in the provider picker. */
  readonly title = 'Clean HTTP (System One)';

  /** What this provider does, shown under its name in the picker. */
  readonly description: Record<string, string> = {
    en: 'Fetches public pages and removes advertising, newsletter and app-promotion blocks before the page reaches the model.',
    pt: 'Busca páginas públicas e remove blocos de publicidade, newsletter e divulgação de aplicativo antes de a página chegar ao modelo.',
    es: 'Obtiene páginas públicas y elimina bloques de publicidad, boletines y promoción de aplicaciones antes de que la página llegue al modelo.',
    zh: '获取公共页面，并在页面到达模型之前删除广告、订阅和应用推广区块。',
  };

  /** Resolved transport and size limits. */
  private readonly limits: CleanFetchLimits;

  /** Switch reader consulted by `available()`. */
  private readonly isEnabled: (() => boolean) | undefined;

  /** Fetch function, injectable for offline tests. */
  private readonly fetchFn: FetchFn;
  /** Create one provider with resolved limits and an optional switch reader. */
  constructor(options: CleanFetchProviderOptions) {
    this.limits = options.limits;
    this.isEnabled = options.isEnabled;
    this.fetchFn = options.fetchFn ?? defaultFetch;
  }

  /** Usable only while the clean fetch switch is on. */
  available(): boolean {
    return this.isEnabled === undefined ? true : this.isEnabled();
  }

  /**
   * Retrieve one URL, cleaning an HTML body.
   *
   * @param request - the URL to fetch.
   * @param signal - optional caller cancellation.
   * @returns the retrieval outcome; non-2xx responses resolve descriptively.
   */
  async fetch(request: { readonly url: string }, signal?: AbortSignal): Promise<CleanFetchResult> {
    const controller = new AbortController();
    /** Abort the combined controller when the caller signal fires. */
    const forwardAbort = (): void => controller.abort();
    if (signal !== undefined) {
      if (signal.aborted) controller.abort();
      else signal.addEventListener('abort', forwardAbort, { once: true });
    }
    const timer = setTimeout(() => controller.abort(), this.limits.timeoutMs);
    try {
      return await this.followAndRead(request.url, controller.signal);
    } finally {
      clearTimeout(timer);
      if (signal !== undefined) signal.removeEventListener('abort', forwardAbort);
    }
  }

  /**
   * Follow same-origin redirects, then read the final response.
   *
   * @param initialUrl - the URL the caller asked for.
   * @param signal - the combined timeout and caller signal.
   * @returns the final fetched and cleaned page.
   */
  private async followAndRead(initialUrl: string, signal: AbortSignal): Promise<CleanFetchResult> {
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
  private validateUrl(raw: string): URL {
    if (raw.length > MAX_URL_LENGTH) {
      throw new Error(`URL exceeds the maximum length of ${MAX_URL_LENGTH}`);
    }
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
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
  private assertPublicUrl(url: URL): void {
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
    if (host === '') throw new Error('URL has no host');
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
  private async readCappedBody(response: FetchResponseLike): Promise<Uint8Array> {
    const cap = this.limits.maxResponseBytes;
    const reader = response.body?.getReader?.();
    if (reader === undefined) {
      const buffered = new Uint8Array(await response.arrayBuffer());
      if (buffered.byteLength > cap) {
        throw new Error(`response body exceeds ${cap} bytes`);
      }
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
  private async readBody(response: FetchResponseLike, finalUrl: URL): Promise<CleanFetchResult> {
    const contentType = response.headers.get('content-type');
    if (contentType === null || !TEXTUAL_CONTENT_TYPE.test(contentType)) {
      await response.body?.cancel();
      throw new Error(`unsupported content type "${contentType ?? 'unknown'}"`);
    }

    const declaredCharset = /charset="?([^";]+)"?/i.exec(contentType);
    let decoder: InstanceType<typeof TextDecoder>;
    try {
      decoder = new TextDecoder(declaredCharset ? (declaredCharset[1] ?? '').trim() : 'utf-8');
    } catch {
      await response.body?.cancel();
      throw new Error(`unsupported charset in "${contentType}"`);
    }

    const buffer = await this.readCappedBody(response);

    const isHtml = /html/i.test(contentType);
    let text = decoder.decode(buffer);
    if (isHtml) text = cleanHtml(text);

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
export const DEFAULT_CLEAN_FETCH_LIMITS: CleanFetchLimits = {
  maxResponseBytes: 5_000_000,
  maxBodyChars: 100_000,
  timeoutMs: 30_000,
  maxRedirects: 5,
  userAgent: 'deepseek-harness/0.0.1 (+https://github.com/deepseek-ai)',
};
