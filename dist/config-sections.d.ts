/**
 * Schema sections used by the Host Config.
 *
 * Kept out of config.ts so the main schema file stays under the source length
 * ceiling while the defaults still come from one place.
 */
import z from '@deepseek-ai/schemastery';
/**
 * Build the master gate switches section.
 *
 * @returns schema section for `gates`.
 */
export declare function buildGatesSection(): z<Schemastery.ObjectS<NoInfer<{
    enabled: z<boolean, boolean, "volatile-defined">;
    runInSubagents: z<boolean, boolean, "volatile-defined">;
}>>, Schemastery.ObjectT<NoInfer<{
    enabled: z<boolean, boolean, "volatile-defined">;
    runInSubagents: z<boolean, boolean, "volatile-defined">;
}>>, "plain">;
/**
 * Build the skill fit gate section.
 *
 * @param defaults - probability and catalog defaults shared with tool fit.
 * @returns schema section for `skillFit`.
 */
export declare function buildSkillFitSection(defaults: {
    fitAbove: number;
    maxSkills: number;
    maxCatalogChars: number;
}): z<Schemastery.ObjectS<NoInfer<{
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
/**
 * Build the clean fetch provider section.
 *
 * @returns schema section for `cleanFetch`.
 */
export declare function buildCleanFetchSection(): z<Schemastery.ObjectS<NoInfer<{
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
/**
 * Build the web search providers section.
 *
 * Only the two built-in enable switches are volatile. Custom provider entries
 * and non-switch overrides live in the JSON overlay selected by `file`.
 *
 * @returns schema section for `webSearch`.
 */
export declare function buildWebSearchSection(): z<Schemastery.ObjectS<NoInfer<{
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
