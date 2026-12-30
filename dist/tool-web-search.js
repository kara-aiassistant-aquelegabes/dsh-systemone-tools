/**
 * Agent-facing configuration tool for web search providers.
 *
 * The tool is deterministic: it reads configuration, settings and the overlay
 * file, validates through pure helpers and persists provider switches through
 * DSH settings and custom providers through the plugin overlay file. It makes
 * no network request, calls no decision model and never returns a credential
 * value.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getWebSearchAdapter, listWebSearchAdapters } from './web-search/adapters/index.js';
import { buildRemovePlan, buildSetPlan, currentProvider } from './web-search/manage.js';
import { effectiveWebSearchConfig, webSearchFilePath, writeWebSearchOverlay, } from './web-search/overlay.js';
import { resolveWebSearchConfig } from './web-search/registry.js';
import { PLUGIN_NAMESPACE, WEB_NAMESPACE, applySettingsOps, buildSelectOp, keyReadyOf, readNamespaceDescriptor, selectedProviderOf, selectionWarnings, settingsProblem, settingsServiceOf, } from './web-search/settings.js';
import { isValidSearchBaseUrl } from './web-search/url.js';
import { jsonSafe, renderJson } from './tool-support.js';
/** Status used when no registry handle is mounted. */
const EMPTY_STATUS = { registered: [], enabled: [], errors: [] };
/** Read registry status without letting a disposed handle break the tool. */
function statusOf(deps) {
    try {
        return deps.webSearch?.status() ?? EMPTY_STATUS;
    }
    catch {
        return EMPTY_STATUS;
    }
}
/** Ask the live registry to reconcile after a write. */
function refreshWebSearch(deps) {
    try {
        deps.webSearch?.refresh();
    }
    catch {
        // The status read reports whatever the refresh could not reconcile.
    }
}
/** Read the effective configuration, overlay and settings for one action. */
function contextOf(config, deps) {
    const filePath = webSearchFilePath(config);
    return {
        filePath,
        effective: effectiveWebSearchConfig(config.webSearch, filePath),
        settings: settingsServiceOf(deps.serviceOf),
    };
}
/** Build the adapter catalog with defaults an agent needs to configure one. */
function adapterCatalog() {
    return listWebSearchAdapters().map((adapter) => ({
        kind: adapter.kind,
        defaultTitle: adapter.defaultTitle,
        defaultApiKeyEnv: adapter.defaults.apiKeyEnv,
        defaultBaseURL: adapter.defaults.baseURL,
        optionKeys: [...adapter.optionKeys],
        defaultOptions: adapter.defaults.options,
    }));
}
/** Merge config, overlay and registry errors, removing exact duplicates. */
function mergeErrors(configErrors, registryErrors) {
    const seen = new Set();
    const result = [];
    for (const error of [...configErrors, ...registryErrors]) {
        const key = `${error.id}\u0000${error.message}`;
        if (seen.has(key))
            continue;
        seen.add(key);
        result.push({ id: error.id, message: error.message });
    }
    return result;
}
/** Normalize one built entry in isolation for its response summary. */
function normalizedEntryOf(id, entry) {
    try {
        return resolveWebSearchConfig({ providers: { [id]: entry } }).entries.get(id);
    }
    catch {
        return undefined;
    }
}
/**
 * Build the provider summary for one effective entry.
 *
 * @param id - provider id.
 * @param raw - effective provider entry.
 * @param normalized - normalized entry when resolution succeeded.
 * @param deps - tool dependencies with optional key probe.
 * @param status - current registry status.
 * @returns provider summary with availability and registration flags.
 */
async function summarizeEntry(id, raw, normalized, deps, status) {
    const adapter = getWebSearchAdapter(normalized?.adapter ?? raw.adapter);
    const enabled = normalized?.enabled ?? raw.enabled === true;
    const title = normalized?.title || raw.title || adapter?.defaultTitle || '';
    const baseURL = normalized?.baseURL || raw.baseURL || adapter?.defaults.baseURL || '';
    const apiKeyEnv = normalized?.apiKeyEnv || raw.apiKeyEnv || adapter?.defaults.apiKeyEnv || '';
    const keyReady = await keyReadyOf(deps.keyReady, apiKeyEnv);
    return {
        id,
        adapter: normalized?.adapter || raw.adapter || '',
        enabled,
        title,
        baseURL,
        apiKeyEnv,
        ...(keyReady === undefined ? {} : { keyReady }),
        available: enabled && baseURL !== '' && isValidSearchBaseUrl(baseURL),
        registered: status.registered.includes(id),
    };
}
/** Build the list response with providers, adapters, selection and errors. */
async function listAction(config, deps) {
    const context = contextOf(config, deps);
    const resolved = resolveWebSearchConfig(context.effective.config);
    const configErrors = mergeErrors(context.effective.errors, resolved.errors);
    const status = statusOf(deps);
    const providers = [];
    for (const [id, raw] of Object.entries(context.effective.config.providers)) {
        providers.push(await summarizeEntry(id, raw, resolved.entries.get(id), deps, status));
    }
    return {
        action: 'listed',
        providers,
        adapters: adapterCatalog(),
        selected: selectedProviderOf(context.settings),
        errors: mergeErrors(configErrors, status.errors ?? []),
    };
}
/** Build a validation failure response. */
function invalid(reason) { return { action: 'invalid', reason }; }
/** Build an unavailable response. */
function unavailable(reason) { return { action: 'unavailable', reason }; }
/** Build an error response for a failed overlay write without echoing its path. */
function overlayWriteFailure(error) {
    return { action: 'error', reason: `web search overlay write failed (${error?.code ?? 'write failed'})` };
}
/** Return the first overlay read error, when the file could not be parsed. */
function overlayReadProblem(context) {
    const error = context.effective.errors.find((item) => item.id === 'overlay');
    return error === undefined ? undefined : { action: 'error', reason: `web search overlay is not readable: ${error.message}` };
}
/** Handle action set: validate, persist overlay and settings, optionally select. */
async function setAction(args, config, deps) {
    const idInput = typeof args.id === 'string' ? args.id : '';
    if (idInput.trim() === '')
        return invalid('id is required for action set');
    const context = contextOf(config, deps);
    const readProblem = overlayReadProblem(context);
    if (readProblem !== undefined)
        return readProblem;
    const plan = buildSetPlan(idInput, {
        adapter: args.adapter,
        enabled: args.enabled,
        title: args.title,
        apiKeyEnv: args.apiKeyEnv,
        baseURL: args.baseURL,
        options: args.options,
    }, context.effective.config);
    if (!plan.ok)
        return invalid(plan.reason);
    if (plan.settingsOps.length > 0 || args.select === true) {
        const problem = settingsProblem(context.settings);
        if (problem !== undefined)
            return unavailable(problem);
    }
    if (plan.settingsOps.length > 0 && readNamespaceDescriptor(context.settings, PLUGIN_NAMESPACE) === undefined)
        return unavailable(`settings namespace "${PLUGIN_NAMESPACE}" unavailable`);
    if (args.select === true && readNamespaceDescriptor(context.settings, WEB_NAMESPACE) === undefined)
        return unavailable(`settings namespace "${WEB_NAMESPACE}" unavailable`);
    if (plan.overlayEntry !== undefined) {
        const nextOverlay = { ...context.effective.providers };
        const previous = nextOverlay[plan.id];
        nextOverlay[plan.id] = plan.builtin && previous !== undefined
            ? { ...previous, ...plan.overlayEntry }
            : { ...plan.overlayEntry };
        try {
            writeWebSearchOverlay(context.filePath, nextOverlay);
        }
        catch (error) {
            return overlayWriteFailure(error);
        }
    }
    if (plan.settingsOps.length > 0) {
        const outcome = await applySettingsOps(context.settings, PLUGIN_NAMESPACE, plan.settingsOps);
        if (!outcome.ok) {
            refreshWebSearch(deps);
            return outcome.action === 'unavailable' ? unavailable(outcome.reason) : { action: 'error', reason: outcome.reason };
        }
    }
    let selected = selectedProviderOf(context.settings);
    if (args.select === true) {
        const outcome = await applySettingsOps(context.settings, WEB_NAMESPACE, [buildSelectOp(plan.id)]);
        if (!outcome.ok) {
            refreshWebSearch(deps);
            return outcome.action === 'unavailable' ? unavailable(outcome.reason) : { action: 'error', reason: outcome.reason };
        }
        selected = plan.id;
    }
    refreshWebSearch(deps);
    const status = statusOf(deps);
    const summary = await summarizeEntry(plan.id, plan.entry, normalizedEntryOf(plan.id, plan.entry), deps, status);
    const warnings = selected === plan.id ? await selectionWarnings(plan.id, summary, deps.keyReady) : [];
    return {
        action: 'updated',
        provider: summary,
        selected,
        warnings,
        ...(plan.created ? { created: true } : {}),
    };
}
/** Handle action remove: drop one overlay-managed custom provider. */
async function removeAction(args, config, deps) {
    const idInput = typeof args.id === 'string' ? args.id : '';
    if (idInput.trim() === '')
        return invalid('id is required for action remove');
    const context = contextOf(config, deps);
    const readProblem = overlayReadProblem(context);
    if (readProblem !== undefined)
        return readProblem;
    const plan = buildRemovePlan(idInput, context.effective.config, context.effective.providers);
    if (!plan.ok)
        return invalid(plan.reason);
    const selectedBefore = selectedProviderOf(context.settings);
    const nextOverlay = { ...context.effective.providers };
    delete nextOverlay[plan.id];
    try {
        writeWebSearchOverlay(context.filePath, nextOverlay);
    }
    catch (error) {
        return overlayWriteFailure(error);
    }
    refreshWebSearch(deps);
    const warnings = selectedBefore === plan.id ? [`provider "${plan.id}" is still selected in web.searchProvider`] : [];
    return { action: 'removed', id: plan.id, warnings };
}
/** Handle action select: point web.searchProvider at one existing provider. */
async function selectAction(args, config, deps) {
    const id = typeof args.id === 'string' ? args.id.trim() : '';
    if (id === '')
        return invalid('id is required for action select');
    const context = contextOf(config, deps);
    const raw = currentProvider(context.effective.config, id);
    if (raw === undefined)
        return invalid(`unknown provider "${id}"`);
    const problem = settingsProblem(context.settings);
    if (problem !== undefined)
        return unavailable(problem);
    const outcome = await applySettingsOps(context.settings, WEB_NAMESPACE, [buildSelectOp(id)]);
    if (!outcome.ok) {
        return outcome.action === 'unavailable' ? unavailable(outcome.reason) : { action: 'error', reason: outcome.reason };
    }
    refreshWebSearch(deps);
    const status = statusOf(deps);
    const resolved = resolveWebSearchConfig(context.effective.config);
    const summary = await summarizeEntry(id, raw, resolved.entries.get(id), deps, status);
    const warnings = await selectionWarnings(id, summary, deps.keyReady);
    return { action: 'selected', selected: id, provider: summary, warnings };
}
/**
 * Build the web search configuration tool definition.
 *
 * @param deps - config reader, live registry handle, key probe and service reader.
 * @returns the `systemone_web_search_config` definition keyed by its switch name.
 */
export function buildWebSearchConfigToolDefinition(deps) {
    const { configOf } = deps;
    return {
        webSearchConfig: defineTool({
            name: 'systemone_web_search_config',
            description: 'Lists and configures web search providers. Actions: list (default) shows providers, adapter catalog, selection and errors; set creates a custom provider or updates fields of a provider; remove deletes an overlay-managed custom provider; select points web.searchProvider at an existing provider. Built-in enable switches and selection persist through DSH settings; custom providers and non-switch provider overrides persist in the plugin JSON file named by webSearch.file (default $DSH_HOME/systemone/web-search.json). Key values never appear here, only credential names (apiKeyEnv). A new provider credential name must equal the adapter default or start with SYSTEMONE_WEB_SEARCH_. It makes no network request and calls no model.',
            parameters: {
                action: {
                    type: 'string',
                    enum: ['list', 'set', 'remove', 'select'],
                    description: 'Operation to run; defaults to list.',
                },
                id: { type: 'string', description: 'Provider id, required for set, remove and select.' },
                adapter: { type: 'string', description: 'Adapter kind, required for a new custom provider and immutable afterwards.' },
                enabled: { type: 'boolean', description: 'Whether the provider is enabled.' },
                title: { type: 'string', description: 'Display title, trimmed, at most 80 characters.' },
                apiKeyEnv: {
                    type: 'string',
                    description: 'Credential or environment variable name holding the API key; never the key itself.',
                },
                baseURL: { type: 'string', description: 'Endpoint override; empty resets to the adapter default.' },
                options: {
                    type: 'object',
                    additionalProperties: true,
                    description: 'Adapter-specific options; known keys are listed in the adapter catalog.',
                },
                select: { type: 'boolean', description: 'With set, also selects the provider in web.searchProvider.' },
            },
            output: { schema: { type: 'json' }, render: renderJson },
            async execute(args) {
                const config = configOf();
                if (config.tools?.webSearchConfig === false) {
                    return jsonSafe({ action: 'unavailable', reason: 'web search configuration tool off' });
                }
                const action = args.action ?? 'list';
                if (action === 'list')
                    return jsonSafe(await listAction(config, deps));
                if (action === 'set')
                    return jsonSafe(await setAction(args, config, deps));
                if (action === 'remove')
                    return jsonSafe(await removeAction(args, config, deps));
                if (action === 'select')
                    return jsonSafe(await selectAction(args, config, deps));
                return jsonSafe(invalid(`unknown action "${String(action)}"`));
            },
        }),
    };
}
