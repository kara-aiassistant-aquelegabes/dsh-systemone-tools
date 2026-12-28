/**
 * Typed loader for config.json.
 *
 * config.json holds immutable constants that users do not manage at runtime.
 * The file is read once, validated, and frozen so a bad edit fails at import
 * time instead of surfacing halfway through a request.
 */
import fs from 'node:fs';
/** Fail with the full config path so a bad edit names the offending key. */
function fail(path, expectation) {
    throw new Error(`config.json: ${path} must be ${expectation}`);
}
/** Read one nested object and fail when the key is missing or not an object. */
function objectAt(record, key) {
    const value = record[key];
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        fail(key, 'an object');
    }
    return value;
}
/** Require a positive integer at one nested config path. */
function positiveInteger(record, key, path) {
    const value = record[key];
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
        fail(`${path}${key}`, 'a positive integer');
    }
    return value;
}
/** Validate the parsed JSON document once at startup. */
function parseConfig(raw) {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
        throw new Error('config.json must be an object');
    }
    const root = raw;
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
export const tunables = parseConfig(JSON.parse(fs.readFileSync(new URL('../config.json', import.meta.url), 'utf8')));
