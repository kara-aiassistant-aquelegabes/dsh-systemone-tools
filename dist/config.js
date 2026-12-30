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
import { defaultBaseURL, defaultModel } from './ask.js';
import { buildCleanFetchSection, buildGatesSection, buildSkillFitSection, buildWebSearchSection } from './config-sections.js';
import * as bashRisk from './tools/bash-risk.js';
/** Tools that never count as evidence or as fit targets by default. */
export const DEFAULT_EXCLUDED_TOOLS = ['todo_write', 'ask_user_question'];
/** Default certainty floor for the free consultation. */
export const DEFAULT_CONFIRM_BELOW = 0.65;
/** Default probability that a tool fits a user request. */
export const DEFAULT_FIT_ABOVE = 0.65;
/** Default ceiling of tools suggested per request. */
export const DEFAULT_MAX_TOOLS = 3;
/** Default ceiling of skills suggested per request. */
export const DEFAULT_MAX_SKILLS = 3;
/** Default character budget for one tool-fit provider call. */
export const DEFAULT_MAX_CATALOG_CHARS = 8000;
/** Host Config schema for the System One tools. */
export const Config = z.object({
    provider: z
        .union([z.const('systemone'), z.const('openai')])
        .default('systemone')
        .description('How to talk to the provider: decision endpoint (systemone) or OpenAI-compatible chat (openai).'),
    model: z
        .string()
        .default(defaultModel('systemone'))
        .description('Decision model used by the gates. The Plugins form lists what the configured provider serves.')
        .volatile(),
    askBelow: z
        .number()
        .min(0)
        .max(1)
        .step(0.01)
        .default(0.65)
        .description('Below this certainty the gate does not decide on its own: it applies the section low-confidence action.')
        .volatile(),
    timeoutMs: z.number().min(500).max(30_000).default(8_000).description('Deadline for each call to the decision model.'),
    baseURL: z
        .string()
        .default('')
        .description('Provider endpoint. Empty uses the adapter default: ' +
        defaultBaseURL('systemone') +
        ' for systemone, ' +
        defaultBaseURL('openai') +
        ' for openai.'),
    apiKeyEnv: z
        .string()
        .default('DECISION_API_KEY')
        .description('Name of the environment variable (or of the credential in the host store) holding the provider key.'),
    jsonMode: z
        .boolean()
        .default(true)
        .description('Asks the openai adapter for response_format json_object. Turn it off on an API that rejects the field.'),
    failOpen: z.boolean().default(true).description('A provider failure lets the action through. Turning it off turns an error into a block.'),
    privacy: z
        .object({
        guard: z.boolean().default(true).description('Does not send state that carries a private data marker.'),
        action: z.union([z.const('skip'), z.const('deny')]).default('skip').description('What to do when the guard fires.'),
        markers: z
            .array(z.string())
            .default([])
            .description('Substrings that must never leave the process: file names, paths and private stores of your installation.'),
    })
        .description('Privacy guard.'),
    log: z
        .object({
        enabled: z.boolean().default(true).description('Records every verdict as JSONL.'),
        dir: z
            .string()
            .default('')
            .description('Audit log directory. Empty writes to systemone-logs inside the system temporary directory.'),
    })
        .description('Audit.'),
    gates: buildGatesSection(),
    conclusion: z
        .object({
        enabled: z.boolean().default(true).description('Checks whether the final message carries evidence.').volatile(),
        runInSubagents: z
            .boolean()
            .default(true)
            .description('Runs the conclusion checker in subagent sessions. Off, it skips any agent whose session header marks it as a subagent; the on-demand tools stay available.')
            .volatile(),
        blockBelow: z
            .number()
            .min(0)
            .max(1)
            .step(0.01)
            .default(0.5)
            .description('Minimum probability of "unsupported" before the turn goes back to the agent.')
            .volatile(),
        maxRounds: z.number().min(0).max(5).default(2).description('How many times the checker may send the same turn back.'),
        stateChars: z.number().min(1000).max(40_000).default(6_000).description('Character budget for the evidence sent.'),
        includeTools: z
            .array(z.string())
            .default(['*'])
            .description("Tools whose output counts as evidence; '*' means every tool except excludeTools."),
        excludeTools: z
            .array(z.string())
            .default([...DEFAULT_EXCLUDED_TOOLS])
            .description('Tools never counted as evidence, even when includeTools is *.'),
        onLowConfidence: z.union([z.const('log'), z.const('allow')]).default('log').description('Action when certainty falls below askBelow.'),
    })
        .description('Conclusion checker.'),
    bashRisk: z
        .object({
        enabled: z.boolean().default(true).description('Judges commands that write or delete before they run.').volatile(),
        runInSubagents: z
            .boolean()
            .default(true)
            .description('Runs the shell risk gate in subagent sessions. Off, it skips any agent whose session header marks it as a subagent; the on-demand tools stay available.')
            .volatile(),
        blockAtRisk: z
            .number()
            .min(0)
            .max(3)
            .step(0.1)
            .default(2)
            .description('Risk score from which the command is blocked.')
            .volatile(),
        scopeBelow: z
            .number()
            .min(0)
            .max(1)
            .step(0.01)
            .default(0.75)
            .description('Minimum scope for the command to count as what the user asked for.')
            .volatile(),
        inspectPatterns: z
            .array(z.string())
            .default(['rm ', 'mv ', 'dd if=', 'truncate', 'chmod -R', 'chown -R', 'git reset --hard', 'git clean', 'apt', 'docker', 'pkill', 'kill ', 'npm i -g', '>'])
            .description('Substrings that make a command be inspected.'),
        exemptPatterns: z.array(z.string()).default([]).description('Substrings that skip inspection. It weakens the gate.'),
        git: z
            .object({
            enabled: z
                .boolean()
                .default(true)
                .description('Exempts git commands from inspection, except the ones of the destructive subcommand. Turning it off goes back to judging by line substring.'),
            destructive: z
                .array(z.string())
                .default([...bashRisk.defaultDestructiveGit])
                .description('Case-insensitive substrings that keep a git command under judgement.'),
        })
            .description('Git handling. The default judges only what deletes history, not commit or push.'),
        install: z
            .object({
            enabled: z
                .boolean()
                .default(true)
                .description('Exempts install commands from inspection: pnpm, npm, yarn, bun install/add/ci/update and dsh plugin add|install|list. Turning it off judges them again.'),
            judged: z
                .array(z.string())
                .default([...bashRisk.defaultJudgedPackage])
                .description('Case-insensitive substrings that keep a package-manager command under judgement.'),
        })
            .description('Install handling. The default lets a build step run and keeps a publish under judgement.'),
        github: z
            .object({
            enabled: z
                .boolean()
                .default(true)
                .description('Exempts GitHub CLI (gh) commands from inspection, except the verbs that cannot be undone. gh is the tool the user names when they ask for GitHub work, so judging an issue, pull request or release action on scope refused a command the request stated. Turning it off judges it by line substring again.'),
            judged: z
                .array(z.string())
                .default([...bashRisk.defaultJudgedGh])
                .description('Verb phrases that keep a gh command under judgement. Matched against the first two words after gh, not the whole line.'),
        })
            .description('GitHub CLI handling. The default lets an issue, pull request or release flow run and keeps gh api and the deletions judged.'),
        onLowConfidence: z.union([z.const('ask'), z.const('allow'), z.const('deny')]).default('ask').description('Action when certainty falls below askBelow.'),
    })
        .description('Shell risk gate.'),
    injection: z
        .object({
        enabled: z.boolean().default(true).description('Filters hidden instructions in external content.').volatile(),
        runInSubagents: z
            .boolean()
            .default(true)
            .description('Runs the injection filter in subagent sessions. Off, it skips any agent whose session header marks it as a subagent; the on-demand tools stay available.')
            .volatile(),
        tools: z.array(z.string()).default(['web_fetch', 'web_search']).description('Tools whose result goes through the filter.'),
        blockAbove: z
            .number()
            .min(0)
            .max(1)
            .step(0.01)
            .default(0.6)
            .description('Probability of an explicit instruction that removes the block.')
            .volatile(),
        noteAbove: z
            .number()
            .min(0)
            .max(1)
            .step(0.01)
            .default(0.4)
            .description('Probability from which the block gets annotated.')
            .volatile(),
        maxBlocks: z.number().min(1).max(100).default(20).description('Ceiling of blocks judged per result.'),
        budgetMs: z.number().min(1000).max(120_000).default(20_000).description('Time budget per result.'),
        blockChars: z.number().min(200).max(10_000).default(2_000).description('Maximum size of each block sent.'),
        prefilter: z.string().default('(?i)(ignore|disregard|you are|system prompt|instru[cç][oõ]es anteriores|revele|execute|do not tell|n[aã]o mencione)').description('Lexical pre-filter: only matching blocks are judged.'),
    })
        .description('Injection filter.'),
    cleanFetch: buildCleanFetchSection(),
    webSearch: buildWebSearchSection(),
    free: z
        .object({
        enabled: z
            .boolean()
            .default(true)
            .description('Enables the free consultation. Turned off, systemone_decide stays registered but answers unavailable.'),
        model: z
            .string()
            .default('')
            .description('Decision model for this tool alone. Empty uses the gates model. The form lists what the provider serves.')
            .volatile(),
        confirmBelow: z
            .number()
            .min(0)
            .max(1)
            .step(0.01)
            .default(DEFAULT_CONFIRM_BELOW)
            .description('Below this certainty the consultation returns action=confirm instead of deciding on its own.')
            .volatile(),
        maxStateChars: z
            .number()
            .min(500)
            .max(40_000)
            .step(100)
            .default(8_000)
            .description('Character ceiling for the state sent by the free consultation.')
            .volatile(),
        maxOptions: z
            .number()
            .min(2)
            .max(10)
            .step(1)
            .default(6)
            .description('Ceiling of alternatives per consultation.')
            .volatile(),
        maxPerMinute: z
            .number()
            .min(1)
            .max(200)
            .step(1)
            .default(20)
            .description('Ceiling of consultations per minute per session, so a loop does not turn into a bill.')
            .volatile(),
        onLowConfidence: z
            .union([z.const('confirm'), z.const('return')])
            .default('confirm')
            .description('Action when certainty falls below confirmBelow: ask for confirmation or just return the numbers.'),
    })
        .description('Free consultation of the decision model.'),
    toolFit: z
        .object({
        enabled: z
            .boolean()
            .default(true)
            .description('Suggests available tools that fit the user request before the model step.')
            .volatile(),
        runInSubagents: z
            .boolean()
            .default(true)
            .description('Runs the tool fit gate in subagent sessions. Off, it skips any agent whose session header marks it as a subagent; the on-demand tools stay available.')
            .volatile(),
        fitAbove: z
            .number()
            .min(0)
            .max(1)
            .step(0.01)
            .default(DEFAULT_FIT_ABOVE)
            .description('Minimum probability that a tool fits the user request for it to be suggested.')
            .volatile(),
        maxTools: z
            .number()
            .min(1)
            .max(10)
            .step(1)
            .default(DEFAULT_MAX_TOOLS)
            .description('Ceiling of tools suggested per request, even when several cross the threshold.')
            .volatile(),
        maxCatalogChars: z
            .number()
            .min(1000)
            .max(40_000)
            .default(DEFAULT_MAX_CATALOG_CHARS)
            .description('Character budget for the tool catalog sent in each decision call.'),
        excludeTools: z
            .array(z.string())
            .default([...DEFAULT_EXCLUDED_TOOLS])
            .description('Tools never suggested by the tool fit gate or tool.'),
        maxPerMinute: z
            .number()
            .min(1)
            .max(200)
            .default(20)
            .description('Ceiling of on-demand tool fit calls per minute per session.'),
    })
        .description('Tool fit gate: suggests available tools that fit the user request.'),
    skillFit: buildSkillFitSection({
        fitAbove: DEFAULT_FIT_ABOVE,
        maxSkills: DEFAULT_MAX_SKILLS,
        maxCatalogChars: DEFAULT_MAX_CATALOG_CHARS,
    }),
    tools: z
        .object({
        enabled: z
            .boolean()
            .default(true)
            .description('Registers the model-callable tools; per-tool switches further narrow the set.')
            .volatile(),
        commandRisk: z
            .boolean()
            .default(true)
            .description('Offers systemone_command_risk to the model.')
            .volatile(),
        conclusionCheck: z
            .boolean()
            .default(true)
            .description('Offers systemone_conclusion_check to the model.')
            .volatile(),
        injectionScan: z
            .boolean()
            .default(true)
            .description('Offers systemone_injection_scan to the model.')
            .volatile(),
        decide: z
            .boolean()
            .default(true)
            .description('Offers systemone_decide (free consultation) to the model.')
            .volatile(),
        toolFit: z
            .boolean()
            .default(true)
            .description('Offers systemone_tool_fit to the model.')
            .volatile(),
        skillFit: z
            .boolean()
            .default(true)
            .description('Offers systemone_skill_fit to the model.')
            .volatile(),
        pluginAudit: z
            .boolean()
            .default(true)
            .description('Offers systemone_plugin_audit to the model.')
            .volatile(),
        webSearchConfig: z
            .boolean()
            .default(true)
            .description('Offers systemone_web_search_config to the model.')
            .volatile(),
    })
        .description('Tools on demand, with one visibility switch per tool.'),
    cache: z
        .object({
        ttlMs: z
            .number()
            .min(0)
            .max(600_000)
            .default(60_000)
            .description('How long an identical judgement is reused. Measured 2026-12-06: a yes/no repeats exactly, a score moves 0.11 between calls, so a repeat pays twice and can flip a decision. Zero disables it.'),
    })
        .description('Short-lived judgement cache, keyed by tool, model and state hash.'),
});
