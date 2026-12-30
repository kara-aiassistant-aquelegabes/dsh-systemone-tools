/**
 * Web search companion checks: JSON POST transport and provider registry, all offline.
 */
import { exaAdapter } from '../dist/web-search/adapters/exa.js';
import {
  WebSearchRegistry,
  isValidApiKeyEnvName,
  isValidProviderId,
  normalizeProviderEntry,
  resolveWebSearchConfig,
} from '../dist/web-search/registry.js';
import { postJson } from '../dist/web-search/transport.js';
import type {
  SearchFetchFn,
  SearchFetchResponseLike,
  WebSearchConfig,
  WebSearchProviderLike,
  WebSearchServiceLike,
} from '../dist/web-search/types.js';
import type { SelftestEnv } from './selftest-conclusion.ts';

/** One captured fetch call. */
interface FetchCall {
  readonly url: string;
  readonly init: { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal; redirect?: string } | undefined;
}

/** Build one fake response from text, bytes or a JSON value. */
function fakeResponse(status: number, body: unknown): SearchFetchResponseLike {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  const bytes = new TextEncoder().encode(text);
  return {
    status,
    headers: { get: () => null },
    body: { cancel: async () => {} },
    async arrayBuffer(): Promise<ArrayBuffer> {
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    },
  };
}

/** Return the error message of a failed action, or an empty string. */
async function failureOf(action: () => unknown): Promise<string> {
  try {
    await action();
    return '';
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

/** Build one mutable fake web search service. */
function fakeWeb(failDispose = false): {
  web: WebSearchServiceLike;
  providers: Map<string, WebSearchProviderLike>;
  disposed: string[];
  registerCount: { value: number };
} {
  const providers = new Map<string, WebSearchProviderLike>();
  const disposed: string[] = [];
  const registerCount = { value: 0 };
  const web: WebSearchServiceLike = {
    registerSearchProvider(provider) {
      if (providers.has(provider.id)) throw new Error(`duplicate provider id ${provider.id}`);
      registerCount.value += 1;
      providers.set(provider.id, provider);
      return () => {
        disposed.push(provider.id);
        providers.delete(provider.id);
        if (failDispose) throw new Error('dispose failed');
      };
    },
    listProviders() {
      return { search: [...providers.values()].map((provider) => ({ id: provider.id, title: provider.title })) };
    },
  };
  return { web, providers, disposed, registerCount };
}

/** Wrap raw provider entries into a configuration section. */
function configWith(entries: Record<string, unknown>): { webSearch?: WebSearchConfig } {
  return { webSearch: { providers: entries } as unknown as WebSearchConfig };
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

/**
 * Run the transport and registry checks.
 *
 * @param env - shared selftest environment; only the failures list is used.
 */
export async function runWebSearchExtraChecks(env: Pick<SelftestEnv, 'failures'>): Promise<void> {
  const { failures } = env;
  /** Record one failed assertion. */
  const check = (name: string, condition: boolean, detail = ''): void => {
    if (!condition) failures.push({ name, problems: [detail || 'assertion failed'] });
  };

  // Transport: success sends one POST with JSON, no redirects and a combined signal.
  const key = 'sk-transport-SECRET-KEY';
  const query = 'transport-query-leak-marker';
  const bodyMarker = 'TRANSPORT-BODY-MARKER';
  /** Build the common transport options for one fake fetch. */
  const baseOptions = (fetchFn: SearchFetchFn) => ({
    url: 'https://api.tavily.com/search',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: { query },
    timeoutMs: 1000,
    maxResponseBytes: 1000,
    providerName: 'Test',
    fetchFn,
  });
  let captured: FetchCall | undefined;
  let successCalls = 0;
  /** Capture the request and answer a small JSON object. */
  const successFetch: SearchFetchFn = async (input, init) => {
    successCalls += 1;
    captured = { url: String(input), init };
    return fakeResponse(200, { ok: true });
  };
  const parsed = await postJson(baseOptions(successFetch));
  check('transport parses JSON response', JSON.stringify(parsed) === JSON.stringify({ ok: true }));
  check('transport sends POST without redirects', successCalls === 1 && captured?.url === 'https://api.tavily.com/search' && captured?.init?.method === 'POST' && captured?.init?.redirect === 'error' && captured?.init?.signal !== undefined);
  check('transport serializes headers and body', JSON.stringify(captured?.init?.headers) === JSON.stringify(baseOptions(successFetch).headers) && captured?.init?.body === JSON.stringify({ query }));

  // HTTP error statuses: exact message, one call, body cancelled, no leak.
  for (const status of [401, 402, 429, 500]) {
    let calls = 0;
    let cancelled = false;
    /** Answer an error status with a marked body. */
    const errorFetch: SearchFetchFn = async () => {
      calls += 1;
      return {
        status,
        headers: { get: () => null },
        body: { cancel: async () => { cancelled = true; } },
        async arrayBuffer(): Promise<ArrayBuffer> {
          return new ArrayBuffer(0);
        },
      };
    };
    const message = await failureOf(() => postJson(baseOptions(errorFetch)));
    check(`transport reports HTTP ${status}`, message === `Test search failed with HTTP ${status}`, message);
    check(`transport HTTP ${status} calls once and hides secrets`, calls === 1 && cancelled && !message.includes(key) && !message.includes(query) && !message.includes(bodyMarker));
  }

  // Invalid JSON, oversized buffered body and streaming cap.
  let invalidJsonCalls = 0;
  /** Answer one invalid JSON body. */
  const invalidJsonFetch: SearchFetchFn = async () => {
    invalidJsonCalls += 1;
    return fakeResponse(200, `{"broken": ${bodyMarker}`);
  };
  const invalidJsonMessage = await failureOf(() => postJson(baseOptions(invalidJsonFetch)));
  check('transport reports invalid JSON', invalidJsonMessage === 'Test search returned invalid JSON' && invalidJsonCalls === 1 && !invalidJsonMessage.includes(bodyMarker));
  let oversizedCalls = 0;
  /** Answer one body above the byte cap. */
  const oversizedFetch: SearchFetchFn = async () => {
    oversizedCalls += 1;
    return fakeResponse(200, JSON.stringify({ pad: `${bodyMarker}${'x'.repeat(3000)}` }));
  };
  const oversizedMessage = await failureOf(() => postJson(baseOptions(oversizedFetch)));
  check('transport caps buffered body bytes', oversizedMessage === 'Test search response exceeds 1000 bytes' && oversizedCalls === 1 && !oversizedMessage.includes(bodyMarker));
  let streamCalls = 0;
  let streamCancelled = false;
  let buffered = false;
  /** Answer a chunked reader body that refuses buffering. */
  const streamFetch: SearchFetchFn = async () => {
    streamCalls += 1;
    return {
      status: 200,
      headers: { get: () => null },
      body: {
        cancel: async () => {},
        getReader() {
          let index = 0;
          const chunks = [new Uint8Array(600), new Uint8Array(600), new Uint8Array(600)];
          return {
            async read(): Promise<{ done: boolean; value?: Uint8Array }> {
              const value = chunks[index];
              index += 1;
              return value === undefined ? { done: true } : { done: false, value };
            },
            async cancel(): Promise<void> {
              streamCancelled = true;
            },
          };
        },
      },
      async arrayBuffer(): Promise<ArrayBuffer> {
        buffered = true;
        throw new Error('streaming path must not buffer');
      },
    };
  };
  const streamMessage = await failureOf(() => postJson(baseOptions(streamFetch)));
  check('transport caps body while streaming', streamMessage === 'Test search response exceeds 1000 bytes' && streamCalls === 1 && streamCancelled && !buffered);

  // Timeout, pre-aborted signal, caller abort during fetch and network failure.
  let timeoutCalls = 0;
  /** Hang until the request signal aborts. */
  const slowFetch: SearchFetchFn = (_input, init) => {
    timeoutCalls += 1;
    return new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true });
    });
  };
  const timeoutMessage = await failureOf(() => postJson({ ...baseOptions(slowFetch), timeoutMs: 20 }));
  check('transport reports timeout clearly', timeoutMessage === 'Test search timed out after 20ms' && timeoutCalls === 1 && !timeoutMessage.includes(key) && !timeoutMessage.includes(query));
  let abortedCalls = 0;
  /** Count calls for an already-aborted request. */
  const abortedFetch: SearchFetchFn = async () => {
    abortedCalls += 1;
    return fakeResponse(200, {});
  };
  const controller = new AbortController();
  controller.abort();
  const abortedMessage = await failureOf(() => postJson({ ...baseOptions(abortedFetch), signal: controller.signal }));
  check('transport refuses an already-aborted signal before fetch', abortedMessage === 'Test search aborted' && abortedCalls === 0);
  let abortDuringCalls = 0;
  const abortDuringController = new AbortController();
  /** Hang until the caller aborts the request. */
  const abortDuringFetch: SearchFetchFn = (_input, init) => {
    abortDuringCalls += 1;
    return new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true });
    });
  };
  const abortPromise = failureOf(() => postJson({ ...baseOptions(abortDuringFetch), timeoutMs: 5000, signal: abortDuringController.signal }));
  setTimeout(() => abortDuringController.abort(), 5);
  const abortDuringMessage = await abortPromise;
  check('transport reports caller abort during fetch', abortDuringMessage === 'Test search aborted' && abortDuringCalls === 1);
  let networkCalls = 0;
  /** Fail as a network error carrying secret markers. */
  const networkFetch: SearchFetchFn = async () => {
    networkCalls += 1;
    throw new Error(`connect ECONNREFUSED ${key} ${query} ${bodyMarker}`);
  };
  const networkMessage = await failureOf(() => postJson(baseOptions(networkFetch)));
  check('transport wraps network failures without leaking', networkMessage === 'Test search request failed' && networkCalls === 1 && !networkMessage.includes(key) && !networkMessage.includes(query) && !networkMessage.includes(bodyMarker));

  // Registry: validation, normalization, registration, live toggle, adapter replacement and disposal.
  check('provider id pattern accepts valid and rejects invalid', isValidProviderId('systemone-tavily') && isValidProviderId('a1._-b') && !isValidProviderId('a') && !isValidProviderId('Upper') && !isValidProviderId('bad id') && !isValidProviderId(42));
  check('apiKeyEnv pattern accepts valid and rejects invalid', isValidApiKeyEnvName('TAVILY_API_KEY') && isValidApiKeyEnvName('_k1') && !isValidApiKeyEnvName('1KEY') && !isValidApiKeyEnvName('bad-env') && !isValidApiKeyEnvName(''));
  const defaulted = normalizeProviderEntry('systemone-exa', { enabled: true });
  check('normalize fills builtin defaults', defaulted.adapter === 'exa' && defaulted.enabled === true && defaulted.title === 'Exa (System One)' && defaulted.apiKeyEnv === 'EXA_API_KEY' && defaulted.baseURL === 'https://api.exa.ai' && JSON.stringify(defaulted.options) === JSON.stringify(exaAdapter.defaults.options));
  const partialBuiltin = normalizeProviderEntry('systemone-tavily', {
    adapter: '', enabled: true, title: '  ', apiKeyEnv: '   ', baseURL: ' ', options: {},
  });
  check('normalize partial builtin override falls back to defaults', partialBuiltin.adapter === 'tavily' && partialBuiltin.enabled === true && partialBuiltin.title === 'Tavily (System One)' && partialBuiltin.apiKeyEnv === 'TAVILY_API_KEY' && partialBuiltin.baseURL === 'https://api.tavily.com' && partialBuiltin.options.searchDepth === 'basic' && partialBuiltin.options.includeAnswer === false && partialBuiltin.options.timeoutMs === 15000 && partialBuiltin.options.maxResponseBytes === 2000000);
  const partialCustom = normalizeProviderEntry('custom-search', { adapter: 'exa', enabled: true, title: '', apiKeyEnv: '', baseURL: '', options: {} });
  check('normalize partial custom entry falls back to adapter defaults', partialCustom.adapter === 'exa' && partialCustom.title === 'Exa (System One)' && partialCustom.apiKeyEnv === 'EXA_API_KEY' && partialCustom.baseURL === 'https://api.exa.ai' && partialCustom.options.searchType === 'lite');
  const missingAdapter = await failureOf(() => normalizeProviderEntry('custom-search', { enabled: true, adapter: '' }));
  check('normalize rejects a custom entry without adapter', missingAdapter.includes('adapter'), missingAdapter);
  const mergedOptions = normalizeProviderEntry('systemone-tavily', { options: { timeoutMs: 5000 } });
  check('normalize merges partial raw options over defaults', mergedOptions.options.timeoutMs === 5000 && mergedOptions.options.searchDepth === 'basic' && mergedOptions.options.includeAnswer === false && mergedOptions.options.maxResponseBytes === 2000000);
  for (const [label, entry, field] of [
    ['unknown adapter', { adapter: 'nope', enabled: true }, 'adapter'],
    ['invalid apiKeyEnv', { adapter: 'tavily', apiKeyEnv: 'bad-env!' }, 'apiKeyEnv'],
    ['invalid option', { adapter: 'tavily', options: { searchDepth: 'bogus-depth-value' } }, 'searchDepth'],
    ['unknown option', { adapter: 'tavily', options: { mysteryOption: 'bogus-option-value' } }, 'mysteryOption'],
    ['non-object options', { adapter: 'tavily', options: 'nope' }, 'options'],
  ] as const) {
    const message = await failureOf(() => normalizeProviderEntry('systemone-tavily', entry));
    const leaked = !message.includes('bad-env!') && !message.includes('bogus-depth-value') && !message.includes('bogus-option-value');
    check(`normalize rejects ${label} naming field only`, message.includes(field) && leaked, message);
  }
  const lenientBase = normalizeProviderEntry('systemone-tavily', { baseURL: '  http://insecure.test  ' });
  check('normalize keeps non-empty baseURL for provider validation', lenientBase.baseURL === 'http://insecure.test' && lenientBase.adapter === 'tavily');
  const resolvedUndefined = resolveWebSearchConfig(undefined);
  check('resolve undefined uses both builtin defaults disabled', resolvedUndefined.errors.length === 0 && resolvedUndefined.entries.size === 2 && resolvedUndefined.entries.get('systemone-tavily')?.enabled === false && resolvedUndefined.entries.get('systemone-exa')?.adapter === 'exa');
  const resolvedBad = resolveWebSearchConfig({
    providers: { 'Bad Id!': {}, 'systemone-tavily': { adapter: 'tavily', enabled: true, apiKeyEnv: 'bad-env!' } },
  } as unknown as WebSearchConfig);
  check('resolve records invalid id and entry errors without throwing', resolvedBad.errors.some((error) => error.id === 'Bad Id!') && resolvedBad.errors.some((error) => error.id === 'systemone-tavily' && error.message.includes('apiKeyEnv')) && resolvedBad.entries.size === 0 && resolvedBad.errors.every((error) => !error.message.includes('bad-env!')));

  const entry = enabledEntry('tavily');
  /** Point registry tests at an overlay path that never exists. */
  const noOverlay = (): string => '/tmp/systemone-selftest-overlay-absent.json';
  let config: { webSearch?: WebSearchConfig } = configWith({ 'systemone-tavily': entry });
  const fake = fakeWeb();
  const warnings: string[] = [];
  const registry = new WebSearchRegistry({
    web: fake.web,
    getConfig: () => config,
    getOverlayPath: noOverlay,
    resolveKey: async () => 'resolved-key',
    fetchFn: async () => fakeResponse(200, { results: [] }),
    logger: { warn: (message: string) => { warnings.push(message); } },
  });
  const firstSync = registry.sync();
  const firstProvider = fake.providers.get('systemone-tavily');
  check('registry registers configured provider', firstSync.registered.includes('systemone-tavily') && firstSync.enabled.includes('systemone-tavily') && firstProvider !== undefined && firstProvider.available() === true && fake.registerCount.value === 1 && warnings.length === 0);
  registry.sync();
  check('registry keeps same-id same-adapter registration', fake.registerCount.value === 1 && fake.providers.get('systemone-tavily') === firstProvider);
  entry.enabled = false;
  const disabledStatus = registry.status();
  check('registry live toggle disables without re-registration', disabledStatus.registered.includes('systemone-tavily') && !disabledStatus.enabled.includes('systemone-tavily') && firstProvider?.available() === false && fake.registerCount.value === 1);
  entry.enabled = true;
  const reenabledStatus = registry.status();
  check('registry live toggle re-enables without re-registration', reenabledStatus.enabled.includes('systemone-tavily') && firstProvider?.available() === true && fake.registerCount.value === 1);
  entry.adapter = 'exa';
  entry.options = {};
  const replaced = registry.sync();
  const secondProvider = fake.providers.get('systemone-tavily');
  check('registry replaces adapter and disposes old provider', replaced.registered.includes('systemone-tavily') && replaced.errors.length === 0 && secondProvider !== undefined && secondProvider !== firstProvider && fake.disposed.includes('systemone-tavily') && fake.registerCount.value === 2 && (secondProvider.description?.en ?? '').includes('Exa'), JSON.stringify(replaced.errors));
  config = configWith({});
  const removed = registry.sync();
  check('registry disposes removed entries', removed.registered.length === 0 && removed.enabled.length === 0 && fake.providers.size === 0 && fake.disposed.length === 2);
  registry.dispose();
  check('registry dispose clears remaining registrations', registry.status().registered.length === 0);

  const undefinedRegistryWeb = fakeWeb();
  const undefinedRegistry = new WebSearchRegistry({ web: undefinedRegistryWeb.web, getConfig: () => undefined, getOverlayPath: noOverlay, resolveKey: async () => 'resolved-key' });
  const undefinedStatus = undefinedRegistry.sync();
  check('registry sync with undefined config registers builtins disabled', undefinedStatus.registered.includes('systemone-tavily') && undefinedStatus.registered.includes('systemone-exa') && undefinedStatus.enabled.length === 0 && undefinedStatus.errors.length === 0);
  undefinedRegistry.dispose();

  const partialWeb = fakeWeb();
  const partialRegistry = new WebSearchRegistry({
    web: partialWeb.web,
    getConfig: () => configWith({ 'systemone-exa': { adapter: '', enabled: true, title: '', apiKeyEnv: '', baseURL: '', options: {} } }),
    getOverlayPath: noOverlay,
    resolveKey: async () => 'resolved-key',
  });
  const partialStatus = partialRegistry.sync();
  const partialProvider = partialWeb.providers.get('systemone-exa');
  check('registry accepts a schema-default partial builtin entry', partialStatus.errors.length === 0 && partialStatus.registered.includes('systemone-exa') && partialStatus.enabled.includes('systemone-exa') && partialProvider?.available() === true && partialProvider?.title === 'Exa (System One)');
  partialRegistry.dispose();

  const invalidBaseWeb = fakeWeb();
  let invalidBaseFetches = 0;
  const invalidBaseRegistry = new WebSearchRegistry({
    web: invalidBaseWeb.web,
    getConfig: () => configWith({ 'systemone-tavily': enabledEntry('tavily', { baseURL: 'http://insecure.test' }) }),
    getOverlayPath: noOverlay,
    resolveKey: async () => 'resolved-key',
    fetchFn: async () => {
      invalidBaseFetches += 1;
      return fakeResponse(200, { results: [] });
    },
  });
  const invalidBaseStatus = invalidBaseRegistry.sync();
  const invalidBaseProvider = invalidBaseWeb.providers.get('systemone-tavily');
  const invalidBaseSearch = await failureOf(async () => {
    if (invalidBaseProvider === undefined) throw new Error('provider missing');
    await invalidBaseProvider.search({ query: 'q' });
  });
  check('registry keeps an invalid-baseURL provider registered but unavailable', invalidBaseStatus.registered.includes('systemone-tavily') && invalidBaseStatus.errors.length === 0 && invalidBaseProvider !== undefined && invalidBaseProvider.available() === false && (await invalidBaseProvider.ready?.(undefined)) === false);
  check('search reports invalid baseURL clearly without echoing value', invalidBaseSearch.includes('baseURL') && invalidBaseSearch.includes('HTTPS') && !invalidBaseSearch.includes('insecure.test') && invalidBaseFetches === 0, invalidBaseSearch);
  invalidBaseRegistry.dispose();

  const duplicateWeb = fakeWeb();
  const existingProvider: WebSearchProviderLike = { id: 'systemone-tavily', available: () => false, search: async () => ({ sources: [], truncated: false }) };
  duplicateWeb.providers.set('systemone-tavily', existingProvider);
  const duplicateWarnings: string[] = [];
  const duplicateRegistry = new WebSearchRegistry({ web: duplicateWeb.web, getConfig: () => configWith({ 'systemone-tavily': enabledEntry('tavily') }), getOverlayPath: noOverlay, resolveKey: async () => 'resolved-key', logger: { warn: (message: string) => { duplicateWarnings.push(message); } } });
  const duplicateStatus = duplicateRegistry.sync();
  check('registry records duplicate registration as warning error', duplicateStatus.registered.length === 0 && duplicateStatus.errors.some((error) => error.id === 'systemone-tavily' && error.message.includes('duplicate')) && duplicateWarnings.length === 1 && duplicateWeb.providers.get('systemone-tavily') === existingProvider);
  duplicateRegistry.dispose();

  const failingDisposeWeb = fakeWeb(true);
  const failingDisposeRegistry = new WebSearchRegistry({ web: failingDisposeWeb.web, getConfig: () => configWith({ 'systemone-tavily': enabledEntry('tavily'), 'systemone-exa': enabledEntry('exa') }), getOverlayPath: noOverlay, resolveKey: async () => 'resolved-key' });
  failingDisposeRegistry.sync();
  let disposeThrew = false;
  try {
    failingDisposeRegistry.dispose();
  } catch {
    disposeThrew = true;
  }
  check('registry dispose survives failing disposers', disposeThrew === false && failingDisposeWeb.providers.size === 0 && failingDisposeRegistry.status().registered.length === 0);

  const configErrorRegistry = new WebSearchRegistry({
    web: fakeWeb().web,
    getConfig: () => configWith({ 'Bad Id!': {}, 'systemone-tavily': enabledEntry('tavily', { apiKeyEnv: 'bad-env!' }) }),
    getOverlayPath: noOverlay,
    resolveKey: async () => 'resolved-key',
  });
  const configErrorStatus = configErrorRegistry.sync();
  check('registry sync surfaces configuration errors without throwing', configErrorStatus.registered.length === 0 && configErrorStatus.errors.length === 2 && configErrorStatus.errors.every((error) => !error.message.includes('bad-env!')));
}
