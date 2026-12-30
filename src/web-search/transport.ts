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
import type { SearchFetchFn, SearchFetchResponseLike } from './types.js';

/** Default fetch backed by the global `fetch`, narrowed to the used shape. */
export const defaultSearchFetch: SearchFetchFn = (input, init) => fetch(input, init as RequestInit);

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

/** Error raised for transport outcomes this module reports itself. */
class SearchTransportError extends Error {}

/**
 * Build the abort error reported when the caller signal cancels a search.
 *
 * @param providerName - provider label used in the error text.
 * @returns an error named `AbortError`.
 */
function abortedError(providerName: string): Error {
  const error = new Error(`${providerName} search aborted`);
  error.name = 'AbortError';
  return error;
}

/**
 * Build the timeout error reported when the request deadline expires.
 *
 * @param providerName - provider label used in the error text.
 * @param timeoutMs - configured deadline in milliseconds.
 * @returns the timeout error.
 */
function timeoutError(providerName: string, timeoutMs: number): Error {
  return new Error(`${providerName} search timed out after ${timeoutMs}ms`);
}

/**
 * Build the byte cap error reported for oversized search responses.
 *
 * @param providerName - provider label used in the error text.
 * @param maxResponseBytes - configured byte cap.
 * @returns the byte cap error.
 */
function oversizedError(providerName: string, maxResponseBytes: number): SearchTransportError {
  return new SearchTransportError(`${providerName} search response exceeds ${maxResponseBytes} bytes`);
}

/**
 * Whether an HTTP status is a successful 2xx response.
 *
 * @param status - HTTP response status.
 * @returns true for statuses in 200..299.
 */
function isSuccessStatus(status: number): boolean {
  return status >= 200 && status < 300;
}

/**
 * Cancel a response body without letting cleanup failures mask the outcome.
 *
 * @param response - HTTP response whose body may still be open.
 */
async function cancelBody(response: SearchFetchResponseLike): Promise<void> {
  try {
    await response.body?.cancel();
  } catch {
    /* The refusal already decided is the outcome either way. */
  }
}

/**
 * Read the response bytes, enforcing the byte cap while streaming.
 *
 * A reader-backed body is consumed chunk by chunk and cancelled as soon as the
 * cap is exceeded; bodies without a reader fall back to `arrayBuffer()` and
 * the same cap check right after.
 *
 * @param response - successful HTTP response.
 * @param maxResponseBytes - configured byte cap.
 * @param providerName - provider label used in the error text.
 * @returns the buffered body bytes, at most the configured cap.
 */
async function readCappedBytes(
  response: SearchFetchResponseLike,
  maxResponseBytes: number,
  providerName: string,
): Promise<Uint8Array> {
  const reader = response.body?.getReader?.();
  if (reader === undefined) {
    const buffered = new Uint8Array(await response.arrayBuffer());
    if (buffered.byteLength > maxResponseBytes) {
      throw oversizedError(providerName, maxResponseBytes);
    }
    return buffered;
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value === undefined) continue;
    total += value.byteLength;
    if (total > maxResponseBytes) {
      try {
        await reader.cancel?.();
      } catch {
        /* The byte cap refusal is the outcome either way. */
      }
      throw oversizedError(providerName, maxResponseBytes);
    }
    chunks.push(value);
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
 * POST one JSON body and parse the JSON response under fixed safety limits.
 *
 * @param options - request target, headers, body, limits and cancellation signal.
 * @returns the parsed JSON response payload.
 */
export async function postJson(options: SearchPostJsonOptions): Promise<unknown> {
  const { url, headers, body, timeoutMs, maxResponseBytes, providerName, signal } = options;
  const fetchFn = options.fetchFn ?? defaultSearchFetch;
  /** Report whether the caller signal has been aborted, without narrowing across awaits. */
  const callerAborted = (): boolean => signal?.aborted === true;
  if (callerAborted()) {
    throw abortedError(providerName);
  }
  const controller = new AbortController();
  let timedOut: boolean = false;
  /** Forward caller cancellation into the combined request controller. */
  const forwardAbort = (): void => controller.abort();
  if (signal !== undefined) {
    signal.addEventListener('abort', forwardAbort, { once: true });
  }
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  /** Report whether the deadline timer has fired, without narrowing across awaits. */
  const deadlineExpired = (): boolean => timedOut;
  try {
    let response: SearchFetchResponseLike;
    try {
      response = await fetchFn(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body) ?? '',
        redirect: 'error',
        signal: controller.signal,
      });
    } catch {
      if (deadlineExpired()) throw timeoutError(providerName, timeoutMs);
      if (callerAborted()) throw abortedError(providerName);
      throw new SearchTransportError(`${providerName} search request failed`);
    }
    if (deadlineExpired()) throw timeoutError(providerName, timeoutMs);
    if (callerAborted()) throw abortedError(providerName);
    if (!isSuccessStatus(response.status)) {
      await cancelBody(response);
      throw new SearchTransportError(`${providerName} search failed with HTTP ${response.status}`);
    }
    let bytes: Uint8Array;
    try {
      bytes = await readCappedBytes(response, maxResponseBytes, providerName);
    } catch (error) {
      if (error instanceof SearchTransportError) throw error;
      if (deadlineExpired()) throw timeoutError(providerName, timeoutMs);
      if (callerAborted()) throw abortedError(providerName);
      throw new SearchTransportError(`${providerName} search response could not be read`);
    }
    if (deadlineExpired()) throw timeoutError(providerName, timeoutMs);
    if (callerAborted()) throw abortedError(providerName);
    try {
      const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
      return parsed;
    } catch {
      throw new SearchTransportError(`${providerName} search returned invalid JSON`);
    }
  } finally {
    clearTimeout(timer);
    if (signal !== undefined) signal.removeEventListener('abort', forwardAbort);
  }
}
