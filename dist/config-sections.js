/**
 * Schema sections used by the Host Config.
 *
 * Kept out of config.ts so the main schema file stays under the source length
 * ceiling while the defaults still come from one place.
 */
import z from '@deepseek-ai/schemastery';
import { WEB_SEARCH_PROVIDER_DEFAULTS } from './web-search/defaults.js';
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
 * Build the web search providers section.
 *
 * Only the two built-in enable switches are volatile. Custom provider entries
 * and non-switch overrides live in the JSON overlay selected by `file`.
 *
 * @returns schema section for `webSearch`.
 */
export function buildWebSearchSection() {
    const defaults = {};
    for (const [id, entry] of Object.entries(WEB_SEARCH_PROVIDER_DEFAULTS)) {
        defaults[id] = {
            adapter: entry.adapter,
            enabled: entry.enabled,
            title: entry.title,
            apiKeyEnv: entry.apiKeyEnv,
            baseURL: entry.baseURL,
            options: { ...entry.options },
        };
    }
    /** Build the schema of one built-in provider entry. */
    const providerEntry = () => z.object({
        adapter: z.string().default('').description('Search API adapter kind.'),
        enabled: z
            .boolean()
            .default(false)
            .description('Registers and serves this provider.')
            .volatile(),
        title: z.string().default('').description('Display name. Empty uses the adapter default title.'),
        apiKeyEnv: z
            .string()
            .default('')
            .description('Credential or environment variable name holding the API key. Empty uses the adapter default.'),
        baseURL: z.string().default('').description('Endpoint override. Empty uses the adapter default endpoint.'),
        options: z.dict(z.any()).default({}).description('Adapter-specific options; unknown keys are rejected.'),
    });
    return z
        .object({
        file: z
            .string()
            .default('')
            .description('JSON file holding custom providers and provider overrides managed by systemone_web_search_config. Empty uses $DSH_HOME/systemone/web-search.json.'),
        providers: z
            .object({
            'systemone-tavily': providerEntry(),
            'systemone-exa': providerEntry(),
        })
            .default(defaults)
            .description('Web search providers, built-in and custom, keyed by provider id.'),
    })
        .description('Web search providers registered with the web seam.');
}
