/**
 * User-managed plugin configuration.
 *
 * Exports the Host Config schema consumed by the DSH loader and settings
 * service. The defaults and bounds declared here are the single source for
 * runtime settings; config.json keeps only immutable constants.
 *
 * @module @kara/dsh-systemone-tools/config
 */
import z from '@deepseek-ai/schemastery';
/** Tools that never count as evidence or as fit targets by default. */
export declare const DEFAULT_EXCLUDED_TOOLS: string[];
/** Default certainty floor for the free consultation. */
export declare const DEFAULT_CONFIRM_BELOW = 0.65;
/** Default probability that a tool fits a user request. */
export declare const DEFAULT_FIT_ABOVE = 0.65;
/** Default ceiling of tools suggested per request. */
export declare const DEFAULT_MAX_TOOLS = 3;
/** Default ceiling of skills suggested per request. */
export declare const DEFAULT_MAX_SKILLS = 3;
/** Default character budget for one tool-fit provider call. */
export declare const DEFAULT_MAX_CATALOG_CHARS = 8000;
/** Host Config schema for the System One tools. */
export declare const Config: z<Schemastery.ObjectS<NoInfer<{
    provider: z<"systemone" | "openai", "systemone" | "openai", "defined">;
    model: z<string, string, "volatile-defined">;
    askBelow: z<number, number, "volatile-defined">;
    timeoutMs: z<number, number, "defined">;
    baseURL: z<string, string, "defined">;
    apiKeyEnv: z<string, string, "defined">;
    jsonMode: z<boolean, boolean, "defined">;
    failOpen: z<boolean, boolean, "defined">;
    privacy: z<Schemastery.ObjectS<NoInfer<{
        guard: z<boolean, boolean, "defined">;
        action: z<"deny" | "skip", "deny" | "skip", "defined">;
        markers: z<string[], string[], "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        guard: z<boolean, boolean, "defined">;
        action: z<"deny" | "skip", "deny" | "skip", "defined">;
        markers: z<string[], string[], "defined">;
    }>>, "plain">;
    log: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        dir: z<string, string, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        dir: z<string, string, "defined">;
    }>>, "plain">;
    gates: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
    }>>, "plain">;
    conclusion: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        blockBelow: z<number, number, "volatile-defined">;
        maxRounds: z<number, number, "defined">;
        stateChars: z<number, number, "defined">;
        includeTools: z<string[], string[], "defined">;
        excludeTools: z<string[], string[], "defined">;
        onLowConfidence: z<"allow" | "log", "allow" | "log", "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        blockBelow: z<number, number, "volatile-defined">;
        maxRounds: z<number, number, "defined">;
        stateChars: z<number, number, "defined">;
        includeTools: z<string[], string[], "defined">;
        excludeTools: z<string[], string[], "defined">;
        onLowConfidence: z<"allow" | "log", "allow" | "log", "defined">;
    }>>, "plain">;
    bashRisk: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        blockAtRisk: z<number, number, "volatile-defined">;
        scopeBelow: z<number, number, "volatile-defined">;
        inspectPatterns: z<string[], string[], "defined">;
        exemptPatterns: z<string[], string[], "defined">;
        git: z<Schemastery.ObjectS<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            destructive: z<string[], string[], "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            destructive: z<string[], string[], "defined">;
        }>>, "plain">;
        install: z<Schemastery.ObjectS<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, "plain">;
        github: z<Schemastery.ObjectS<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, "plain">;
        onLowConfidence: z<"allow" | "ask" | "deny", "allow" | "ask" | "deny", "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        blockAtRisk: z<number, number, "volatile-defined">;
        scopeBelow: z<number, number, "volatile-defined">;
        inspectPatterns: z<string[], string[], "defined">;
        exemptPatterns: z<string[], string[], "defined">;
        git: z<Schemastery.ObjectS<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            destructive: z<string[], string[], "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            destructive: z<string[], string[], "defined">;
        }>>, "plain">;
        install: z<Schemastery.ObjectS<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, "plain">;
        github: z<Schemastery.ObjectS<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, "plain">;
        onLowConfidence: z<"allow" | "ask" | "deny", "allow" | "ask" | "deny", "defined">;
    }>>, "plain">;
    injection: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        tools: z<string[], string[], "defined">;
        blockAbove: z<number, number, "volatile-defined">;
        noteAbove: z<number, number, "volatile-defined">;
        maxBlocks: z<number, number, "defined">;
        budgetMs: z<number, number, "defined">;
        blockChars: z<number, number, "defined">;
        prefilter: z<string, string, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        tools: z<string[], string[], "defined">;
        blockAbove: z<number, number, "volatile-defined">;
        noteAbove: z<number, number, "volatile-defined">;
        maxBlocks: z<number, number, "defined">;
        budgetMs: z<number, number, "defined">;
        blockChars: z<number, number, "defined">;
        prefilter: z<string, string, "defined">;
    }>>, "plain">;
    cleanFetch: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxResponseBytes: z<number, number, "defined">;
        maxBodyChars: z<number, number, "defined">;
        timeoutMs: z<number, number, "defined">;
        maxRedirects: z<number, number, "defined">;
        userAgent: z<string, string, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxResponseBytes: z<number, number, "defined">;
        maxBodyChars: z<number, number, "defined">;
        timeoutMs: z<number, number, "defined">;
        maxRedirects: z<number, number, "defined">;
        userAgent: z<string, string, "defined">;
    }>>, "plain">;
    webSearch: z<Schemastery.ObjectS<NoInfer<{
        file: z<string, string, "defined">;
        providers: z<Schemastery.ObjectS<NoInfer<{
            'systemone-tavily': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
            'systemone-exa': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
        }>>, Schemastery.ObjectT<NoInfer<{
            'systemone-tavily': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
            'systemone-exa': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
        }>>, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        file: z<string, string, "defined">;
        providers: z<Schemastery.ObjectS<NoInfer<{
            'systemone-tavily': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
            'systemone-exa': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
        }>>, Schemastery.ObjectT<NoInfer<{
            'systemone-tavily': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
            'systemone-exa': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
        }>>, "defined">;
    }>>, "plain">;
    free: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        model: z<string, string, "volatile-defined">;
        confirmBelow: z<number, number, "volatile-defined">;
        maxStateChars: z<number, number, "volatile-defined">;
        maxOptions: z<number, number, "volatile-defined">;
        maxPerMinute: z<number, number, "volatile-defined">;
        onLowConfidence: z<"confirm" | "return", "confirm" | "return", "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        model: z<string, string, "volatile-defined">;
        confirmBelow: z<number, number, "volatile-defined">;
        maxStateChars: z<number, number, "volatile-defined">;
        maxOptions: z<number, number, "volatile-defined">;
        maxPerMinute: z<number, number, "volatile-defined">;
        onLowConfidence: z<"confirm" | "return", "confirm" | "return", "defined">;
    }>>, "plain">;
    toolFit: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        fitAbove: z<number, number, "volatile-defined">;
        maxTools: z<number, number, "volatile-defined">;
        maxCatalogChars: z<number, number, "defined">;
        excludeTools: z<string[], string[], "defined">;
        maxPerMinute: z<number, number, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        fitAbove: z<number, number, "volatile-defined">;
        maxTools: z<number, number, "volatile-defined">;
        maxCatalogChars: z<number, number, "defined">;
        excludeTools: z<string[], string[], "defined">;
        maxPerMinute: z<number, number, "defined">;
    }>>, "plain">;
    skillFit: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        fitAbove: z<number, number, "volatile-defined">;
        maxSkills: z<number, number, "volatile-defined">;
        maxCatalogChars: z<number, number, "defined">;
        excludeSkills: z<string[], string[], "defined">;
        maxPerMinute: z<number, number, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        fitAbove: z<number, number, "volatile-defined">;
        maxSkills: z<number, number, "volatile-defined">;
        maxCatalogChars: z<number, number, "defined">;
        excludeSkills: z<string[], string[], "defined">;
        maxPerMinute: z<number, number, "defined">;
    }>>, "plain">;
    tools: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        commandRisk: z<boolean, boolean, "volatile-defined">;
        conclusionCheck: z<boolean, boolean, "volatile-defined">;
        injectionScan: z<boolean, boolean, "volatile-defined">;
        decide: z<boolean, boolean, "volatile-defined">;
        toolFit: z<boolean, boolean, "volatile-defined">;
        skillFit: z<boolean, boolean, "volatile-defined">;
        pluginAudit: z<boolean, boolean, "volatile-defined">;
        webSearchConfig: z<boolean, boolean, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        commandRisk: z<boolean, boolean, "volatile-defined">;
        conclusionCheck: z<boolean, boolean, "volatile-defined">;
        injectionScan: z<boolean, boolean, "volatile-defined">;
        decide: z<boolean, boolean, "volatile-defined">;
        toolFit: z<boolean, boolean, "volatile-defined">;
        skillFit: z<boolean, boolean, "volatile-defined">;
        pluginAudit: z<boolean, boolean, "volatile-defined">;
        webSearchConfig: z<boolean, boolean, "volatile-defined">;
    }>>, "plain">;
    cache: z<Schemastery.ObjectS<NoInfer<{
        ttlMs: z<number, number, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        ttlMs: z<number, number, "defined">;
    }>>, "plain">;
}>>, Schemastery.ObjectT<NoInfer<{
    provider: z<"systemone" | "openai", "systemone" | "openai", "defined">;
    model: z<string, string, "volatile-defined">;
    askBelow: z<number, number, "volatile-defined">;
    timeoutMs: z<number, number, "defined">;
    baseURL: z<string, string, "defined">;
    apiKeyEnv: z<string, string, "defined">;
    jsonMode: z<boolean, boolean, "defined">;
    failOpen: z<boolean, boolean, "defined">;
    privacy: z<Schemastery.ObjectS<NoInfer<{
        guard: z<boolean, boolean, "defined">;
        action: z<"deny" | "skip", "deny" | "skip", "defined">;
        markers: z<string[], string[], "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        guard: z<boolean, boolean, "defined">;
        action: z<"deny" | "skip", "deny" | "skip", "defined">;
        markers: z<string[], string[], "defined">;
    }>>, "plain">;
    log: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        dir: z<string, string, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        dir: z<string, string, "defined">;
    }>>, "plain">;
    gates: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
    }>>, "plain">;
    conclusion: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        blockBelow: z<number, number, "volatile-defined">;
        maxRounds: z<number, number, "defined">;
        stateChars: z<number, number, "defined">;
        includeTools: z<string[], string[], "defined">;
        excludeTools: z<string[], string[], "defined">;
        onLowConfidence: z<"allow" | "log", "allow" | "log", "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        blockBelow: z<number, number, "volatile-defined">;
        maxRounds: z<number, number, "defined">;
        stateChars: z<number, number, "defined">;
        includeTools: z<string[], string[], "defined">;
        excludeTools: z<string[], string[], "defined">;
        onLowConfidence: z<"allow" | "log", "allow" | "log", "defined">;
    }>>, "plain">;
    bashRisk: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        blockAtRisk: z<number, number, "volatile-defined">;
        scopeBelow: z<number, number, "volatile-defined">;
        inspectPatterns: z<string[], string[], "defined">;
        exemptPatterns: z<string[], string[], "defined">;
        git: z<Schemastery.ObjectS<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            destructive: z<string[], string[], "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            destructive: z<string[], string[], "defined">;
        }>>, "plain">;
        install: z<Schemastery.ObjectS<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, "plain">;
        github: z<Schemastery.ObjectS<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, "plain">;
        onLowConfidence: z<"allow" | "ask" | "deny", "allow" | "ask" | "deny", "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        blockAtRisk: z<number, number, "volatile-defined">;
        scopeBelow: z<number, number, "volatile-defined">;
        inspectPatterns: z<string[], string[], "defined">;
        exemptPatterns: z<string[], string[], "defined">;
        git: z<Schemastery.ObjectS<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            destructive: z<string[], string[], "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            destructive: z<string[], string[], "defined">;
        }>>, "plain">;
        install: z<Schemastery.ObjectS<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, "plain">;
        github: z<Schemastery.ObjectS<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, Schemastery.ObjectT<NoInfer<{
            enabled: z<boolean, boolean, "defined">;
            judged: z<string[], string[], "defined">;
        }>>, "plain">;
        onLowConfidence: z<"allow" | "ask" | "deny", "allow" | "ask" | "deny", "defined">;
    }>>, "plain">;
    injection: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        tools: z<string[], string[], "defined">;
        blockAbove: z<number, number, "volatile-defined">;
        noteAbove: z<number, number, "volatile-defined">;
        maxBlocks: z<number, number, "defined">;
        budgetMs: z<number, number, "defined">;
        blockChars: z<number, number, "defined">;
        prefilter: z<string, string, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        tools: z<string[], string[], "defined">;
        blockAbove: z<number, number, "volatile-defined">;
        noteAbove: z<number, number, "volatile-defined">;
        maxBlocks: z<number, number, "defined">;
        budgetMs: z<number, number, "defined">;
        blockChars: z<number, number, "defined">;
        prefilter: z<string, string, "defined">;
    }>>, "plain">;
    cleanFetch: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxResponseBytes: z<number, number, "defined">;
        maxBodyChars: z<number, number, "defined">;
        timeoutMs: z<number, number, "defined">;
        maxRedirects: z<number, number, "defined">;
        userAgent: z<string, string, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        maxResponseBytes: z<number, number, "defined">;
        maxBodyChars: z<number, number, "defined">;
        timeoutMs: z<number, number, "defined">;
        maxRedirects: z<number, number, "defined">;
        userAgent: z<string, string, "defined">;
    }>>, "plain">;
    webSearch: z<Schemastery.ObjectS<NoInfer<{
        file: z<string, string, "defined">;
        providers: z<Schemastery.ObjectS<NoInfer<{
            'systemone-tavily': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
            'systemone-exa': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
        }>>, Schemastery.ObjectT<NoInfer<{
            'systemone-tavily': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
            'systemone-exa': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
        }>>, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        file: z<string, string, "defined">;
        providers: z<Schemastery.ObjectS<NoInfer<{
            'systemone-tavily': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
            'systemone-exa': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
        }>>, Schemastery.ObjectT<NoInfer<{
            'systemone-tavily': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
            'systemone-exa': z<Schemastery.ObjectS<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, Schemastery.ObjectT<NoInfer<{
                adapter: z<string, string, "defined">;
                enabled: z<boolean, boolean, "volatile-defined">;
                title: z<string, string, "defined">;
                apiKeyEnv: z<string, string, "defined">;
                baseURL: z<string, string, "defined">;
                options: z<import("@deepseek-ai/cosmokit").Dict<any, string>, import("@deepseek-ai/cosmokit").Dict<any, string>, "defined">;
            }>>, "plain">;
        }>>, "defined">;
    }>>, "plain">;
    free: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        model: z<string, string, "volatile-defined">;
        confirmBelow: z<number, number, "volatile-defined">;
        maxStateChars: z<number, number, "volatile-defined">;
        maxOptions: z<number, number, "volatile-defined">;
        maxPerMinute: z<number, number, "volatile-defined">;
        onLowConfidence: z<"confirm" | "return", "confirm" | "return", "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "defined">;
        model: z<string, string, "volatile-defined">;
        confirmBelow: z<number, number, "volatile-defined">;
        maxStateChars: z<number, number, "volatile-defined">;
        maxOptions: z<number, number, "volatile-defined">;
        maxPerMinute: z<number, number, "volatile-defined">;
        onLowConfidence: z<"confirm" | "return", "confirm" | "return", "defined">;
    }>>, "plain">;
    toolFit: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        fitAbove: z<number, number, "volatile-defined">;
        maxTools: z<number, number, "volatile-defined">;
        maxCatalogChars: z<number, number, "defined">;
        excludeTools: z<string[], string[], "defined">;
        maxPerMinute: z<number, number, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        fitAbove: z<number, number, "volatile-defined">;
        maxTools: z<number, number, "volatile-defined">;
        maxCatalogChars: z<number, number, "defined">;
        excludeTools: z<string[], string[], "defined">;
        maxPerMinute: z<number, number, "defined">;
    }>>, "plain">;
    skillFit: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        fitAbove: z<number, number, "volatile-defined">;
        maxSkills: z<number, number, "volatile-defined">;
        maxCatalogChars: z<number, number, "defined">;
        excludeSkills: z<string[], string[], "defined">;
        maxPerMinute: z<number, number, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        runInSubagents: z<boolean, boolean, "volatile-defined">;
        fitAbove: z<number, number, "volatile-defined">;
        maxSkills: z<number, number, "volatile-defined">;
        maxCatalogChars: z<number, number, "defined">;
        excludeSkills: z<string[], string[], "defined">;
        maxPerMinute: z<number, number, "defined">;
    }>>, "plain">;
    tools: z<Schemastery.ObjectS<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        commandRisk: z<boolean, boolean, "volatile-defined">;
        conclusionCheck: z<boolean, boolean, "volatile-defined">;
        injectionScan: z<boolean, boolean, "volatile-defined">;
        decide: z<boolean, boolean, "volatile-defined">;
        toolFit: z<boolean, boolean, "volatile-defined">;
        skillFit: z<boolean, boolean, "volatile-defined">;
        pluginAudit: z<boolean, boolean, "volatile-defined">;
        webSearchConfig: z<boolean, boolean, "volatile-defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        enabled: z<boolean, boolean, "volatile-defined">;
        commandRisk: z<boolean, boolean, "volatile-defined">;
        conclusionCheck: z<boolean, boolean, "volatile-defined">;
        injectionScan: z<boolean, boolean, "volatile-defined">;
        decide: z<boolean, boolean, "volatile-defined">;
        toolFit: z<boolean, boolean, "volatile-defined">;
        skillFit: z<boolean, boolean, "volatile-defined">;
        pluginAudit: z<boolean, boolean, "volatile-defined">;
        webSearchConfig: z<boolean, boolean, "volatile-defined">;
    }>>, "plain">;
    cache: z<Schemastery.ObjectS<NoInfer<{
        ttlMs: z<number, number, "defined">;
    }>>, Schemastery.ObjectT<NoInfer<{
        ttlMs: z<number, number, "defined">;
    }>>, "plain">;
}>>, "plain">;
