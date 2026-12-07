/**
 * HTTP surface for the configuration form.
 *
 * The Plugins form needs two things it cannot get from the settings snapshot:
 * the list of models the configured provider actually serves, and a way to
 * refresh it after the provider changes. The host is the only side holding the
 * API key, so the browser asks here and this route asks the adapter.
 *
 * The surface is one read-only endpoint. It answers for any provider the
 * adapter registry knows, which is what keeps the selector generic: the form
 * renders whatever ids come back and never learns a provider name.
 *
 * Same-origin check copied from the other bundles here: the host's `/api`
 * trust fence does not cover a custom prefix.
 *
 * @module @kara/dsh-systemone-tools/route
 */
import { adapterFor, listModels } from './ask.js';

export const PREFIX = '/systemone-tools';

/** The model list changes at provider speed, not per click. */
const TTL_MS = 5 * 60_000;

let cache = { at: 0, key: '', value: undefined };

function send(res, status, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(body);
}

/** @param {object} req */
function trusted(req) {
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
 * @param {object} deps
 * @param {() => object} deps.configOf
 * @param {() => Promise<string|undefined>} deps.apiKey
 * @param {string} deps.version
 * @returns {(req: object, res: object) => Promise<void>}
 */
export function createRouteHandler({ configOf, apiKey, version }) {
  return async function handler(req, res) {
    let url;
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
    if (route !== '/models') return send(res, 404, { error: { code: 'not-found', message: 'unknown route' } });

    const config = configOf();
    const refresh = url.searchParams.get('refresh') === '1';
    const key = `${config.provider}\u0000${config.baseURL ?? ''}\u0000${config.apiKeyEnv ?? ''}`;
    if (!refresh && cache.value !== undefined && cache.key === key && Date.now() - cache.at < TTL_MS) {
      return send(res, 200, { ...cache.value, cached: true });
    }

    const secret = await apiKey();
    const answer = {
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

    // What the adapter says its endpoint serves, because a decision endpoint
    // does not list itself: the reference provider's /models is the chat
    // catalogue and carries no `jev`.
    const known = (adapterFor(config.provider).knownModels ?? []).filter((id) => typeof id === 'string' && id.length > 0);
    answer.known = known;
    answer.models = known.slice();

    if (secret === undefined) {
      answer.source = known.length > 0 ? 'known' : 'none';
      answer.error = 'no API key: only the ids the adapter knows are listed';
      return send(res, 200, answer);
    }

    try {
      const listed = await listModels({ provider: config.provider, baseURL: config.baseURL, apiKey: secret });
      const ids = listed.map((entry) => entry.id).filter((id) => typeof id === 'string' && id.length > 0);
      // Known first, so the models this endpoint is for sit at the top of a
      // selector that a chat provider's catalogue would otherwise bury.
      answer.models = [...new Set([...known, ...ids.sort()])];
      if (answer.models.length === 0) {
        answer.source = 'empty';
        answer.error = 'the provider listed no models; keep the current id or type one';
      }
    } catch (error) {
      answer.source = answer.models.length > 0 ? 'known' : 'error';
      answer.error = String(error?.message ?? error).slice(0, 200);
    }

    answer.cached = false;
    cache = { at: Date.now(), key, value: answer };
    return send(res, 200, answer);
  };
}

/** Clear the route cache (tests only). */
export function resetRouteCache() {
  cache = { at: 0, key: '', value: undefined };
}
