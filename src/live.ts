/**
 * Live configuration.
 *
 * The profile patch reloads live, but the gate listeners stay mounted for the
 * lifetime of the plugin instance. Reading the entry's current value from the
 * settings service on every call is what makes "turn this gate off" take
 * effect without a restart, and what makes it take effect even if the loader
 * decides not to re-apply the plugin.
 *
 * The settings service hands back only the fields its form projects, so a
 * section it mentions can arrive holding a single key. A shallow spread
 * replaced the whole section and dropped everything the form does not show:
 * measured on 2026-11-17, one saved form deleted `enabled` from `bashRisk`,
 * `conclusion` and `injection`, and the gates went silent. Nested objects
 * therefore merge; arrays and scalars replace.
 */
import { tunables } from './config-loader.js';
import type { PluginContext, SettingsService } from './types.js';

interface CacheEntry {
  at: number;
  value: unknown;
  ns: string | undefined;
}

let cached: CacheEntry = { at: 0, value: undefined, ns: undefined };

/**
 * Whether a value is a plain object whose keys can be merged.
 *
 * @param value - value to inspect.
 * @returns true for non-array objects.
 */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Merge the live value over the base section by section.
 *
 * @param base - composition value, schema defaults already applied.
 * @param live - value the settings service reports for the namespace.
 * @returns merged value.
 */
function merge(base: unknown, live: unknown): unknown {
  if (!isPlainObject(base) || !isPlainObject(live)) return live;
  const result: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(live)) {
    if (value === undefined) continue;
    result[key] = merge(base[key], value);
  }
  return result;
}

/**
 * Read the effective configuration, merging live settings over the fallback.
 *
 * @param ctx - plugin context; `settings` is optional.
 * @param ns - profile entry id of this plugin.
 * @param fallback - the config handed to `apply`.
 * @returns effective configuration.
 */
export function liveConfig<T>(ctx: PluginContext, ns: string, fallback: T): T {
  const now = Date.now();
  if (cached.ns === ns && now - cached.at < tunables.liveConfig.ttlMs && cached.value !== undefined) {
    return cached.value as T;
  }
  let value: unknown = fallback;
  try {
    const settings = typeof ctx.get === 'function' ? (ctx.get('settings') as SettingsService | undefined) : undefined;
    const described = settings?.describe?.({ redactSecrets: true });
    const entry = Array.isArray(described)
      ? (described as unknown[]).find((item) => {
          const record = isPlainObject(item) ? item : undefined;
          return record?.ns === ns;
        })
      : undefined;
    const entryRecord = isPlainObject(entry) ? entry : undefined;
    if (entryRecord?.value !== null && typeof entryRecord?.value === 'object') {
      value = merge(fallback, entryRecord.value);
    }
  } catch {
    // Settings unavailable: keep the apply-time configuration.
  }
  cached = { at: now, value, ns };
  return value as T;
}

/** Clear the cache (tests only). */
export function resetLiveConfig(): void {
  cached = { at: 0, value: undefined, ns: undefined };
}
