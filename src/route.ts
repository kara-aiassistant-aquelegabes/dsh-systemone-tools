/**
 * HTTP surface for the configuration form.
 *
 * The Plugins form needs three things it cannot get from the settings
 * snapshot: the list of models the configured provider actually serves, a way
 * to refresh it after the provider changes, and the recent injection filter
 * decisions for its activity panel. The host is the only side holding the API
 * key and reading the audit files, so the browser asks here.
 *
 * The surface has two read-only endpoints: the model list and the injection
 * activity summary. The model route answers for any provider the adapter
 * registry knows, which is what keeps the selector generic: the form renders
 * whatever ids come back and never learns a provider name.
 *
 * Same-origin check copied from the other bundles here: the host's `/api`
 * trust fence does not cover a custom prefix.
 *
 * @module @kara/dsh-systemone-tools/route
 */
import { adapterFor, listModels } from './ask.js';
import { tunables } from './config-loader.js';
import { readInjectionLog } from './injection-log.js';
import { logDirOf } from './log.js';
import { resolveActiveProfile } from './plugin-audit/profile.js';
import { auditProfileDir } from './plugin-audit/scan.js';
import type { ConfigShape } from './types.js';

/** Route prefix registered on the host web server. */
export const PREFIX = '/systemone-tools';

/** Structured error body returned by the route. */
export interface RouteErrorBody {
  code: string;
  message: string;
}

/** Payload answered by the model listing route. */
export interface ModelsPayload {
  provider: string;
  baseURL: string;
  model: string;
  freeModel: string;
  version: string;
  models: string[];
  known: string[];
  source: 'provider' | 'known' | 'none' | 'empty' | 'error';
  error: RouteErrorBody | null;
  cached?: boolean;
}

interface HttpRequestLike {
  url?: string;
  method?: string;
  headers: Record<string, string | string[] | undefined>;
}

interface HttpResponseLike {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body: string): void;
}

interface CacheEntry {
  at: number;
  key: string;
  value: ModelsPayload | undefined;
}

let cache: CacheEntry = { at: 0, key: '', value: undefined };

/** Send one JSON response without caching. */
function send(res: HttpResponseLike, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(body);
}

/** Whether the request comes from the same origin as the host page. */
function trusted(req: HttpRequestLike): boolean {
  const site = req.headers['sec-fetch-site'];
  if (typeof site === 'string' && site.toLowerCase() === 'cross-site') return false;
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (typeof origin === 'string' && typeof host === 'string') {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * Parse a 1-based page query value, defaulting to 1.
 *
 * @param value - raw query parameter.
 * @returns positive safe integer, or 1 when absent or invalid.
 */
function pageOf(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) return 1;
  const parsed = Number.parseInt(value, 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1;
}

/**
 * Build the plugin audit payload for the active profile.
 *
 * @param serviceOf - host service accessor, when the entry provides one.
 * @returns the profile audit with its generation timestamp.
 */
function defaultAuditPayload(serviceOf: ((name: string) => unknown) | undefined): unknown {
  const get = serviceOf ?? ((): undefined => undefined);
  const active = resolveActiveProfile(get);
  const audit = auditProfileDir(active.dir);
  return {
    profile: active.name,
    plugins: audit.plugins,
    errors: audit.errors,
    truncated: audit.truncated,
    generatedAt: new Date().toISOString(),
  };
}

/** Cache key for one provider configuration. */
function endpointKey(config: ConfigShape): string {
  return `${config.provider}\u0000${config.baseURL ?? ''}\u0000${config.apiKeyEnv ?? ''}`;
}

/** Adapter ids known without asking the provider. */
function knownIds(config: ConfigShape): string[] {
  const list = adapterFor(config.provider).knownModels ?? [];
  return list.filter((id) => typeof id === 'string' && id.length > 0);
}

/** Query the provider and assemble the model list payload. */
async function modelsPayload(options: {
  config: ConfigShape;
  secret: string | undefined;
  version: string;
}): Promise<ModelsPayload> {
  const { config, secret, version } = options;
  const answer: ModelsPayload = {
    provider: config.provider ?? 'systemone',
    baseURL: config.baseURL ?? '',
    model: config.model ?? '',
    freeModel: config.free?.model ?? '',
    version,
    models: [],
    known: [],
    source: 'provider',
    error: null,
  };

  const known = knownIds(config);
  answer.known = known;
  answer.models = known.slice();

  if (secret === undefined) {
    answer.source = known.length > 0 ? 'known' : 'none';
    answer.error = { code: 'no-api-key', message: 'no API key: only the ids the adapter knows are listed' };
    return answer;
  }

  try {
    const listed = await listModels({
      provider: config.provider,
      baseURL: config.baseURL,
      apiKey: secret,
      timeoutMs: tunables.modelsRoute.providerTimeoutMs,
    });
    const ids = listed.map((entry) => entry.id).filter((id) => typeof id === 'string' && id.length > 0);
    // Known first, so the models this endpoint is for sit at the top of a
    // selector that a chat provider's catalogue would otherwise bury.
    answer.models = [...new Set([...known, ...ids.sort()])];
    if (answer.models.length === 0) {
      answer.source = 'empty';
      answer.error = {
        code: 'empty-models',
        message: 'the provider listed no models; keep the current id or type one',
      };
    }
  } catch (error) {
    answer.source = answer.models.length > 0 ? 'known' : 'error';
    answer.error = {
      code: 'provider-error',
      message: String(error instanceof Error ? error.message : error).slice(0, 200),
    };
  }
  return answer;
}

/**
 * Build the route handler for the model list endpoint.
 *
 * @param deps - config reader, key resolver and package version.
 * @returns node-style request handler.
 */
export function createRouteHandler(deps: {
  configOf: () => ConfigShape;
  apiKey: () => Promise<string | undefined>;
  version: string;
  serviceOf?: (name: string) => unknown;
  auditPayload?: () => unknown;
}): (req: unknown, res: unknown) => Promise<void> {
  /** Handle one HTTP request for the /systemone-tools prefix. */
  async function handler(rawReq: unknown, rawRes: unknown): Promise<void> {
    const req = rawReq as HttpRequestLike;
    const res = rawRes as HttpResponseLike;
    let url: URL;
    try {
      url = new URL(req.url ?? '/', 'http://localhost');
    } catch {
      return send(res, 400, { error: { code: 'bad-request', message: 'invalid URL' } });
    }
    if (!url.pathname.startsWith(PREFIX)) {
      return send(res, 404, { error: { code: 'not-found', message: 'unknown route' } });
    }
    if (!trusted(req)) return send(res, 403, { error: { code: 'forbidden', message: 'untrusted origin' } });
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return send(res, 405, { error: { code: 'method-not-allowed', message: 'use GET' } });
    }

    const route = url.pathname.slice(PREFIX.length) || '/';
    if (route === '/injection-log') {
      try {
        const config = deps.configOf();
        const payload = readInjectionLog(logDirOf(config), {
          enabled: config.log?.enabled !== false,
          page: pageOf(url.searchParams.get('page')),
        });
        return send(res, 200, payload);
      } catch (error) {
        return send(res, 500, {
          error: {
            code: 'log-unreadable',
            message: String(error instanceof Error ? error.message : error).slice(0, 200),
          },
        });
      }
    }
    if (route === '/plugin-audit') {
      const auditConfig = deps.configOf();
      if (auditConfig.tools?.enabled === false || auditConfig.tools?.pluginAudit === false) {
        return send(res, 403, { error: { code: 'plugin-audit-disabled', message: 'plugin audit is disabled' } });
      }
      try {
        const payload = deps.auditPayload !== undefined ? deps.auditPayload() : defaultAuditPayload(deps.serviceOf);
        return send(res, 200, payload);
      } catch (error) {
        return send(res, 500, {
          error: {
            code: 'audit-unavailable',
            message: String(error instanceof Error ? error.message : error).slice(0, 200),
          },
        });
      }
    }
    if (route !== '/models') return send(res, 404, { error: { code: 'not-found', message: 'unknown route' } });

    const config = deps.configOf();
    const refresh = url.searchParams.get('refresh') === '1';
    const key = endpointKey(config);
    if (
      !refresh &&
      cache.value !== undefined &&
      cache.key === key &&
      Date.now() - cache.at < tunables.modelsRoute.ttlMs
    ) {
      return send(res, 200, { ...cache.value, cached: true });
    }

    const secret = await deps.apiKey();
    const answer = await modelsPayload({ config, secret, version: deps.version });
    answer.cached = false;
    cache = { at: Date.now(), key, value: answer };
    return send(res, 200, answer);
  }
  return handler;
}

/** Clear the route cache (tests only). */
export function resetRouteCache(): void {
  cache = { at: 0, key: '', value: undefined };
}
