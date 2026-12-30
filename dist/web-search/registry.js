/**
 * Web search provider configuration normalization and registration registry.
 *
 * The registry keeps one live provider per normalized configuration entry,
 * reconciles registrations against the current configuration without
 * re-registering unchanged entries, records every configuration or
 * registration failure as an error instead of throwing, and disposes every
 * registration cleanly.
 *
 * @module @kara/dsh-systemone-tools/web-search/registry
 */
import { getWebSearchAdapter } from './adapters/index.js';
import { WEB_SEARCH_PROVIDER_DEFAULTS } from './defaults.js';
import { effectiveWebSearchConfig, webSearchFilePath } from './overlay.js';
import { ConfiguredSearchProvider } from './provider.js';
import { isRecord } from './values.js';
/** Accepted pattern of a provider configuration id. */
const PROVIDER_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{1,63}$/;
/** Accepted pattern of an API key environment variable name. */
const API_KEY_ENV_PATTERN = /^[A-Za-z_][A-Za-z0-9_]{0,99}$/;
/** Whether a value is a valid provider configuration id. */
export function isValidProviderId(value) {
    return typeof value === 'string' && PROVIDER_ID_PATTERN.test(value);
}
/** Whether a value is a valid API key environment variable name. */
export function isValidApiKeyEnvName(value) {
    return typeof value === 'string' && API_KEY_ENV_PATTERN.test(value);
}
/** Format an unknown thrown value as one message line. */
function errorMessage(error) {
    if (error instanceof Error)
        return error.message;
    if (typeof error === 'string')
        return error;
    return 'unknown error';
}
/** Read a non-empty trimmed string, or undefined for missing, empty or non-string input. */
function nonEmptyString(value) {
    if (typeof value !== 'string')
        return undefined;
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
}
/** Resolve the title of one provider entry with defaults. */
function resolveTitle(rawTitle, defaultEntry, adapter) {
    return nonEmptyString(rawTitle) ?? nonEmptyString(defaultEntry?.title) ?? adapter.defaultTitle;
}
/** Resolve and validate the API key environment variable name of one entry. */
function resolveApiKeyEnv(id, rawValue, defaultEntry, adapter) {
    if (rawValue !== undefined && rawValue !== null && typeof rawValue !== 'string') {
        throw new Error(`web search provider "${id}" apiKeyEnv must be a valid environment variable name`);
    }
    const candidate = nonEmptyString(rawValue) ?? nonEmptyString(defaultEntry?.apiKeyEnv) ?? adapter.defaults.apiKeyEnv;
    if (typeof candidate !== 'string' || !isValidApiKeyEnvName(candidate)) {
        throw new Error(`web search provider "${id}" apiKeyEnv must be a valid environment variable name`);
    }
    return candidate;
}
/** Resolve the base URL of one entry, falling back on empty input and leaving HTTPS validation to the provider. */
function resolveBaseURL(id, rawValue, defaultEntry, adapter) {
    if (rawValue !== undefined && rawValue !== null && typeof rawValue !== 'string') {
        throw new Error(`web search provider "${id}" baseURL must be a string`);
    }
    const candidate = nonEmptyString(rawValue) ?? nonEmptyString(defaultEntry?.baseURL) ?? adapter.defaults.baseURL;
    if (typeof candidate !== 'string') {
        throw new Error(`web search provider "${id}" baseURL must be a string`);
    }
    return candidate;
}
/** Merge adapter, default entry and raw options, then validate them through the adapter. */
function resolveOptions(id, rawValue, defaultEntry, adapter) {
    if (rawValue !== undefined && !isRecord(rawValue)) {
        throw new Error(`web search provider "${id}" options must be an object`);
    }
    const defaultOptions = defaultEntry !== undefined && defaultEntry.adapter === adapter.kind && isRecord(defaultEntry.options)
        ? defaultEntry.options
        : {};
    const merged = {
        ...adapter.defaults.options,
        ...defaultOptions,
        ...(isRecord(rawValue) ? rawValue : {}),
    };
    try {
        return adapter.normalizeOptions(merged);
    }
    catch (error) {
        throw new Error(`web search provider "${id}": ${errorMessage(error)}`);
    }
}
/** Normalize one provider entry with defaults applied, throwing clear validation errors. */
export function normalizeProviderEntry(id, raw, defaults = WEB_SEARCH_PROVIDER_DEFAULTS) {
    if (!isValidProviderId(id)) {
        throw new Error(`web search provider id "${id}" is invalid`);
    }
    if (!isRecord(raw)) {
        throw new Error(`web search provider "${id}" entry must be an object`);
    }
    const defaultEntry = defaults[id];
    if (raw.adapter !== undefined && raw.adapter !== null && typeof raw.adapter !== 'string') {
        throw new Error(`web search provider "${id}" adapter must be a string`);
    }
    const adapterName = nonEmptyString(raw.adapter) ?? nonEmptyString(defaultEntry?.adapter);
    if (adapterName === undefined) {
        throw new Error(`web search provider "${id}" requires an adapter`);
    }
    const adapter = getWebSearchAdapter(adapterName);
    if (adapter === undefined) {
        throw new Error(`web search provider "${id}" uses an unknown adapter "${adapterName}"`);
    }
    const enabledValue = raw.enabled !== undefined ? raw.enabled : defaultEntry?.enabled;
    const enabled = enabledValue === true;
    const title = resolveTitle(raw.title, defaultEntry, adapter);
    const apiKeyEnv = resolveApiKeyEnv(id, raw.apiKeyEnv, defaultEntry, adapter);
    const baseURL = resolveBaseURL(id, raw.baseURL, defaultEntry, adapter);
    const options = resolveOptions(id, raw.options, defaultEntry, adapter);
    return { id, adapter: adapter.kind, enabled, title, apiKeyEnv, baseURL, options };
}
/** Resolve the raw configuration section into entries and errors, falling back to built-ins when undefined. */
export function resolveWebSearchConfig(raw) {
    const entries = new Map();
    const errors = [];
    if (raw === undefined) {
        for (const [id, entry] of Object.entries(WEB_SEARCH_PROVIDER_DEFAULTS)) {
            try {
                entries.set(id, normalizeProviderEntry(id, entry, WEB_SEARCH_PROVIDER_DEFAULTS));
            }
            catch (error) {
                errors.push({ id, message: errorMessage(error) });
            }
        }
        return { entries, errors };
    }
    const rawValue = raw;
    if (!isRecord(rawValue) || !isRecord(rawValue.providers)) {
        errors.push({ id: 'webSearch', message: 'web search configuration must contain a providers object' });
        return { entries, errors };
    }
    for (const [id, entry] of Object.entries(rawValue.providers)) {
        if (!isValidProviderId(id)) {
            errors.push({ id, message: 'web search provider id is invalid' });
            continue;
        }
        try {
            entries.set(id, normalizeProviderEntry(id, entry, WEB_SEARCH_PROVIDER_DEFAULTS));
        }
        catch (error) {
            errors.push({ id, message: errorMessage(error) });
        }
    }
    return { entries, errors };
}
/** Registry that keeps live search providers in sync with the configuration section. */
export class WebSearchRegistry {
    /** Web service the providers register into. */
    web;
    /** Reader of the effective configuration (raw or live override). */
    getConfig;
    /** Credential resolver handed to every created provider. */
    resolveKey;
    /** Fetch implementation handed to every created provider. */
    fetchFn;
    /** Optional logger that receives registration warnings. */
    logger;
    /** Resolver of the overlay file path read on every reconciliation. */
    getOverlayPath;
    /** Live registrations by provider id. */
    registrations = new Map();
    /** Registration failures of the last synchronization. */
    registrationErrors = [];
    /** Create one registry bound to a web service and a live configuration reader. */
    constructor(options) {
        this.web = options.web;
        this.getConfig = options.getConfig;
        this.resolveKey = options.resolveKey;
        this.fetchFn = options.fetchFn;
        this.logger = options.logger;
        this.getOverlayPath = options.getOverlayPath ?? (() => webSearchFilePath(undefined));
    }
    /**
     * Reconcile registrations with the normalized current configuration.
     *
     * Unchanged same-id same-adapter registrations are kept, removed or
     * retargeted ones are disposed, and new entries are registered. Duplicate or
     * failed registrations are logged as warnings and recorded in `errors`.
     *
     * @returns the resulting registration status.
     */
    sync() {
        const effective = this.effective();
        const resolved = resolveWebSearchConfig(effective.config);
        const registrationErrors = [];
        for (const [id, registration] of [...this.registrations]) {
            const entry = resolved.entries.get(id);
            if (entry === undefined || entry.adapter !== registration.adapter) {
                this.disposeRegistration(registration);
                this.registrations.delete(id);
            }
        }
        for (const [id, entry] of resolved.entries) {
            if (this.registrations.has(id))
                continue;
            const adapter = getWebSearchAdapter(entry.adapter);
            if (adapter === undefined) {
                const message = `web search provider "${id}" uses an unknown adapter "${entry.adapter}"`;
                registrationErrors.push({ id, message });
                this.warn(message);
                continue;
            }
            const provider = new ConfiguredSearchProvider({
                id,
                adapter,
                getRawEntry: () => this.rawEntryOf(id),
                resolveKey: this.resolveKey,
                fetchFn: this.fetchFn,
            });
            try {
                const dispose = this.web.registerSearchProvider(provider);
                this.registrations.set(id, {
                    adapter: entry.adapter,
                    dispose: typeof dispose === 'function' ? dispose : undefined,
                });
            }
            catch (error) {
                const message = `web search provider "${id}" could not register: ${errorMessage(error)}`;
                registrationErrors.push({ id, message });
                this.warn(message);
            }
        }
        this.registrationErrors = registrationErrors;
        return this.buildStatus(resolved, registrationErrors, effective.errors);
    }
    /**
     * Report registered ids, enabled ids and current configuration or registration errors.
     *
     * @returns the current status without changing registrations.
     */
    status() {
        const effective = this.effective();
        const resolved = resolveWebSearchConfig(effective.config);
        return this.buildStatus(resolved, this.registrationErrors, effective.errors);
    }
    /** Dispose every live registration and clear the recorded registration errors. */
    dispose() {
        for (const registration of this.registrations.values()) {
            this.disposeRegistration(registration);
        }
        this.registrations.clear();
        this.registrationErrors = [];
    }
    /**
     * Build the status snapshot for one resolved configuration.
     *
     * @param resolved - normalized configuration snapshot.
     * @param registrationErrors - registration failures to include.
     * @returns the status snapshot.
     */
    buildStatus(resolved, registrationErrors, extraErrors = []) {
        const registered = [...this.registrations.keys()];
        const enabled = registered.filter((id) => resolved.entries.get(id)?.enabled === true);
        return { registered, enabled, errors: [...extraErrors, ...resolved.errors, ...registrationErrors] };
    }
    /**
     * Dispose one registration without letting a failing disposer escape.
     *
     * @param registration - registration to dispose.
     */
    disposeRegistration(registration) {
        if (registration.dispose === undefined)
            return;
        try {
            registration.dispose();
        }
        catch {
            /* A failed disposer must not block the remaining cleanup. */
        }
    }
    /**
     * Read the raw configuration entry of one provider id.
     *
     * @param id - provider id.
     * @returns the raw entry, or undefined when absent or malformed.
     */
    rawEntryOf(id) {
        const providers = this.effective().config.providers;
        if (!isRecord(providers))
            return undefined;
        return providers[id];
    }
    /**
     * Read the effective configuration after merging the overlay file.
     *
     * @returns merged configuration, raw overlay entries and overlay read errors.
     */
    effective() {
        return effectiveWebSearchConfig(this.configSection(), this.getOverlayPath());
    }
    /**
     * Read the raw web search section from the live configuration.
     *
     * @returns the raw section, or undefined when the reader yields none.
     */
    configSection() {
        const config = this.getConfig();
        return config?.webSearch;
    }
    /**
     * Send one warning line to the logger when present.
     *
     * @param message - warning text.
     */
    warn(message) {
        try {
            this.logger?.warn?.(message);
        }
        catch {
            /* Logging must never break reconciliation. */
        }
    }
}
