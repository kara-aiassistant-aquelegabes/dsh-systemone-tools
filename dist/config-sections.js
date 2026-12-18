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
export function buildGatesSection() {
    return z
        .object({
        enabled: z
            .boolean()
            .default(true)
            .description('Master switch for every automatic gate. Off, no gate runs and the fixed-question gate tools answer unavailable.')
            .volatile(),
        runInSubagents: z
            .boolean()
            .default(true)
            .description('Master switch for running automatic gates in subagent sessions. Off, every gate skips subagents; the on-demand tools stay available.')
            .volatile(),
    })
        .description('Master switches for the automatic gates.');
}
/**
 * Build the skill fit gate section.
 *
 * @param defaults - probability and catalog defaults shared with tool fit.
 * @returns schema section for `skillFit`.
 */
export function buildSkillFitSection(defaults) {
    return z
        .object({
        enabled: z
            .boolean()
            .default(true)
            .description('Suggests available skills that fit the user request before the model step.')
            .volatile(),
        runInSubagents: z
            .boolean()
            .default(true)
            .description('Runs the skill fit gate in subagent sessions. Off, it skips any agent whose session header marks it as a subagent; the on-demand tools stay available.')
            .volatile(),
        fitAbove: z
            .number()
            .min(0)
            .max(1)
            .step(0.01)
            .default(defaults.fitAbove)
            .description('Minimum probability that a skill fits the user request for it to be suggested.')
            .volatile(),
        maxSkills: z
            .number()
            .min(1)
            .max(10)
            .step(1)
            .default(defaults.maxSkills)
            .description('Ceiling of skills suggested per request, even when several cross the threshold.')
            .volatile(),
        maxCatalogChars: z
            .number()
            .min(1000)
            .max(40_000)
            .default(defaults.maxCatalogChars)
            .description('Character budget for the skill catalog sent in each decision call.'),
        excludeSkills: z
            .array(z.string())
            .default([])
            .description('Skills never suggested by the skill fit gate or tool.'),
        maxPerMinute: z
            .number()
            .min(1)
            .max(200)
            .default(20)
            .description('Ceiling of on-demand skill fit calls per minute per session.'),
    })
        .description('Skill fit gate: suggests available skills that fit the user request.');
}
