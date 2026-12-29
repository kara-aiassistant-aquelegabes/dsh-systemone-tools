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
/**
 * Build the clean fetch provider section.
 *
 * @returns schema section for `cleanFetch`.
 */
export function buildCleanFetchSection() {
    return z
        .object({
        enabled: z
            .boolean()
            .default(false)
            .description('Registers the clean HTTP fetch provider as usable. It removes advertising, newsletter and app-promotion blocks from HTML before the page reaches the model, and applies its character cap after cleaning. Off by default so deployments that did not ask for it keep the stock provider choice. To use it, point web.fetchProvider at systemone-clean-http.')
            .volatile(),
        maxResponseBytes: z.number().min(1000).max(50_000_000).default(5_000_000).description('Maximum response body size in bytes before the fetch is refused.'),
        maxBodyChars: z.number().min(1000).max(1_000_000).default(100_000).description('Maximum decoded characters kept after cleaning.'),
        timeoutMs: z.number().min(500).max(120_000).default(30_000).description('Wall-clock limit for one fetch.'),
        maxRedirects: z.number().min(0).max(20).default(5).description('Same-origin redirect hops followed before giving up.'),
        userAgent: z.string().default('deepseek-harness/0.0.1 (+https://github.com/deepseek-ai)').description('User-Agent header sent on every request.'),
    })
        .description('Clean HTTP fetch provider.');
}
/**
 * Build the Exa web search provider section.
 *
 * @returns schema section for `webSearchExa`.
 */
export function buildWebSearchExaSection() {
    return z
        .object({
        enabled: z
            .boolean()
            .default(false)
            .description('Registers the Exa web search provider as usable. It searches the public web through the Exa index and can incur Exa charges. Off by default so deployments that did not ask for it keep the stock provider choice. To use it, point web.searchProvider at systemone-exa.')
            .volatile(),
        apiKeyEnv: z
            .string()
            .default('EXA_API_KEY')
            .description('Name of the environment variable (or of the credential in the host store) holding the Exa API key.'),
        baseURL: z
            .string()
            .default('https://api.exa.ai')
            .description('Exa API root. HTTPS only; the provider appends /search.'),
        searchType: z
            .union([z.const('lite'), z.const('auto'), z.const('deep-lite'), z.const('deep')])
            .default('lite')
            .description('Exa search type sent with each request. Lite is the low-cost type that serves the free starter credits.'),
        includeText: z
            .boolean()
            .default(false)
            .description('Also request each result page text and return it as the source summary, bounded by includeTextMaxChars.'),
        includeTextMaxChars: z.number().min(500).max(20_000).default(4000).description('Maximum characters of page text requested per result when includeText is on.'),
        timeoutMs: z.number().min(1000).max(120_000).default(15_000).description('Wall-clock limit for one search request.'),
        maxResponseBytes: z.number().min(1000).max(20_000_000).default(2_000_000).description('Maximum response body size in bytes before the search is refused.'),
    })
        .description('Exa web search provider.');
}
