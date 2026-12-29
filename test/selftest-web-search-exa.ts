/**
 * Exa web search checks: provider and registration, all offline.
 *
 * The provider is driven with an injected fake fetch and key resolver, so
 * no network and no Exa credit are spent.
 */
import type { FetchFn } from '../dist/clean-fetch/provider.js';
import { Config, resetJudgeCache } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import {
  DEFAULT_WEB_SEARCH_EXA_CONFIG,
  EXA_SEARCH_PROVIDER_ID,
  ExaSearchProvider,
  resolveWebSearchExaConfig,
  type WebSearchExaConfig,
} from '../dist/web-search/provider.js';
import { applyPlugin, createFakeContext } from './harness.ts';
import type { SelftestEnv } from './selftest-conclusion.ts';

/** Key returned by the fake resolver; never a real credential. */
const TEST_KEY = 'test-only-key';

/** Minimal response shape the fake fetch returns. */
interface FakeResponseLike {
  status: number;
  headers: { get(name: string): string | null };
  body: { cancel(): Promise<void> };
  arrayBuffer(): Promise<ArrayBuffer>;
}

/** One captured outgoing request from the fake fetch. */
interface CapturedCall {
  url: string;
  init: Parameters<FetchFn>[1];
}

/** Build one fake response from a body text and status. */
function fakeResponse(status: number, body: string): FakeResponseLike {
  const bytes = new TextEncoder().encode(body);
  return {
    status,
    headers: {
      get: () => null,
    },
    body: { cancel: async () => {} },
    async arrayBuffer() {
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    },
  };
}

/** Wrap a responder in a fetch function that records every call. */
function fakeFetchOf(responder: (call: CapturedCall, callNumber: number) => FakeResponseLike): {
  fetchFn: FetchFn;
  calls: CapturedCall[];
} {
  const calls: CapturedCall[] = [];
  /** Record one call and answer it through the responder. */
  const fetchFn: FetchFn = async (input, init) => {
    const call: CapturedCall = { url: String(input), init };
    calls.push(call);
    return responder(call, calls.length);
  };
  return { fetchFn, calls };
}

/** Resolve the test key only for the default credential reference. */
async function testKeyResolver(envName: string): Promise<string | undefined> {
  return envName === 'EXA_API_KEY' ? TEST_KEY : undefined;
}

/** Resolve no key at all, for the missing-key checks. */
async function emptyKeyResolver(): Promise<string | undefined> {
  return undefined;
}

/** Build a provider with the test key unless a resolver override is given. */
function makeProvider(
  overrides: Partial<WebSearchExaConfig>,
  fetchFn: FetchFn,
  resolveKey: (envName: string) => Promise<string | undefined> = testKeyResolver,
): ExaSearchProvider {
  return new ExaSearchProvider({
    config: () => ({ ...DEFAULT_WEB_SEARCH_EXA_CONFIG, enabled: true, ...overrides }),
    resolveKey,
    fetchFn,
  });
}

/** Run one search expecting rejection and return the error message. */
async function searchError(provider: ExaSearchProvider, query: string, signal?: AbortSignal): Promise<string> {
  try {
    await provider.search({ query }, signal);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  return '';
}

/** Parse the JSON body captured from one outgoing call. */
function sentBody(call: CapturedCall): Record<string, unknown> {
  return JSON.parse(String(call.init?.body ?? '{}')) as Record<string, unknown>;
}

/** Run the Exa web search checks. */
export async function runWebSearchExaChecks(env: Pick<SelftestEnv, 'failures'>): Promise<void> {
  const { failures } = env;
  /** Record one failed assertion. */
  const check = (name: string, condition: boolean, detail = ''): void => {
    if (!condition) failures.push({ name, problems: [detail || 'assertion failed'] });
  };

  // Config resolution falls back safely on unknown values.
  const defaults = resolveWebSearchExaConfig(undefined);
  check('exa config defaults off', defaults.enabled === false && defaults.apiKeyEnv === 'EXA_API_KEY');
  check('exa config default base is the Exa root', defaults.baseURL === 'https://api.exa.ai');
  check('exa config rejects a plain http base', resolveWebSearchExaConfig({ baseURL: 'http://api.exa.ai' }).baseURL === 'https://api.exa.ai');
  check('exa config rejects an unknown search type', resolveWebSearchExaConfig({ searchType: 'nope' }).searchType === 'lite');

  // Identity, availability and readiness follow the switch and the key.
  const idleFetch = fakeFetchOf(() => fakeResponse(200, '{"results":[]}'));
  const offProvider = new ExaSearchProvider({
    config: () => ({ ...DEFAULT_WEB_SEARCH_EXA_CONFIG, enabled: false }),
    resolveKey: testKeyResolver,
    fetchFn: idleFetch.fetchFn,
  });
  check('exa provider id is stable', offProvider.id === EXA_SEARCH_PROVIDER_ID && offProvider.id === 'systemone-exa');
  check('exa provider unavailable while disabled', offProvider.available() === false);
  check('exa provider not ready while disabled', (await offProvider.ready()) === false);
  const onProvider = makeProvider({}, idleFetch.fetchFn);
  check('exa provider available while enabled', onProvider.available() === true);
  check('exa provider ready with a key', (await onProvider.ready()) === true);
  const keylessProvider = makeProvider({}, idleFetch.fetchFn, emptyKeyResolver);
  check('exa provider not ready without a key', (await keylessProvider.ready()) === false);
  check('readiness checks made no network call', idleFetch.calls.length === 0);

  // A successful search maps results, drops junk and duplicates, keeps order.
  const successPayload = JSON.stringify({
    results: [
      {
        title: '  Exa   Search ',
        url: 'https://example.com/a',
        publishedDate: '2026-01-02T03:04:05Z',
        highlights: ['First   highlight', 'second highlight'],
      },
      { title: 'Duplicate', url: 'https://example.com/a', highlights: ['dup'] },
      { title: 'Broken', url: 'not a url', highlights: ['no'] },
      { url: 'https://example.com/b', publishedDate: 'not a date' },
    ],
  });
  const successFetch = fakeFetchOf(() => fakeResponse(200, successPayload));
  const successProvider = makeProvider({}, successFetch.fetchFn);
  const success = await successProvider.search({ query: '  exa search  ' });
  check('exa search made one call', successFetch.calls.length === 1);
  const sent = successFetch.calls[0];
  check('exa search posts to the search endpoint', sent?.url === 'https://api.exa.ai/search');
  check('exa search sends the key header', sent?.init?.headers?.['x-api-key'] === TEST_KEY);
  const sentJson = sent ? sentBody(sent) : {};
  check('exa search sends the trimmed query and lite type', sentJson.query === 'exa search' && sentJson.type === 'lite');
  check('exa search defaults to ten results', sentJson.numResults === 10);
  check(
    'exa search asks for highlights only by default',
    JSON.stringify(sentJson.contents) === JSON.stringify({ highlights: true }),
  );
  check('exa search returns two usable sources', success.sources.length === 2, JSON.stringify(success.sources));
  check('exa search is not truncated by the provider', success.truncated === false);
  const first = success.sources[0];
  check('exa first source maps title', first?.title === 'Exa Search');
  check('exa first source joins highlights', first?.snippet === 'First highlight second highlight');
  check('exa first source normalizes the date', first?.publishedAt === '2026-01-02T03:04:05.000Z');
  check('exa first source has no summary without text', first !== undefined && !('summary' in first));
  const second = success.sources[1];
  check('exa second source keeps bare url only', second?.url === 'https://example.com/b' && second.title === undefined);
  check('exa second source omits an invalid date', second !== undefined && !('publishedAt' in second));

  // The result bound is clamped to the provider ceiling.
  const boundFetch = fakeFetchOf(() => fakeResponse(200, '{"results":[]}'));
  const boundProvider = makeProvider({}, boundFetch.fetchFn);
  await boundProvider.search({ query: 'q', maxResults: 3 });
  await boundProvider.search({ query: 'q', maxResults: 0 });
  await boundProvider.search({ query: 'q', maxResults: 999 });
  const boundBodies = boundFetch.calls.map((call) => sentBody(call).numResults);
  check('exa result bound clamps to 1 to 20', JSON.stringify(boundBodies) === JSON.stringify([3, 1, 20]), JSON.stringify(boundBodies));

  // Optional page text is requested with its cap and mapped to the summary.
  const textFetch = fakeFetchOf(() =>
    fakeResponse(200, JSON.stringify({ results: [{ title: 'T', url: 'https://example.com/t', text: `word  ${'word '.repeat(500)}` }] })),
  );
  const textProvider = makeProvider({ includeText: true, includeTextMaxChars: 1234 }, textFetch.fetchFn);
  const withText = await textProvider.search({ query: 'q' });
  const textContents = sentBody(textFetch.calls[0] as CapturedCall).contents as Record<string, unknown>;
  check('exa text request carries the character cap', JSON.stringify(textContents.text) === JSON.stringify({ maxCharacters: 1234 }));
  const summary = withText.sources[0]?.summary ?? '';
  check('exa summary is collapsed and capped', summary.length <= 1234 && !summary.includes('  ') && summary.startsWith('word word'));

  // Validation and configuration failures never reach the network.
  const guardFetch = fakeFetchOf(() => fakeResponse(200, '{"results":[]}'));
  const guardProvider = makeProvider({}, guardFetch.fetchFn);
  check('exa search rejects a blank query', /blank/.test(await searchError(guardProvider, '   ')));
  check('exa disabled search rejects before network', /disabled/.test(await searchError(offProvider, 'q')));
  check('exa keyless search rejects before network', /not configured/.test(await searchError(keylessProvider, 'q')));
  const aborted = new AbortController();
  aborted.abort();
  check('exa already-aborted search rejects before network', /aborted/.test(await searchError(guardProvider, 'q', aborted.signal)));
  check('guarded searches made no network call', guardFetch.calls.length === 0 && idleFetch.calls.length === 0);

  // HTTP and payload failures surface by status or shape, never with the key.
  for (const status of [401, 402, 429, 500]) {
    const failingFetch = fakeFetchOf(() => fakeResponse(status, '{"detail":"nope"}'));
    const failingProvider = makeProvider({}, failingFetch.fetchFn);
    const message = await searchError(failingProvider, 'q');
    check(`exa HTTP ${status} rejects with its status`, message.includes(String(status)), message);
    check(`exa HTTP ${status} error hides the key`, !message.includes(TEST_KEY));
    check(`exa HTTP ${status} is not retried`, failingFetch.calls.length === 1);
  }
  const invalidJsonFetch = fakeFetchOf(() => fakeResponse(200, 'not json'));
  const invalidJsonMessage = await searchError(makeProvider({}, invalidJsonFetch.fetchFn), 'q');
  check('exa invalid JSON rejects cleanly', /invalid JSON/.test(invalidJsonMessage), invalidJsonMessage);
  const invalidShapeFetch = fakeFetchOf(() => fakeResponse(200, '{"items":[]}'));
  const invalidShapeMessage = await searchError(makeProvider({}, invalidShapeFetch.fetchFn), 'q');
  check('exa invalid shape rejects cleanly', /invalid response/.test(invalidShapeMessage), invalidShapeMessage);
  const oversizedFetch = fakeFetchOf(() =>
    fakeResponse(200, JSON.stringify({ results: [{ title: 'T', url: 'https://example.com/big', text: 'x'.repeat(1500) }] })),
  );
  const oversizedMessage = await searchError(makeProvider({ maxResponseBytes: 1000 }, oversizedFetch.fetchFn), 'q');
  check('exa oversized body rejects', /exceeds 1000 bytes/.test(oversizedMessage), oversizedMessage);

  // A slow upstream is cut by the configured timeout.
  /** Fetch that only settles when the combined signal aborts. */
  const slowFetch: FetchFn = (_input, init) =>
    new Promise((_resolve, reject) => {
      const signal = (init as { signal?: AbortSignal } | undefined)?.signal;
      signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true });
    });
  const slowMessage = await searchError(makeProvider({ timeoutMs: 20 }, slowFetch), 'q');
  check('exa search times out a slow upstream', /timed out/.test(slowMessage), slowMessage);

  // The provider registers on the web service and leaves with the plugin.
  resetLiveConfig();
  resetJudgeCache();
  const webCtx = createFakeContext();
  applyPlugin(webCtx, Config({ webSearchExa: { enabled: true } }));
  const registeredProvider = webCtx.web.searchProviders.get('systemone-exa');
  check('exa provider registers on the web service', registeredProvider !== undefined);
  check('registered exa provider is available when enabled', registeredProvider?.available() === true);
  webCtx.dispose();
  check('disposing the plugin unregisters the exa provider', webCtx.web.searchProviders.has('systemone-exa') === false);
  resetLiveConfig();
}
