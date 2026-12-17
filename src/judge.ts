/**
 * Shared judgement path for gates and on-demand tools.
 *
 * Applies the privacy guard, the verdict cache, the circuit breaker, the
 * provider call and the audit log in one place. The gates and the on-demand
 * tools differ only in the state they pass.
 */
import { ask } from './ask.js';
import { tunables } from './config-loader.js';
import { privateMarker } from './guard.js';
import { logDirOf, makeRecorder, stateHash } from './log.js';
import { clip } from './state.js';
import type { AnswerMap, ConfigShape, JudgeOutcome, PluginContext, Questions } from './types.js';

interface BreakerState {
  failures: number;
  openUntil: number;
}

interface CachedVerdict {
  at: number;
  answers: AnswerMap;
  model: string | undefined;
}

/** Breaker state per judged tool. */
const breakers = new Map<string, BreakerState>();

/** Short-lived verdict cache. */
const verdicts = new Map<string, CachedVerdict>();

/** Judge callable produced by `createJudge`. */
export interface JudgeFn {
  (
    tool: string,
    state: string,
    questions: Questions,
    signal?: AbortSignal,
    overrides?: { model?: string },
  ): Promise<JudgeOutcome>;
}

/** Cache key of one judgement. */
function verdictKey(tool: string, model: string, hash: string): string {
  return `${tool}\u0000${model}\u0000${hash}`;
}

/**
 * Read a fresh cached verdict when the TTL allows reuse.
 *
 * The provider is deterministic for a yes/no and moves about 0.11 on a score
 * (measured 2026-12-06), so judging the same state twice pays twice and can
 * flip a decision for no new information. The key carries the tool, the model
 * and the state hash; the audit log records a `cache` hit, never a silent one.
 *
 * @param tool - judged tool key.
 * @param model - model id.
 * @param hash - state hash.
 * @param ttlMs - cache lifetime, zero disables it.
 * @returns cached verdict or undefined.
 */
function readCachedVerdict(
  tool: string,
  model: string,
  hash: string,
  ttlMs: number,
): CachedVerdict | undefined {
  if (!(ttlMs > 0)) return undefined;
  const key = verdictKey(tool, model, hash);
  const hit = verdicts.get(key);
  if (hit === undefined) return undefined;
  if (Date.now() - hit.at >= ttlMs) {
    verdicts.delete(key);
    return undefined;
  }
  return hit;
}

/**
 * Store one answered verdict in the bounded cache.
 *
 * @param tool - judged tool key.
 * @param model - model id.
 * @param hash - state hash.
 * @param answers - provider answers.
 * @param answeredAs - model reported by the provider.
 * @param ttlMs - cache lifetime, zero disables it.
 */
function rememberVerdict(
  tool: string,
  model: string,
  hash: string,
  answers: AnswerMap | undefined,
  answeredAs: string | undefined,
  ttlMs: number,
): void {
  if (!(ttlMs > 0) || answers === undefined) return;
  verdicts.set(verdictKey(tool, model, hash), { at: Date.now(), answers, model: answeredAs });
  if (verdicts.size > tunables.verdictCache.maxEntries) {
    const first = verdicts.keys().next().value;
    if (first !== undefined) verdicts.delete(first);
  }
}

/** Clear the verdict cache (tests only). */
export function resetJudgeCache(): void {
  verdicts.clear();
}

/**
 * Resolve the provider key from the credential store, then the environment.
 *
 * @param ctx - plugin context with an optional credentials service.
 * @param envName - credential or environment variable name.
 * @returns key value or undefined.
 */
export async function resolveKey(ctx: PluginContext, envName: string): Promise<string | undefined> {
  try {
    const credentials = ctx.get?.('credentials') as
      | { resolve?: (name: string) => Promise<{ value?: string } | undefined> }
      | undefined;
    const resolved = await credentials?.resolve?.(envName);
    if (typeof resolved?.value === 'string' && resolved.value.length > 0) return resolved.value;
  } catch (error) {
    ctx
      .logger?.('systemone-tools')
      ?.warn?.(`credential lookup failed: ${error instanceof Error ? error.message : String(error)}`);
  }
  const fromEnv = process.env[envName];
  return typeof fromEnv === 'string' && fromEnv.length > 0 ? fromEnv : undefined;
}

/**
 * Create the judge closure for one plugin mount.
 *
 * @param ctx - plugin context.
 * @param configOf - effective configuration reader.
 * @returns judge function shared by the gates and the on-demand tools.
 */
export function createJudge(ctx: PluginContext, configOf: () => ConfigShape): JudgeFn {
  /** Judge one state for one tool, recording the outcome. */
  async function judge(
    tool: string,
    state: string,
    questions: Questions,
    signal?: AbortSignal,
    overrides: { model?: string } = {},
  ): Promise<JudgeOutcome> {
    const config = configOf();
    const record = makeRecorder(logDirOf(config), config.log?.enabled !== false);
    const marker = config.privacy?.guard === false ? undefined : privateMarker(state, config.privacy?.markers ?? []);
    if (marker !== undefined) {
      record({ kind: 'call', tool, action: 'skip', reason: 'private-marker', marker });
      return { skipped: 'private', marker };
    }
    const breaker = breakers.get(tool) ?? { failures: 0, openUntil: 0 };
    if (Date.now() < breaker.openUntil) {
      record({ kind: 'call', tool, action: 'skip', reason: 'circuit-open' });
      return { skipped: 'circuit' };
    }
    // A section may name its own model; the gates never do, so they keep the
    // global one and the branch costs them nothing.
    const model =
      typeof overrides.model === 'string' && overrides.model.length > 0 ? overrides.model : config.model;
    const hash = stateHash(state);
    const ttlMs = typeof config.cache?.ttlMs === 'number' ? config.cache.ttlMs : 0;
    const fresh = readCachedVerdict(tool, model, hash, ttlMs);
    if (fresh !== undefined) {
      record({ kind: 'call', tool, action: 'cache', model, stateHash: hash, chars: state.length });
      return { answers: fresh.answers, model: fresh.model };
    }
    const apiKey = await resolveKey(ctx, config.apiKeyEnv);
    if (apiKey === undefined) {
      record({ kind: 'call', tool, action: 'skip', reason: 'no-key' });
      return { skipped: 'no-key' };
    }
    const started = Date.now();
    try {
      const payload = await ask({
        provider: config.provider,
        baseURL: config.baseURL,
        jsonMode: config.jsonMode,
        apiKey,
        model,
        timeoutMs: config.timeoutMs,
        state,
        questions,
        signal,
      });
      breakers.set(tool, { failures: 0, openUntil: 0 });
      const answeredAs = payload.model ?? model;
      rememberVerdict(tool, model, hash, payload.answers, answeredAs, ttlMs);
      record({
        kind: 'call',
        tool,
        action: 'answered',
        model: answeredAs,
        stateHash: hash,
        chars: state.length,
        ms: Date.now() - started,
        usage: payload.usage,
        answers: payload.answers,
      });
      return { answers: payload.answers, model: answeredAs };
    } catch (error) {
      const nextBreaker: BreakerState = {
        failures: breaker.failures + 1,
        openUntil:
          breaker.failures + 1 >= tunables.circuitBreaker.failures
            ? Date.now() + tunables.circuitBreaker.parkMs
            : breaker.openUntil,
      };
      breakers.set(tool, nextBreaker);
      const message = error instanceof Error ? error.message : String(error);
      record({
        kind: 'call',
        tool,
        action: 'error',
        reason: clip(message, 200),
        stateHash: hash,
        ms: Date.now() - started,
      });
      return { failed: message };
    }
  }
  return judge;
}
