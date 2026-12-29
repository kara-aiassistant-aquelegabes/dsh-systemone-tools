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
 * Build the Exa web search provider section.
 *
 * @returns schema section for `webSearchExa`.
 */
export declare function buildWebSearchExaSection(): z<Schemastery.ObjectS<NoInfer<{
    enabled: z<boolean, boolean, "volatile-defined">;
    apiKeyEnv: z<string, string, "defined">;
    baseURL: z<string, string, "defined">;
    searchType: z<"lite" | "auto" | "deep-lite" | "deep", "lite" | "auto" | "deep-lite" | "deep", "defined">;
    includeText: z<boolean, boolean, "defined">;
    includeTextMaxChars: z<number, number, "defined">;
    timeoutMs: z<number, number, "defined">;
    maxResponseBytes: z<number, number, "defined">;
}>>, Schemastery.ObjectT<NoInfer<{
    enabled: z<boolean, boolean, "volatile-defined">;
    apiKeyEnv: z<string, string, "defined">;
    baseURL: z<string, string, "defined">;
    searchType: z<"lite" | "auto" | "deep-lite" | "deep", "lite" | "auto" | "deep-lite" | "deep", "defined">;
    includeText: z<boolean, boolean, "defined">;
    includeTextMaxChars: z<number, number, "defined">;
    timeoutMs: z<number, number, "defined">;
    maxResponseBytes: z<number, number, "defined">;
}>>, "plain">;
