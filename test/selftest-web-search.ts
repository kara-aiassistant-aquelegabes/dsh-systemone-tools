/**
 * Web search checks: URL validation, adapters and configured providers, all offline.
 *
 * Every provider is driven with an injected fake fetch and key resolver, so no
 * network and no real credential are ever touched. Transport and registry
 * checks live in the companion extra module.
 */
import { getWebSearchAdapter, listWebSearchAdapters } from '../dist/web-search/adapters/index.js';
import { exaAdapter } from '../dist/web-search/adapters/exa.js';
import { tavilyAdapter } from '../dist/web-search/adapters/tavily.js';
import { WEB_SEARCH_BUILTIN_IDS, WEB_SEARCH_PROVIDER_DEFAULTS } from '../dist/web-search/defaults.js';
import { ConfiguredSearchProvider } from '../dist/web-search/provider.js';
import type { KeyResolver, SearchFetchFn, SearchFetchResponseLike } from '../dist/web-search/types.js';
import {
  MAX_SEARCH_BASE_URL_LENGTH,
  isValidSearchBaseUrl,
  parseSearchBaseUrl,
  searchEndpoint,
} from '../dist/web-search/url.js';
import { normalizePublishedAt, pushSource } from '../dist/web-search/values.js';
import type { SelftestEnv } from './selftest-conclusion.ts';
import { runWebSearchExtraChecks } from './selftest-web-search-extra.ts';

/** One captured fetch call. */
interface FetchCall {
  readonly url: string;
  readonly init: { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal; redirect?: string } | undefined;
}

/** Build one fake search response from a JSON value, string or bytes. */
function fakeResponse(status: number, body: unknown, headers: Record<string, string> = {}): SearchFetchResponseLike {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  const bytes = new TextEncoder().encode(text);
  return {
    status,
    headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
    body: { cancel: async () => {} },
    async arrayBuffer(): Promise<ArrayBuffer> {
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    },
  };
}

/** Wrap a responder in a fetch function that records every call. */
function scriptedFetch(responder: (call: FetchCall, index: number) => SearchFetchResponseLike): {
  fetchFn: SearchFetchFn;
  calls: FetchCall[];
} {
  const calls: FetchCall[] = [];
  /** Record one call and answer it through the responder. */
  const fetchFn: SearchFetchFn = async (input, init) => {
    const call: FetchCall = { url: String(input), init };
    calls.push(call);
    return responder(call, calls.length);
  };
  return { fetchFn, calls };
}

/** Build a key resolver that records every requested environment variable name. */
function keysOf(read: () => string | undefined): { resolveKey: KeyResolver; names: string[] } {
  const names: string[] = [];
  /** Record the env name and return the current key. */
  const resolveKey: KeyResolver = async (name) => {
    names.push(name);
    return read();
  };
  return { resolveKey, names };
}

/** Build one configured provider over a mutable live entry. */
function providerOf(
  kind: 'tavily' | 'exa',
  entry: Record<string, unknown>,
  fetchFn: SearchFetchFn,
  readKey: () => string | undefined,
): { provider: ConfiguredSearchProvider; keys: { resolveKey: KeyResolver; names: string[] } } {
  const adapter = getWebSearchAdapter(kind);
  if (adapter === undefined) throw new Error(`missing adapter ${kind}`);
  const keys = keysOf(readKey);
  const provider = new ConfiguredSearchProvider({
    id: `test-${kind}`,
    adapter,
    getRawEntry: () => entry,
    resolveKey: keys.resolveKey,
    fetchFn,
  });
  return { provider, keys };
}

/** Read the parsed JSON object of one captured request body. */
function jsonBodyOf(call: FetchCall | undefined): Record<string, unknown> {
  const parsed: unknown = JSON.parse(call?.init?.body ?? '{}');
  return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
    ? (parsed as Record<string, unknown>)
    : {};
}

/** Whether one captured request body equals the expected JSON value. */
function bodyEquals(call: FetchCall | undefined, expected: unknown): boolean {
  return JSON.stringify(jsonBodyOf(call)) === JSON.stringify(expected);
}

/** Return the error message of a synchronous or asynchronous failure, or an empty string. */
async function failureOf(action: () => unknown): Promise<string> {
  try {
    await action();
    return '';
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

/** Build one enabled provider entry for a kind. */
function enabledEntry(kind: 'tavily' | 'exa', overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    adapter: kind,
    enabled: true,
    apiKeyEnv: kind === 'tavily' ? 'TAVILY_API_KEY' : 'EXA_API_KEY',
    baseURL: kind === 'tavily' ? 'https://api.tavily.com' : 'https://api.exa.ai',
    options: {},
    ...overrides,
  };
}

/** The secret markers every failure message must stay free of. */
const SECRET_KEY = 'sk-test-SECRET-KEY-987';
const LEAK_QUERY = 'query-leak-marker-42';
const BODY_MARKER = 'BODY-LEAK-MARKER-777';

/**
 * Run the web search checks.
 *
 * @param env - shared selftest environment; only the failures list is used.
 */
export async function runWebSearchChecks(env: Pick<SelftestEnv, 'failures'>): Promise<void> {
  const { failures } = env;
  /** Record one failed assertion. */
  const check = (name: string, condition: boolean, detail = ''): void => {
    if (!condition) failures.push({ name, problems: [detail || 'assertion failed'] });
  };

  // Base URL validation and endpoint resolution.
  check('search url accepts https', isValidSearchBaseUrl(' https://api.tavily.com/v1/ ') && parseSearchBaseUrl('https://api.tavily.com')?.host === 'api.tavily.com');
  for (const [label, bad] of [
    ['http', 'http://api.tavily.com'],
    ['credentials', 'https://user:secret@api.tavily.com'],
    ['query', 'https://api.tavily.com/?a=1'],
    ['fragment', 'https://api.tavily.com/#x'],
    ['empty', '   '],
    ['non-string', 42],
    ['oversized', `https://api.tavily.com/${'a'.repeat(MAX_SEARCH_BASE_URL_LENGTH)}`],
    ['not a url', 'not-a-url'],
  ] as const) {
    check(`search url rejects ${label}`, !isValidSearchBaseUrl(bad) && parseSearchBaseUrl(bad) === undefined);
  }
  check('search endpoint trims root slash', searchEndpoint('https://api.tavily.com/').toString() === 'https://api.tavily.com/search');
  check('search endpoint keeps path prefix', searchEndpoint('https://api.exa.ai/v1///').toString() === 'https://api.exa.ai/v1/search');
  const badEndpoint = await failureOf(() => searchEndpoint('http://api.tavily.com'));
  check('search endpoint refuses invalid base', badEndpoint === 'search baseURL must be an HTTPS URL without credentials, query or fragment', badEndpoint);

  // Value normalization: dates, HTTP(S) URLs, dedupe and trims.
  check('publishedAt normalizes ISO', normalizePublishedAt(' 2024-01-02T03:04:05Z ') === '2024-01-02T03:04:05.000Z');
  check('publishedAt normalizes date only', normalizePublishedAt('2024-01-02') === '2024-01-02T00:00:00.000Z');
  check('publishedAt drops invalid dates', normalizePublishedAt('not-a-date') === undefined && normalizePublishedAt('') === undefined && normalizePublishedAt(12) === undefined);
  const sources: { url: string; title?: string; snippet?: string; summary?: string; publishedAt?: string }[] = [];
  const seen = new Set<string>();
  pushSource(sources, seen, { url: ' https://a.test/1 ', title: '  A  ', snippet: '  ', summary: 'S', publishedAt: '2024-01-02' });
  pushSource(sources, seen, { url: 'https://a.test/1', title: 'Duplicate' });
  pushSource(sources, seen, { url: 'ftp://bad.test/2', title: 'Bad' });
  pushSource(sources, seen, { url: 'https://b.test/2', snippet: 'B' });
  check('pushSource keeps order and drops invalid or duplicate urls', sources.length === 2 && sources[0]?.url === 'https://a.test/1' && sources[1]?.url === 'https://b.test/2');
  check('pushSource trims text and omits empty fields', sources[0]?.title === 'A' && sources[0]?.snippet === undefined && sources[0]?.summary === 'S' && sources[0]?.publishedAt === '2024-01-02T00:00:00.000Z');
  check('pushSource keeps optional second source fields', sources[1]?.snippet === 'B' && sources[1]?.title === undefined);

  // Adapter registry and built-in defaults.
  check('adapter list exposes tavily and exa', listWebSearchAdapters().map((adapter) => adapter.kind).join(',') === 'tavily,exa');
  check('adapter lookup resolves both kinds', getWebSearchAdapter('tavily') === tavilyAdapter && getWebSearchAdapter('exa') === exaAdapter && getWebSearchAdapter('missing') === undefined);
  check('builtin ids are stable', WEB_SEARCH_BUILTIN_IDS.join(',') === 'systemone-tavily,systemone-exa');
  for (const adapter of [tavilyAdapter, exaAdapter]) {
    const defaults = WEB_SEARCH_PROVIDER_DEFAULTS[`systemone-${adapter.kind}`];
    check(`${adapter.kind} description has four locales`, ['en', 'pt', 'es', 'zh'].every((locale) => (adapter.description[locale] ?? '') !== ''));
    check(`${adapter.kind} default entry copies adapter defaults`, defaults?.title === adapter.defaultTitle && defaults?.apiKeyEnv === adapter.defaults.apiKeyEnv && defaults?.baseURL === adapter.defaults.baseURL && defaults?.enabled === false && JSON.stringify(defaults?.options) === JSON.stringify(adapter.defaults.options));
  }

  // Adapter option validation: defaults, overrides, unknown keys and wrong types.
  check('tavily options default', JSON.stringify(tavilyAdapter.normalizeOptions(undefined)) === JSON.stringify(tavilyAdapter.defaults.options));
  check('tavily options accept overrides', JSON.stringify(tavilyAdapter.normalizeOptions({ searchDepth: 'advanced', includeAnswer: true, timeoutMs: 1000, maxResponseBytes: 1000 })) === JSON.stringify({ searchDepth: 'advanced', includeAnswer: true, timeoutMs: 1000, maxResponseBytes: 1000 }));
  check('exa options default', JSON.stringify(exaAdapter.normalizeOptions(undefined)) === JSON.stringify(exaAdapter.defaults.options));
  check('exa options accept overrides', JSON.stringify(exaAdapter.normalizeOptions({ searchType: 'deep', includeText: true, includeTextMaxChars: 500, timeoutMs: 120000, maxResponseBytes: 20000000 })) === JSON.stringify({ searchType: 'deep', includeText: true, includeTextMaxChars: 500, timeoutMs: 120000, maxResponseBytes: 20000000 }));
  for (const [adapter, field, input] of [
    [tavilyAdapter, 'searchDepth', { searchDepth: 'bogus-depth-value' }],
    [tavilyAdapter, 'includeAnswer', { includeAnswer: 'yes' }],
    [tavilyAdapter, 'timeoutMs', { timeoutMs: 999 }],
    [tavilyAdapter, 'maxResponseBytes', { maxResponseBytes: 999 }],
    [tavilyAdapter, 'mysteryOption', { mysteryOption: 'bogus-option-value' }],
    [exaAdapter, 'searchType', { searchType: 'bogus-type-value' }],
    [exaAdapter, 'includeText', { includeText: 1 }],
    [exaAdapter, 'includeTextMaxChars', { includeTextMaxChars: 499 }],
    [exaAdapter, 'timeoutMs', { timeoutMs: 120001 }],
    [exaAdapter, 'maxResponseBytes', { maxResponseBytes: 20000001 }],
    [exaAdapter, 'mysteryOption', { mysteryOption: 'bogus-option-value' }],
  ] as const) {
    const message = await failureOf(() => adapter.normalizeOptions(input));
    const leaked = Object.values(input).some((value) => typeof value === 'string' && value.startsWith('bogus') && message.includes(value));
    check(`${adapter.kind} option ${field} rejects with field-only message`, message.includes(field) && !leaked, message);
  }

  // Tavily request and response mapping.
  const tavilyPayload = {
    answer: '  synthesized answer  ',
    results: [
      { url: 'https://one.test/a', title: ' One ', content: ' snippet one ', published_date: '2024-05-06T07:08:09Z' },
      { url: 'https://one.test/a', title: 'Duplicate', content: 'dup' },
      { url: 'ftp://bad.test/x', title: 'Bad', content: 'bad' },
      { url: 'https://two.test/b', title: '   ', content: '', published_date: 'not-a-date' },
    ],
  };
  const tavilyEntry = enabledEntry('tavily', { options: { searchDepth: 'advanced', includeAnswer: true } });
  const tavilyFetch = scriptedFetch(() => fakeResponse(200, tavilyPayload));
  const { provider: tavilyProvider, keys: tavilyKeys } = providerOf('tavily', tavilyEntry, tavilyFetch.fetchFn, () => SECRET_KEY);
  const tavilyResult = await tavilyProvider.search({ query: '  g1 news  ' });
  const tavilyCall = tavilyFetch.calls[0];
  check('tavily provider reports default title and description', tavilyProvider.title === 'Tavily (System One)' && (tavilyProvider.description?.en ?? '').includes('Tavily'));
  check('tavily request targets search endpoint', tavilyCall?.url === 'https://api.tavily.com/search' && tavilyCall?.init?.method === 'POST' && tavilyCall?.init?.redirect === 'error');
  check('tavily request sends bearer headers', JSON.stringify(tavilyCall?.init?.headers) === JSON.stringify({ Authorization: `Bearer ${SECRET_KEY}`, 'Content-Type': 'application/json', Accept: 'application/json' }));
  check('tavily request trims query and maps body', bodyEquals(tavilyCall, { query: 'g1 news', search_depth: 'advanced', max_results: 10, include_answer: true }), JSON.stringify(jsonBodyOf(tavilyCall)));
  check('tavily resolves key env name', tavilyKeys.names.join(',') === 'TAVILY_API_KEY');
  check('tavily mapping preserves order and drops invalid or duplicate urls', tavilyResult.sources.length === 2 && tavilyResult.sources[0]?.url === 'https://one.test/a' && tavilyResult.sources[1]?.url === 'https://two.test/b');
  check('tavily mapping normalizes title, snippet, summary and date', tavilyResult.sources[0]?.title === 'One' && tavilyResult.sources[0]?.snippet === 'snippet one' && tavilyResult.sources[0]?.summary === 'snippet one' && tavilyResult.sources[0]?.publishedAt === '2024-05-06T07:08:09.000Z');
  check('tavily mapping omits empty fields', tavilyResult.sources[1]?.title === undefined && tavilyResult.sources[1]?.snippet === undefined && tavilyResult.sources[1]?.summary === undefined && tavilyResult.sources[1]?.publishedAt === undefined);
  check('tavily includes trimmed answer as content', tavilyResult.content === 'synthesized answer' && tavilyResult.truncated === false);

  // includeAnswer off and maxResults clamping.
  const noAnswerEntry = enabledEntry('tavily', { options: { includeAnswer: false } });
  const noAnswerFetch = scriptedFetch(() => fakeResponse(200, tavilyPayload));
  const noAnswer = await providerOf('tavily', noAnswerEntry, noAnswerFetch.fetchFn, () => SECRET_KEY).provider.search({ query: 'q' });
  check('tavily omits content when includeAnswer is off', noAnswer.content === undefined && !('content' in noAnswer) && bodyEquals(noAnswerFetch.calls[0], { query: 'q', search_depth: 'basic', max_results: 10, include_answer: false }));
  for (const [requested, expected] of [[undefined, 10], [0, 1], [-3, 1], [7, 7], [100, 20]] as const) {
    const clampFetch = scriptedFetch(() => fakeResponse(200, { results: [] }));
    const clampProvider = providerOf('tavily', enabledEntry('tavily'), clampFetch.fetchFn, () => SECRET_KEY).provider;
    const request = requested === undefined ? { query: 'q' } : { query: 'q', maxResults: requested };
    await clampProvider.search(request);
    check(`tavily clamps maxResults ${String(requested)} to ${expected}`, jsonBodyOf(clampFetch.calls[0]).max_results === expected);
  }
  const invalidTavily = await failureOf(() => providerOf('tavily', enabledEntry('tavily'), scriptedFetch(() => fakeResponse(200, { results: 'nope' })).fetchFn, () => SECRET_KEY).provider.search({ query: 'q' }));
  check('tavily rejects an invalid response shape', invalidTavily === 'Tavily search returned an invalid response', invalidTavily);
  const nullTavily = await failureOf(() => providerOf('tavily', enabledEntry('tavily'), scriptedFetch(() => fakeResponse(200, 'null')).fetchFn, () => SECRET_KEY).provider.search({ query: 'q' }));
  check('tavily rejects a null payload', nullTavily === 'Tavily search returned an invalid response', nullTavily);

  // Exa request and response mapping.
  const exaPayload = {
    results: [
      { url: 'https://exa-one.test/a', title: 'Exa One', highlights: ['  first highlight ', '', ' second highlight '], text: '  page text  ', publishedDate: '2024-02-03T00:00:00Z' },
      { url: 'https://exa-one.test/a', title: 'Duplicate', highlights: ['dup'] },
      { url: 'mailto:bad@example.test', title: 'Bad' },
      { url: 'https://exa-two.test/b', title: 'Two', highlights: [], text: '   ' },
    ],
  };
  const exaEntry = enabledEntry('exa', { baseURL: 'https://api.exa.ai/', options: { searchType: 'deep', includeText: true, includeTextMaxChars: 1200 } });
  const exaFetch = scriptedFetch(() => fakeResponse(200, exaPayload));
  const { provider: exaProvider } = providerOf('exa', exaEntry, exaFetch.fetchFn, () => SECRET_KEY);
  const exaResult = await exaProvider.search({ query: 'query' });
  const exaCall = exaFetch.calls[0];
  check('exa provider reports default title', exaProvider.title === 'Exa (System One)');
  check('exa request targets search endpoint', exaCall?.url === 'https://api.exa.ai/search' && exaCall?.init?.method === 'POST' && exaCall?.init?.redirect === 'error');
  check('exa request sends api key headers', JSON.stringify(exaCall?.init?.headers) === JSON.stringify({ 'x-api-key': SECRET_KEY, 'Content-Type': 'application/json', Accept: 'application/json' }));
  check('exa request body has exact contents shape', bodyEquals(exaCall, { query: 'query', type: 'deep', numResults: 10, contents: { highlights: true, text: { maxCharacters: 1200 } } }), JSON.stringify(jsonBodyOf(exaCall)));
  check('exa mapping preserves order and drops invalid or duplicate urls', exaResult.sources.length === 2 && exaResult.sources[0]?.url === 'https://exa-one.test/a' && exaResult.sources[1]?.url === 'https://exa-two.test/b');
  check('exa mapping joins highlights, summary and date', exaResult.sources[0]?.snippet === 'first highlight second highlight' && exaResult.sources[0]?.summary === 'page text' && exaResult.sources[0]?.publishedAt === '2024-02-03T00:00:00.000Z');
  check('exa mapping omits empty snippet and summary', exaResult.sources[1]?.snippet === undefined && exaResult.sources[1]?.summary === undefined && exaResult.sources[1]?.title === 'Two');
  check('exa result has no content field', exaResult.content === undefined && !('content' in exaResult) && exaResult.truncated === false);

  // Exa includeText off, snippet cap and invalid response.
  const exaNoTextEntry = enabledEntry('exa', { options: { includeText: false } });
  const exaNoTextFetch = scriptedFetch(() => fakeResponse(200, { results: [] }));
  await providerOf('exa', exaNoTextEntry, exaNoTextFetch.fetchFn, () => SECRET_KEY).provider.search({ query: 'q' });
  check('exa omits text in contents when includeText is off', bodyEquals(exaNoTextFetch.calls[0], { query: 'q', type: 'lite', numResults: 10, contents: { highlights: true } }) && !('text' in (jsonBodyOf(exaNoTextFetch.calls[0]).contents as Record<string, unknown>)));
  const clipFetch = scriptedFetch(() => fakeResponse(200, { results: [{ url: 'https://clip.test/x', highlights: ['a'.repeat(1500)] }] }));
  const clipResult = await providerOf('exa', enabledEntry('exa'), clipFetch.fetchFn, () => SECRET_KEY).provider.search({ query: 'q' });
  check('exa clips joined highlights to 1000 chars', clipResult.sources[0]?.snippet === 'a'.repeat(1000));
  const invalidExa = await failureOf(() => providerOf('exa', enabledEntry('exa'), scriptedFetch(() => fakeResponse(200, { results: {} })).fetchFn, () => SECRET_KEY).provider.search({ query: 'q' }));
  check('exa rejects an invalid response shape', invalidExa === 'Exa search returned an invalid response', invalidExa);

  // Provider availability and readiness matrix.
  const availEntry = enabledEntry('tavily', { enabled: false, title: 'Custom Search' });
  const availFetch = scriptedFetch(() => fakeResponse(200, { results: [] }));
  let currentKey: string | undefined = SECRET_KEY;
  const availKeys = keysOf(() => currentKey);
  const availProvider = new ConfiguredSearchProvider({
    id: 'systemone-tavily',
    adapter: tavilyAdapter,
    getRawEntry: () => availEntry,
    resolveKey: availKeys.resolveKey,
    fetchFn: availFetch.fetchFn,
  });
  check('provider title follows live entry', availProvider.title === 'Custom Search');
  check('provider disabled is unavailable and not ready', availProvider.available() === false && (await availProvider.ready()) === false && availKeys.names.length === 0);
  availEntry.enabled = true;
  currentKey = undefined;
  check('provider enabled without key is available without resolving', availProvider.available() === true && availKeys.names.length === 0);
  check('provider enabled without key is not ready', (await availProvider.ready()) === false && availKeys.names.length === 1 && availKeys.names[0] === 'TAVILY_API_KEY');
  currentKey = SECRET_KEY;
  check('provider enabled with key is ready', (await availProvider.ready()) === true);
  availEntry.baseURL = 'http://insecure.test';
  const beforeInvalidReady = availKeys.names.length;
  check('provider invalid baseURL is unavailable and not ready', availProvider.available() === false && (await availProvider.ready()) === false && availKeys.names.length === beforeInvalidReady);
  availEntry.baseURL = 'https://api.tavily.com';
  delete availEntry.title;
  check('provider title falls back to adapter default', availProvider.title === 'Tavily (System One)');

  // Search refusals before any request.
  const disabledMessage = await failureOf(() => providerOf('tavily', enabledEntry('tavily', { enabled: false }), scriptedFetch(() => fakeResponse(200, { results: [] })).fetchFn, () => SECRET_KEY).provider.search({ query: LEAK_QUERY }));
  check('search refuses a disabled provider', disabledMessage.includes('disabled') && !disabledMessage.includes(LEAK_QUERY), disabledMessage);
  const unconfiguredFetch = scriptedFetch(() => fakeResponse(200, { results: [] }));
  const unconfigured = new ConfiguredSearchProvider({ id: 'x-test', adapter: tavilyAdapter, getRawEntry: () => undefined, resolveKey: async () => SECRET_KEY, fetchFn: unconfiguredFetch.fetchFn });
  const unconfiguredMessage = await failureOf(() => unconfigured.search({ query: LEAK_QUERY }));
  check('search refuses an unconfigured provider', unconfiguredMessage.includes('not configured') && unconfiguredFetch.calls.length === 0, unconfiguredMessage);
  const invalidBaseFetch = scriptedFetch(() => fakeResponse(200, { results: [] }));
  const invalidBaseMessage = await failureOf(() => providerOf('tavily', enabledEntry('tavily', { baseURL: 'http://insecure.test' }), invalidBaseFetch.fetchFn, () => SECRET_KEY).provider.search({ query: LEAK_QUERY }));
  check('search refuses an invalid baseURL clearly without echoing it', invalidBaseMessage === 'search provider "test-tavily" baseURL must be an HTTPS URL without credentials, query or fragment' && invalidBaseFetch.calls.length === 0 && !invalidBaseMessage.includes('insecure.test') && !invalidBaseMessage.includes(LEAK_QUERY), invalidBaseMessage);
  const blankFetch = scriptedFetch(() => fakeResponse(200, { results: [] }));
  const blankKeys = keysOf(() => SECRET_KEY);
  const blankProvider = new ConfiguredSearchProvider({ id: 'test-tavily', adapter: tavilyAdapter, getRawEntry: () => enabledEntry('tavily'), resolveKey: blankKeys.resolveKey, fetchFn: blankFetch.fetchFn });
  const blankMessage = await failureOf(() => blankProvider.search({ query: '   ' }));
  check('search refuses a blank query before resolving the key', blankMessage.includes('query') && blankKeys.names.length === 0 && blankFetch.calls.length === 0, blankMessage);
  const missingKeyFetch = scriptedFetch(() => fakeResponse(200, { results: [] }));
  const missingKeyMessage = await failureOf(() => providerOf('tavily', enabledEntry('tavily'), missingKeyFetch.fetchFn, () => undefined).provider.search({ query: LEAK_QUERY }));
  check('search refuses a missing key naming apiKeyEnv', missingKeyMessage.includes('TAVILY_API_KEY') && missingKeyFetch.calls.length === 0 && !missingKeyMessage.includes(LEAK_QUERY), missingKeyMessage);

  // HTTP statuses, invalid JSON, oversized body, network failure, timeout and abort: one call, no leak.
  for (const status of [401, 402, 429, 500]) {
    const httpFetch = scriptedFetch(() => fakeResponse(status, { error: BODY_MARKER }));
    const { provider } = providerOf('tavily', enabledEntry('tavily'), httpFetch.fetchFn, () => SECRET_KEY);
    const message = await failureOf(() => provider.search({ query: LEAK_QUERY }));
    check(`search reports HTTP ${status}`, message === `Tavily (System One) search failed with HTTP ${status}`, message);
    check(`search HTTP ${status} calls fetch once without leak`, httpFetch.calls.length === 1 && !message.includes(SECRET_KEY) && !message.includes(LEAK_QUERY) && !message.includes(BODY_MARKER));
  }
  const invalidJsonFetch = scriptedFetch(() => fakeResponse(200, `{"broken": ${BODY_MARKER}`));
  const invalidJsonMessage = await failureOf(() => providerOf('tavily', enabledEntry('tavily'), invalidJsonFetch.fetchFn, () => SECRET_KEY).provider.search({ query: LEAK_QUERY }));
  check('search reports invalid JSON once without leak', invalidJsonMessage === 'Tavily (System One) search returned invalid JSON' && invalidJsonFetch.calls.length === 1 && !invalidJsonMessage.includes(BODY_MARKER) && !invalidJsonMessage.includes(SECRET_KEY) && !invalidJsonMessage.includes(LEAK_QUERY), invalidJsonMessage);
  const oversizedFetch = scriptedFetch(() => fakeResponse(200, JSON.stringify({ results: [], pad: `${BODY_MARKER}${'x'.repeat(5000)}` })));
  const oversizedMessage = await failureOf(() => providerOf('tavily', enabledEntry('tavily', { options: { maxResponseBytes: 1000 } }), oversizedFetch.fetchFn, () => SECRET_KEY).provider.search({ query: LEAK_QUERY }));
  check('search reports oversized body once without leak', oversizedMessage.includes('exceeds 1000 bytes') && oversizedFetch.calls.length === 1 && !oversizedMessage.includes(BODY_MARKER) && !oversizedMessage.includes(SECRET_KEY) && !oversizedMessage.includes(LEAK_QUERY), oversizedMessage);
  /** Fail the fetch with an error that carries every secret marker. */
  const networkFetch: SearchFetchFn = async () => {
    throw new Error(`connect failed ${SECRET_KEY} ${LEAK_QUERY} ${BODY_MARKER}`);
  };
  const networkMessage = await failureOf(() => providerOf('tavily', enabledEntry('tavily'), networkFetch, () => SECRET_KEY).provider.search({ query: LEAK_QUERY }));
  check('search hides network failure details', networkMessage === 'Tavily (System One) search request failed', networkMessage);
  let slowCalls = 0;
  /** Answer a slow request only by rejecting when the request signal aborts. */
  const slowFetch: SearchFetchFn = (_input, init) => {
    slowCalls += 1;
    return new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true });
    });
  };
  const timeoutMessage = await failureOf(() => providerOf('tavily', enabledEntry('tavily', { options: { timeoutMs: 1000 } }), slowFetch, () => SECRET_KEY).provider.search({ query: LEAK_QUERY }));
  check('search reports a timeout once without leak', timeoutMessage === 'Tavily (System One) search timed out after 1000ms' && slowCalls === 1 && !timeoutMessage.includes(LEAK_QUERY), timeoutMessage);
  const abortedFetch = scriptedFetch(() => fakeResponse(200, { results: [] }));
  const abortedController = new AbortController();
  abortedController.abort();
  const abortedMessage = await failureOf(() => providerOf('tavily', enabledEntry('tavily'), abortedFetch.fetchFn, () => SECRET_KEY).provider.search({ query: LEAK_QUERY }, abortedController.signal));
  check('search reports an already-aborted signal before fetch', abortedMessage === 'Tavily (System One) search aborted' && abortedFetch.calls.length === 0 && !abortedMessage.includes(LEAK_QUERY), abortedMessage);

  await runWebSearchExtraChecks(env);
}
