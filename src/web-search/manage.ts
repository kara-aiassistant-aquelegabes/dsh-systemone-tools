/**
 * Pure validation and planning for web search provider configuration.
 *
 * Built-in provider switches and the active provider live in DSH settings.
 * Custom provider entries and overrides for non-switch built-in fields live in
 * the overlay file handled by the tool. These helpers validate one request and
 * produce the exact settings operations and overlay entry it needs, without
 * writing anything and without ever handling a key value.
 */
import { getWebSearchAdapter } from './adapters/index.js';
import { WEB_SEARCH_BUILTIN_IDS, WEB_SEARCH_PROVIDER_DEFAULTS } from './defaults.js';
import { isValidApiKeyEnvName, isValidProviderId, resolveWebSearchConfig } from './registry.js';
import { isPlainObject } from './settings.js';
import { isValidSearchBaseUrl } from './url.js';
import type { SettingsPathOp } from '../types.js';
import type {
  NormalizedSearchProviderConfig,
  WebSearchAdapter,
  WebSearchConfig,
  WebSearchProviderEntryConfig,
} from './types.js';

/** Credential name prefix the agent tool may invent for a custom provider. */
export const AGENT_API_KEY_PREFIX = 'SYSTEMONE_WEB_SEARCH_';

/** Maximum accepted length of a provider display title. */
export const MAX_TITLE_LENGTH = 80;

/** One provider entry as the agent tool receives it. */
export interface SetInput {
  adapter?: string;
  enabled?: boolean;
  title?: string;
  apiKeyEnv?: string;
  baseURL?: string;
  options?: unknown;
}

/** Result of a validation or plan build. */
export type PlanResult<T> = ({ ok: true } & T) | { ok: false; reason: string };

/** Plan for creating or updating one provider entry. */
export interface SetPlan {
  readonly id: string;
  readonly entry: WebSearchProviderEntryConfig;
  readonly created: boolean;
  readonly builtin: boolean;
  readonly settingsOps: readonly SettingsPathOp[];
  readonly overlayEntry?: Record<string, unknown>;
}

/** Plan for removing one custom provider entry. */
export interface RemovePlan {
  readonly id: string;
}

/** Build a failed validation result with one reason. */
function failure(reason: string): { ok: false; reason: string } {
  return { ok: false, reason };
}

/** Format an unknown thrown value as one bounded message line. */
export function describeError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.length > 200 ? `${message.slice(0, 200)}...` : message;
}

/** Whether one provider id belongs to the built-in defaults. */
export function isBuiltinProvider(id: string): boolean {
  return Object.hasOwn(WEB_SEARCH_PROVIDER_DEFAULTS, id) || (WEB_SEARCH_BUILTIN_IDS as readonly string[]).includes(id);
}

/** Read one raw provider entry from a web search config section. */
export function currentProvider(
  config: WebSearchConfig | undefined,
  id: string,
): WebSearchProviderEntryConfig | undefined {
  const providers: unknown = config?.providers;
  if (!isPlainObject(providers) || !Object.hasOwn(providers, id)) return undefined;
  const entry = providers[id];
  return isPlainObject(entry) ? (entry as unknown as WebSearchProviderEntryConfig) : undefined;
}

/** Normalize the entries of a config section, tolerating a malformed input. */
function resolvedEntries(config: WebSearchConfig | undefined): Map<string, NormalizedSearchProviderConfig> {
  try {
    return resolveWebSearchConfig(config).entries;
  } catch {
    return new Map();
  }
}

/** Normalize merged options through the adapter, returning a failure on rejection. */
function normalizeOptions(
  adapter: WebSearchAdapter,
  options: Record<string, unknown>,
): PlanResult<{ options: Record<string, unknown> }> {
  try {
    const normalized: unknown = adapter.normalizeOptions(options);
    if (!isPlainObject(normalized)) return failure('adapter returned invalid options');
    return { ok: true, options: normalized };
  } catch (error) {
    return failure(`invalid options: ${describeError(error)}`);
  }
}

/** Validate a provided options object against the adapter option keys. */
function checkOptionKeys(adapter: WebSearchAdapter, options: Record<string, unknown>): string | undefined {
  for (const key of Object.keys(options)) {
    if (!adapter.optionKeys.includes(key)) return `unknown option "${key}" for adapter "${adapter.kind}"`;
  }
  return undefined;
}

/** Validate a credential name against the syntax and the agent restriction. */
function checkApiKeyEnv(adapter: WebSearchAdapter, apiKeyEnv: string): string | undefined {
  if (!isValidApiKeyEnvName(apiKeyEnv)) return 'invalid apiKeyEnv name';
  if (apiKeyEnv === adapter.defaults.apiKeyEnv || apiKeyEnv.startsWith(AGENT_API_KEY_PREFIX)) return undefined;
  return `apiKeyEnv must be "${adapter.defaults.apiKeyEnv}" or start with "${AGENT_API_KEY_PREFIX}"`;
}

/** Resolve the adapter kind of an existing entry, falling back to its defaults. */
function existingAdapterKind(id: string, raw: WebSearchProviderEntryConfig | undefined): string {
  const fromRaw = typeof raw?.adapter === 'string' ? raw.adapter.trim() : '';
  if (fromRaw !== '') return fromRaw;
  const fromDefaults = WEB_SEARCH_PROVIDER_DEFAULTS[id]?.adapter;
  return typeof fromDefaults === 'string' ? fromDefaults : '';
}

/**
 * Validate a set request and build the resulting entry, settings operations and
 * overlay entry.
 *
 * @param idInput - provider id from the tool call.
 * @param input - provided fields; omitted fields are preserved.
 * @param config - effective web search config section.
 * @returns plan on success, failure reason otherwise.
 */
export function buildSetPlan(
  idInput: string,
  input: SetInput,
  config: WebSearchConfig | undefined,
): PlanResult<SetPlan> {
  const id = idInput.trim();
  if (!isValidProviderId(id)) return failure('invalid provider id');
  const raw = currentProvider(config, id);
  const builtin = isBuiltinProvider(id);
  const existing = raw !== undefined || builtin;
  const currentKind = existing ? existingAdapterKind(id, raw) : '';
  let kind: string;
  if (existing) {
    if (input.adapter !== undefined && input.adapter.trim() !== currentKind) {
      return failure(`adapter is immutable for provider "${id}" (current adapter: "${currentKind}")`);
    }
    kind = currentKind;
  } else {
    kind = typeof input.adapter === 'string' ? input.adapter.trim() : '';
    if (kind === '') return failure('adapter is required for a new provider');
  }
  const adapter = getWebSearchAdapter(kind);
  if (adapter === undefined) return failure(`unknown adapter "${kind}"`);

  if (input.enabled !== undefined && typeof input.enabled !== 'boolean') {
    return failure('enabled must be a boolean');
  }
  let title: string | undefined;
  if (input.title !== undefined) {
    if (typeof input.title !== 'string') return failure('title must be a string');
    title = input.title.trim();
    if (title.length > MAX_TITLE_LENGTH) return failure(`title must be at most ${MAX_TITLE_LENGTH} characters`);
  }
  let apiKeyEnv: string | undefined;
  if (input.apiKeyEnv !== undefined) {
    if (typeof input.apiKeyEnv !== 'string') return failure('apiKeyEnv must be a string');
    apiKeyEnv = input.apiKeyEnv.trim();
    const problem = checkApiKeyEnv(adapter, apiKeyEnv);
    if (problem !== undefined) return failure(problem);
  }
  let baseURL: string | undefined;
  if (input.baseURL !== undefined) {
    if (typeof input.baseURL !== 'string') return failure('baseURL must be a string');
    baseURL = input.baseURL.trim();
    if (baseURL !== '' && !isValidSearchBaseUrl(baseURL)) {
      return failure('invalid baseURL: must be an HTTPS URL without credentials, query or fragment');
    }
  }
  let providedOptions: Record<string, unknown> | undefined;
  if (input.options !== undefined) {
    if (!isPlainObject(input.options)) return failure('options must be a plain object');
    const problem = checkOptionKeys(adapter, input.options);
    if (problem !== undefined) return failure(problem);
    providedOptions = input.options;
  }

  const defaultsEntry = WEB_SEARCH_PROVIDER_DEFAULTS[id];
  const baseOptions = existing ? resolvedEntries(config).get(id)?.options ?? raw?.options ?? {} : {};
  let effectiveOptions: Record<string, unknown>;
  if (providedOptions !== undefined) {
    const normalized = normalizeOptions(adapter, { ...baseOptions, ...providedOptions });
    if (!normalized.ok) return normalized;
    effectiveOptions = normalized.options;
  } else if (existing) {
    const normalized = normalizeOptions(adapter, baseOptions);
    effectiveOptions = normalized.ok ? normalized.options : { ...baseOptions };
  } else {
    const normalized = normalizeOptions(adapter, {});
    if (!normalized.ok) return normalized;
    effectiveOptions = normalized.options;
  }

  const enabled = input.enabled ?? (typeof raw?.enabled === 'boolean' ? raw.enabled : defaultsEntry?.enabled === true);
  const entry: WebSearchProviderEntryConfig = {
    adapter: adapter.kind,
    enabled,
    title: title ?? raw?.title ?? defaultsEntry?.title ?? '',
    apiKeyEnv: apiKeyEnv ?? (raw?.apiKeyEnv || defaultsEntry?.apiKeyEnv || adapter.defaults.apiKeyEnv),
    baseURL: baseURL === '' ? adapter.defaults.baseURL : baseURL ?? (raw?.baseURL || defaultsEntry?.baseURL || adapter.defaults.baseURL),
    options: { ...effectiveOptions },
  };

  if (builtin) {
    const base: readonly string[] = ['webSearch', 'providers', id];
    const settingsOps: SettingsPathOp[] = [];
    if (input.enabled !== undefined) settingsOps.push({ op: 'set', path: [...base, 'enabled'], value: input.enabled });
    const overlayEntry: Record<string, unknown> = {};
    if (input.title !== undefined) overlayEntry.title = entry.title;
    if (input.apiKeyEnv !== undefined) overlayEntry.apiKeyEnv = entry.apiKeyEnv;
    if (input.baseURL !== undefined) overlayEntry.baseURL = entry.baseURL;
    if (providedOptions !== undefined) overlayEntry.options = { ...entry.options };
    return {
      ok: true,
      id,
      entry,
      created: false,
      builtin: true,
      settingsOps,
      ...(Object.keys(overlayEntry).length === 0 ? {} : { overlayEntry }),
    };
  }
  return {
    ok: true,
    id,
    entry,
    created: !existing,
    builtin: false,
    settingsOps: [],
    overlayEntry: {
      adapter: entry.adapter,
      enabled: entry.enabled,
      title: entry.title,
      apiKeyEnv: entry.apiKeyEnv,
      baseURL: entry.baseURL,
      options: { ...entry.options },
    },
  };
}

/**
 * Validate a remove request for one overlay-managed custom provider.
 *
 * @param idInput - provider id from the tool call.
 * @param config - effective web search config section.
 * @param overlayProviders - provider entries currently stored in the overlay.
 * @returns removal plan on success, failure reason otherwise.
 */
export function buildRemovePlan(
  idInput: string,
  config: WebSearchConfig | undefined,
  overlayProviders: Record<string, Record<string, unknown>>,
): PlanResult<RemovePlan> {
  const id = idInput.trim();
  if (id === '') return failure('id is required');
  if (isBuiltinProvider(id)) {
    return failure(`provider "${id}" is built in and cannot be removed; set enabled: false instead`);
  }
  if (!isValidProviderId(id)) return failure('invalid provider id');
  if (!isPlainObject(overlayProviders[id])) {
    return failure(`provider "${id}" is not managed by this tool; edit its configuration entry instead`);
  }
  if (currentProvider(config, id) === undefined) return failure(`unknown provider "${id}"`);
  return { ok: true, id };
}
