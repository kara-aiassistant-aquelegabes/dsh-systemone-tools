/**
 * Typed loader for config.json.
 *
 * config.json holds immutable constants that users do not manage at runtime.
 * The file is read once, validated, and frozen so a bad edit fails at import
 * time instead of surfacing halfway through a request.
 */
import fs from 'node:fs';

export interface ToolFitLimits {
  readonly toolsPerCall: number;
  readonly maxDescriptionChars: number;
  readonly maxRequestChars: number;
}

export interface SkillFitLimits {
  readonly skillsPerCall: number;
  readonly maxDescriptionChars: number;
  readonly maxRequestChars: number;
}

export interface InjectionLimits {
  readonly maxScanChars: number;
}

export interface InjectionLogLimits {
  readonly windowDays: number;
  readonly maxEvents: number;
  readonly maxReturned: number;
  readonly maxBytesPerFile: number;
  readonly maxExcerptChars: number;
  readonly maxExcerptsPerEvent: number;
}

export interface CircuitBreakerLimits {
  readonly failures: number;
  readonly parkMs: number;
}

export interface VerdictCacheLimits {
  readonly maxEntries: number;
}

export interface LiveConfigLimits {
  readonly ttlMs: number;
}

export interface ModelsRouteLimits {
  readonly ttlMs: number;
  readonly providerTimeoutMs: number;
}

export interface PluginAuditLimits {
  readonly maxFileBytes: number;
  readonly maxFiles: number;
  readonly maxEvidencePerPlugin: number;
  readonly maxPlugins: number;
  readonly maxSnippetChars: number;
}

export interface RateLimitLimits {
  readonly windowMs: number;
  readonly maxSessions: number;
  readonly defaultPerMinute: number;
}

export interface Tunables {
  readonly toolFit: ToolFitLimits;
  readonly skillFit: SkillFitLimits;
  readonly injection: InjectionLimits;
  readonly injectionLog: InjectionLogLimits;
  readonly circuitBreaker: CircuitBreakerLimits;
  readonly verdictCache: VerdictCacheLimits;
  readonly liveConfig: LiveConfigLimits;
  readonly modelsRoute: ModelsRouteLimits;
  readonly rateLimit: RateLimitLimits;
  readonly pluginAudit: PluginAuditLimits;
  readonly eventTail: number;
  readonly sessionMapMaxEntries: number;
}

type UnknownRecord = Record<string, unknown>;

/** Fail with the full config path so a bad edit names the offending key. */
function fail(path: string, expectation: string): never {
  throw new Error(`config.json: ${path} must be ${expectation}`);
}

/** Read one nested object and fail when the key is missing or not an object. */
function objectAt(record: UnknownRecord, key: string): UnknownRecord {
  const value = record[key];
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    fail(key, 'an object');
  }
  return value as UnknownRecord;
}

/** Require a positive integer at one nested config path. */
function positiveInteger(record: UnknownRecord, key: string, path: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    fail(`${path}${key}`, 'a positive integer');
  }
  return value;
}

/** Validate the parsed JSON document once at startup. */
function parseConfig(raw: unknown): Tunables {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('config.json must be an object');
  }
  const root = raw as UnknownRecord;
  const toolFit = objectAt(root, 'toolFit');
  const skillFit = objectAt(root, 'skillFit');
  const injection = objectAt(root, 'injection');
  const injectionLog = objectAt(root, 'injectionLog');
  const circuitBreaker = objectAt(root, 'circuitBreaker');
  const verdictCache = objectAt(root, 'verdictCache');
  const liveConfig = objectAt(root, 'liveConfig');
  const modelsRoute = objectAt(root, 'modelsRoute');
  const rateLimit = objectAt(root, 'rateLimit');
  const pluginAudit = objectAt(root, 'pluginAudit');

  return Object.freeze({
    toolFit: Object.freeze({
      toolsPerCall: positiveInteger(toolFit, 'toolsPerCall', 'toolFit.'),
      maxDescriptionChars: positiveInteger(toolFit, 'maxDescriptionChars', 'toolFit.'),
      maxRequestChars: positiveInteger(toolFit, 'maxRequestChars', 'toolFit.'),
    }),
    skillFit: Object.freeze({
      skillsPerCall: positiveInteger(skillFit, 'skillsPerCall', 'skillFit.'),
      maxDescriptionChars: positiveInteger(skillFit, 'maxDescriptionChars', 'skillFit.'),
      maxRequestChars: positiveInteger(skillFit, 'maxRequestChars', 'skillFit.'),
    }),
    injection: Object.freeze({
      maxScanChars: positiveInteger(injection, 'maxScanChars', 'injection.'),
    }),
    injectionLog: Object.freeze({
      windowDays: positiveInteger(injectionLog, 'windowDays', 'injectionLog.'),
      maxEvents: positiveInteger(injectionLog, 'maxEvents', 'injectionLog.'),
      maxReturned: positiveInteger(injectionLog, 'maxReturned', 'injectionLog.'),
      maxBytesPerFile: positiveInteger(injectionLog, 'maxBytesPerFile', 'injectionLog.'),
      maxExcerptChars: positiveInteger(injectionLog, 'maxExcerptChars', 'injectionLog.'),
      maxExcerptsPerEvent: positiveInteger(injectionLog, 'maxExcerptsPerEvent', 'injectionLog.'),
    }),
    circuitBreaker: Object.freeze({
      failures: positiveInteger(circuitBreaker, 'failures', 'circuitBreaker.'),
      parkMs: positiveInteger(circuitBreaker, 'parkMs', 'circuitBreaker.'),
    }),
    verdictCache: Object.freeze({
      maxEntries: positiveInteger(verdictCache, 'maxEntries', 'verdictCache.'),
    }),
    liveConfig: Object.freeze({
      ttlMs: positiveInteger(liveConfig, 'ttlMs', 'liveConfig.'),
    }),
    modelsRoute: Object.freeze({
      ttlMs: positiveInteger(modelsRoute, 'ttlMs', 'modelsRoute.'),
      providerTimeoutMs: positiveInteger(modelsRoute, 'providerTimeoutMs', 'modelsRoute.'),
    }),
    rateLimit: Object.freeze({
      windowMs: positiveInteger(rateLimit, 'windowMs', 'rateLimit.'),
      maxSessions: positiveInteger(rateLimit, 'maxSessions', 'rateLimit.'),
      defaultPerMinute: positiveInteger(rateLimit, 'defaultPerMinute', 'rateLimit.'),
    }),
    pluginAudit: Object.freeze({
      maxFileBytes: positiveInteger(pluginAudit, 'maxFileBytes', 'pluginAudit.'),
      maxFiles: positiveInteger(pluginAudit, 'maxFiles', 'pluginAudit.'),
      maxEvidencePerPlugin: positiveInteger(pluginAudit, 'maxEvidencePerPlugin', 'pluginAudit.'),
      maxPlugins: positiveInteger(pluginAudit, 'maxPlugins', 'pluginAudit.'),
      maxSnippetChars: positiveInteger(pluginAudit, 'maxSnippetChars', 'pluginAudit.'),
    }),
    eventTail: positiveInteger(root, 'eventTail', ''),
    sessionMapMaxEntries: positiveInteger(root, 'sessionMapMaxEntries', ''),
  });
}

/** Immutable runtime constants validated once at module load. */
export const tunables: Tunables = parseConfig(
  JSON.parse(fs.readFileSync(new URL('../config.json', import.meta.url), 'utf8')) as unknown,
);
