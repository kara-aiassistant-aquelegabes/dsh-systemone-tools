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
