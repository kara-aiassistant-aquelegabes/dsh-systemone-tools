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
/** Immutable runtime constants validated once at module load. */
export declare const tunables: Tunables;
