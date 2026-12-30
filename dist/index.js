/**
 * System One tools: five decision gates and the configuration that governs
 * them.
 *
 * Every gate turns a typed question about a bounded piece of state into a
 * policy decision. The provider answers with probabilities, so the thresholds
 * live in the schema exported from `config.js` and are edited from the
 * Plugins page owned by the plugin client.
 *
 * Design rules that hold here:
 * - a gate that cannot judge fails open and records why, so a provider outage
 *   never traps a session;
 * - nothing built from session content reaches the provider while a private
 *   marker is present;
 * - every judgement is recorded, with the state hashed and never stored.
 *
 * @module @kara/dsh-systemone-tools
 */
import fs from 'node:fs';
import { CleanFetchProvider, resolveCleanFetchLimits } from './clean-fetch/provider.js';
import { Config } from './config.js';
import { mountBashRiskGate } from './gates/bash-risk.js';
import { mountConclusionGate } from './gates/conclusion.js';
import { mountInjectionGate } from './gates/injection.js';
import { mountSkillFitGate } from './gates/skill-fit.js';
import { mountToolFitGate } from './gates/tool-fit.js';
import { createJudge, resetJudgeCache, resolveKey } from './judge.js';
import { registerInjectionGuidance } from './injection-prompt.js';
import { liveConfig, resetLiveConfig } from './live.js';
import { logDirOf, makeRecorder } from './log.js';
import { plain } from './plain.js';
import { resolveActiveProfile } from './plugin-audit/profile.js';
import { auditProfileDir } from './plugin-audit/scan.js';
import { PREFIX, createRouteHandler } from './route.js';
import { registerTools } from './exposed.js';
import { registerSystemoneSkill } from './skill.js';
import { webSearchFilePath } from './web-search/overlay.js';
import { WebSearchRegistry } from './web-search/registry.js';
/** Profile entry id; the settings namespace the live read goes through. */
const NS = 'systemone-tools';
/** Package version, read from the manifest so the mount record cannot drift. */
const VERSION = (() => {
    try {
        const raw = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
        const record = raw !== null && typeof raw === 'object' ? raw : undefined;
        return typeof record?.version === 'string' ? record.version : 'unknown';
    }
    catch {
        return 'unknown';
    }
})();
export const name = 'systemone-tools';
export { Config, resetJudgeCache };
/**
 * Mount the five gates, the embedded skill, the model route and the on-demand tools.
 *
 * @param ctx - cordis context.
 * @param applied - configuration resolved by the loader.
 */
export function apply(ctx, applied) {
    const fallback = plain((applied ?? {}));
    /** Read the effective configuration, resolving live overrides each time. */
    const configOf = () => plain(liveConfig(ctx, NS, fallback));
    let toolsService;
    let skillsService;
    /** Reconcile registered tools with the visibility switches; replaced on mount. */
    let syncTools = () => { };
    const logger = ctx.logger;
    let searchRegistry;
    const webSearch = {
        status: () => searchRegistry?.status() ?? { registered: [], enabled: [], errors: [] },
        refresh: () => {
            resetLiveConfig();
            try {
                searchRegistry?.sync();
            }
            catch (error) {
                logger?.warn?.(`web search provider sync failed: ${error instanceof Error ? error.message : String(error)}`);
            }
        },
    };
    // One record per mount: proves which process loaded the gates and with which
    // flags, and is the only observable signal of a live patch reload.
    try {
        const config = configOf();
        makeRecorder(logDirOf(config), config.log?.enabled !== false)({
            kind: 'mount',
            version: VERSION,
            model: config.model,
            askBelow: config.askBelow,
            settingsService: typeof ctx.get === 'function' && ctx.get('settings') !== undefined,
            gates: config.gates?.enabled !== false,
            gatesInSubagents: config.gates?.runInSubagents !== false,
            conclusion: config.conclusion?.enabled === true,
            bashRisk: config.bashRisk?.enabled === true,
            injection: config.injection?.enabled === true,
            conclusionInSubagents: config.conclusion?.runInSubagents !== false,
            bashRiskInSubagents: config.bashRisk?.runInSubagents !== false,
            injectionInSubagents: config.injection?.runInSubagents !== false,
            toolFit: config.toolFit?.enabled === true,
            toolFitInSubagents: config.toolFit?.runInSubagents !== false,
            skillFit: config.skillFit?.enabled === true,
            skillFitInSubagents: config.skillFit?.runInSubagents !== false,
            free: config.free?.enabled === true,
            tools: config.tools?.enabled === true,
            cleanFetch: config.cleanFetch?.enabled === true,
            pluginAudit: config.tools?.pluginAudit !== false,
            webSearch: {
                configured: Object.keys(config.webSearch?.providers ?? {}).length,
                enabled: Object.entries(config.webSearch?.providers ?? {})
                    .filter(([, entry]) => entry?.enabled === true)
                    .map(([id]) => id),
            },
        });
    }
    catch (error) {
        // A diagnostic must never prevent the gates from mounting.
        logger?.warn?.(`mount record failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    /** Audit recorder for a decision the caller owns, not a gate. */
    const recordDecision = (entry) => {
        const config = configOf();
        makeRecorder(logDirOf(config), config.log?.enabled !== false)(entry);
    };
    const judge = createJudge(ctx, configOf);
    mountBashRiskGate(ctx, { configOf, judge });
    mountInjectionGate(ctx, { configOf, judge });
    mountConclusionGate(ctx, { configOf, judge });
    mountToolFitGate(ctx, { configOf, judge, toolsOf: () => toolsService });
    mountSkillFitGate(ctx, { configOf, judge, skillsOf: () => skillsService });
    ctx.on('loader/volatile-update', () => {
        resetLiveConfig();
        try {
            syncTools();
        }
        catch (error) {
            logger?.warn?.(`tool registration sync failed: ${error instanceof Error ? error.message : String(error)}`);
        }
        try {
            searchRegistry?.sync();
        }
        catch (error) {
            logger?.warn?.(`web search provider sync failed: ${error instanceof Error ? error.message : String(error)}`);
        }
    });
    // The form needs the model list the configured provider serves, and the
    // browser cannot hold the key. One read-only route, mounted through
    // `ctx.inject` for the same reason the tools are: a required `inject` would
    // leave the whole entry pending in the headless profile, where no web server
    // exists and the gates still have work to do.
    try {
        if (typeof ctx.inject === 'function') {
            ctx.inject(['webServer'], (scope) => {
                /** Register the read-only models route and return its disposer. */
                const mount = () => {
                    const handler = createRouteHandler({
                        configOf,
                        apiKey: () => resolveKey(ctx, configOf().apiKeyEnv),
                        version: VERSION,
                        serviceOf: (serviceName) => {
                            try {
                                return ctx.get?.(serviceName);
                            }
                            catch {
                                return undefined;
                            }
                        },
                        auditPayload: () => {
                            const active = resolveActiveProfile((serviceName) => {
                                try {
                                    return ctx.get?.(serviceName);
                                }
                                catch {
                                    return undefined;
                                }
                            });
                            const audit = auditProfileDir(active.dir);
                            return {
                                profile: active.name,
                                plugins: audit.plugins,
                                errors: audit.errors,
                                truncated: audit.truncated,
                                generatedAt: new Date().toISOString(),
                            };
                        },
                    });
                    return scope.webServer?.register({ kind: 'prefix', path: PREFIX, handler });
                };
                try {
                    // `effect` hands the disposer to the fiber, so a reload removes the
                    // old route before the new one claims the prefix. Without it a
                    // remount hits the duplicate-route guard and keeps serving the
                    // previous generation: measured on 2026-12-07, the mount said 1.3.3
                    // while the route still answered from 1.3.2.
                    if (typeof scope.effect === 'function')
                        scope.effect(mount, 'systemone-tools: models route');
                    else
                        mount();
                }
                catch (error) {
                    logger?.warn?.(`model route failed: ${error instanceof Error ? error.message : String(error)}`);
                }
            });
        }
    }
    catch (error) {
        logger?.warn?.(`model route failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    // The fence guidance is optional to the rest of the plugin. Without a
    // systemPrompt service the gates and tools still mount, and the fence
    // markers themselves still identify the external boundary.
    try {
        if (typeof ctx.inject === 'function') {
            ctx.inject(['systemPrompt'], (scope) => {
                /** Register the guidance section and return its disposer. */
                const mount = () => registerInjectionGuidance(scope, configOf, logger);
                try {
                    if (typeof scope.effect === 'function')
                        scope.effect(mount, 'systemone-tools: injection guidance');
                    else
                        mount();
                }
                catch (error) {
                    logger?.warn?.(`injection guidance failed: ${error instanceof Error ? error.message : String(error)}`);
                }
            });
        }
        else if (ctx.systemPrompt !== undefined) {
            registerInjectionGuidance(ctx, configOf, logger);
        }
    }
    catch (error) {
        logger?.warn?.(`injection guidance failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    // The tools are optional to this plugin. `inject` keeps the gates mounted even
    // when the tool registry is absent or arrives later, which is why this is a
    // child scope instead of `export const inject = ['tools']`: a hard dependency
    // there would leave the whole entry pending until the registry showed up.
    const listTools = (agent) => toolsService?.getAll(agent) ?? [];
    /** Mount the tools on an injected scope and return its disposer. */
    const mountTools = (toolsCtx) => {
        toolsService = toolsCtx.tools;
        const handle = registerTools(toolsCtx, {
            configOf,
            judge,
            record: recordDecision,
            listTools,
            skillsOf: () => skillsService,
            serviceOf: (serviceName) => {
                try {
                    return ctx.get?.(serviceName);
                }
                catch {
                    return undefined;
                }
            },
            webSearch,
            keyReady: async (envName) => {
                const value = await resolveKey(ctx, envName);
                return typeof value === 'string' && value.length > 0;
            },
        });
        syncTools = handle.sync;
        syncTools();
        return handle.dispose;
    };
    try {
        if (typeof ctx.inject === 'function')
            ctx.inject(['tools'], mountTools);
        else if (ctx.tools !== undefined)
            mountTools(ctx);
    }
    catch (error) {
        logger?.warn?.(`tool registration failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    // The embedded skill is optional to this plugin in the same way as the tool
    // registry: without a skill service the gates and tools still mount, and the
    // skill fit gate simply has no catalog to score.
    /** Mount the embedded skill on an injected scope and return its disposer. */
    const mountSkills = (skillsCtx) => {
        skillsService = skillsCtx.skills;
        if (skillsService === undefined)
            return;
        return registerSystemoneSkill(skillsCtx, logger);
    };
    try {
        if (typeof ctx.inject === 'function')
            ctx.inject(['skills'], mountSkills);
        else if (ctx.skills !== undefined)
            mountSkills(ctx);
    }
    catch (error) {
        logger?.warn?.(`skill registration failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    // The clean fetch provider is optional in the same way as the tools and
    // the skill: without a web service the gates and tools still mount. The
    // provider reports unavailable while its switch is off, so registering it
    // never makes the stock choice ambiguous; the enabled switch is read
    // live on every availability check.
    /** Mount the clean fetch provider on an injected web scope. */
    const mountWeb = (webCtx) => {
        if (webCtx.web === undefined)
            return;
        const disposers = [];
        const provider = new CleanFetchProvider({
            limits: resolveCleanFetchLimits(configOf().cleanFetch),
            isEnabled: () => configOf().cleanFetch?.enabled === true,
        });
        try {
            const dispose = webCtx.web.registerFetchProvider(provider);
            if (typeof dispose === 'function')
                disposers.push(dispose);
        }
        catch (error) {
            logger?.warn?.(`clean fetch provider failed: ${error instanceof Error ? error.message : String(error)}`);
        }
        try {
            const registry = new WebSearchRegistry({
                web: webCtx.web,
                getConfig: () => configOf(),
                getOverlayPath: () => webSearchFilePath(configOf()),
                resolveKey: (envName) => resolveKey(ctx, envName),
                logger,
            });
            searchRegistry = registry;
            registry.sync();
            disposers.push(() => {
                try {
                    registry.dispose();
                }
                finally {
                    if (searchRegistry === registry)
                        searchRegistry = undefined;
                }
            });
        }
        catch (error) {
            logger?.warn?.(`web search provider failed: ${error instanceof Error ? error.message : String(error)}`);
        }
        if (disposers.length === 0)
            return undefined;
        return () => {
            for (const dispose of [...disposers].reverse()) {
                try {
                    dispose();
                }
                catch (error) {
                    logger?.warn?.(`web provider disposal failed: ${error instanceof Error ? error.message : String(error)}`);
                }
            }
        };
    };
    try {
        if (typeof ctx.inject === 'function')
            ctx.inject(['web'], mountWeb);
        else if (ctx.web !== undefined)
            mountWeb(ctx);
    }
    catch (error) {
        logger?.warn?.(`clean fetch provider failed: ${error instanceof Error ? error.message : String(error)}`);
    }
}
