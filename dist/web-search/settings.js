/** Settings namespace carrying this plugin's own configuration. */
export const PLUGIN_NAMESPACE = 'systemone-tools';
/** Settings namespace carrying the web seam provider selection. */
export const WEB_NAMESPACE = 'web';
/** Whether a value is a plain object whose keys can be inspected. */
export function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
/** Build the settings operation that selects one search provider. */
export function buildSelectOp(id) {
    return { op: 'set', path: ['searchProvider'], value: id };
}
/**
 * Read one settings namespace descriptor from `describe`, supporting both the
 * host array shape and the remote `{ namespaces }` wrapper.
 *
 * @param settings - settings service, when available.
 * @param ns - namespace id.
 * @returns plain value and revision, or undefined when unreadable.
 */
export function readNamespaceDescriptor(settings, ns) {
    if (settings === undefined || typeof settings.describe !== 'function')
        return undefined;
    let described;
    try {
        described = settings.describe({ redactSecrets: true });
    }
    catch {
        return undefined;
    }
    const rows = Array.isArray(described)
        ? described
        : isPlainObject(described) && Array.isArray(described.namespaces)
            ? described.namespaces
            : [];
    for (const row of rows) {
        if (!isPlainObject(row) || row.ns !== ns)
            continue;
        const value = isPlainObject(row.value) ? row.value : {};
        const revision = typeof row.revision === 'number' ? row.revision : 0;
        return { value, revision };
    }
    return undefined;
}
/** Resolve the settings service through the host service reader. */
export function settingsServiceOf(serviceOf) {
    if (serviceOf === undefined)
        return undefined;
    let value;
    try {
        value = serviceOf('settings');
    }
    catch {
        return undefined;
    }
    if (value === null || (typeof value !== 'object' && typeof value !== 'function'))
        return undefined;
    return value;
}
/** Return why settings writes are unavailable, or undefined when they are available. */
export function settingsProblem(settings) {
    if (settings === undefined)
        return 'settings service unavailable';
    if (settings.writable === false)
        return 'settings are not writable';
    if (typeof settings.mutate !== 'function')
        return 'settings service cannot mutate namespaces';
    return undefined;
}
/**
 * Apply path operations to one settings namespace using its current revision.
 *
 * @param settings - settings service.
 * @param ns - namespace id.
 * @param ops - ordered path operations.
 * @returns ok or an unavailable/error outcome with reason.
 */
export async function applySettingsOps(settings, ns, ops) {
    const problem = settingsProblem(settings);
    if (problem !== undefined || settings === undefined) {
        return { ok: false, action: 'unavailable', reason: problem ?? 'settings service unavailable' };
    }
    const descriptor = readNamespaceDescriptor(settings, ns);
    if (descriptor === undefined) {
        return { ok: false, action: 'unavailable', reason: `settings namespace "${ns}" unavailable` };
    }
    try {
        await settings.mutate?.(ns, ops, descriptor.revision);
        return { ok: true };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const bounded = message.length > 200 ? `${message.slice(0, 200)}...` : message;
        return { ok: false, action: 'error', reason: `settings mutation failed: ${bounded}` };
    }
}
/** Read the selected search provider from the web settings namespace. */
export function selectedProviderOf(settings) {
    const value = readNamespaceDescriptor(settings, WEB_NAMESPACE)?.value.searchProvider;
    return typeof value === 'string' && value !== '' ? value : null;
}
/** Check one credential name through the optional readiness probe. */
export async function keyReadyOf(keyReady, envName) {
    if (keyReady === undefined)
        return undefined;
    if (envName === '')
        return false;
    try {
        return await keyReady(envName);
    }
    catch {
        return false;
    }
}
/**
 * Build the warnings of selecting a provider that is disabled or lacks a key.
 *
 * @param id - provider id.
 * @param entry - effective enabled flag and credential name.
 * @param keyReady - optional credential readiness probe.
 * @returns warning list, empty when selection is clean.
 */
export async function selectionWarnings(id, entry, keyReady) {
    const warnings = [];
    if (!entry.enabled) {
        warnings.push(`provider "${id}" is disabled; enable it with action "set" and enabled: true`);
    }
    const ready = await keyReadyOf(keyReady, entry.apiKeyEnv);
    if (ready === false) {
        warnings.push(entry.apiKeyEnv === ''
            ? `provider "${id}" has no apiKeyEnv configured`
            : `no credential found for "${entry.apiKeyEnv}"`);
    }
    return warnings;
}
