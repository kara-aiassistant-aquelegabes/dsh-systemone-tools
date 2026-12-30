/**
 * Overlay file for custom web search providers and provider overrides.
 *
 * The Host config schema keeps the built-in providers and their form switches
 * at fixed paths. Custom provider instances and the fields that are not form
 * switches live in a JSON file managed by `systemone_web_search_config`, so an
 * agent can add or change providers without editing the profile patch. Only
 * credential names are stored; API key values never enter this file.
 *
 * @module @kara/dsh-systemone-tools/web-search/overlay
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { WEB_SEARCH_PROVIDER_DEFAULTS } from './defaults.js';
import type { WebSearchConfig, WebSearchConfigError, WebSearchProviderEntryConfig } from './types.js';

/** Accepted pattern of a provider configuration id. */
const PROVIDER_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{1,63}$/;

/** Overlay file content: provider entries keyed by id. */
export interface WebSearchOverlay {
  readonly providers: Record<string, Record<string, unknown>>;
}

/** Result of reading the overlay file, including bounded parse errors. */
export interface WebSearchOverlayRead {
  readonly providers: Record<string, Record<string, unknown>>;
  readonly errors: readonly WebSearchConfigError[];
}

/** Result of merging the Host configuration with the overlay file. */
export interface EffectiveWebSearchConfig {
  readonly config: WebSearchConfig;
  readonly providers: Record<string, Record<string, unknown>>;
  readonly errors: readonly WebSearchConfigError[];
}

/** Whether a value is a plain object whose keys can be read. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Resolve the default overlay path from `$DSH_HOME` or the user home. */
export function defaultWebSearchFile(): string {
  const home = typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME.trim() !== ''
    ? process.env.DSH_HOME.trim()
    : path.join(os.homedir(), '.dsh');
  return path.join(home, 'systemone', 'web-search.json');
}

/** Resolve the overlay file path from the effective configuration. */
export function webSearchFilePath(config: { readonly webSearch?: { readonly file?: unknown } } | undefined): string {
  const file = config?.webSearch?.file;
  if (typeof file === 'string' && file.trim() !== '') return path.resolve(file.trim());
  return defaultWebSearchFile();
}

/**
 * Read the overlay file without throwing.
 *
 * A missing or empty file is an empty overlay; malformed JSON or a malformed
 * providers object becomes an error row and keeps the built-in configuration
 * usable.
 *
 * @param filePath - overlay file path.
 * @returns normalized overlay providers and read errors.
 */
export function readWebSearchOverlay(filePath: string): WebSearchOverlayRead {
  let text: string;
  try {
    if (!fs.existsSync(filePath)) return { providers: {}, errors: [] };
    text = fs.readFileSync(filePath, 'utf8');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException | undefined)?.code ?? 'read failed';
    return { providers: {}, errors: [{ id: 'overlay', message: `web search overlay could not be read (${code})` }] };
  }
  if (text.trim() === '') return { providers: {}, errors: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { providers: {}, errors: [{ id: 'overlay', message: 'web search overlay is not valid JSON' }] };
  }
  if (!isRecord(parsed) || !isRecord(parsed.providers)) {
    return { providers: {}, errors: [{ id: 'overlay', message: 'web search overlay must contain a providers object' }] };
  }
  const providers: Record<string, Record<string, unknown>> = {};
  const errors: WebSearchConfigError[] = [];
  for (const [id, entry] of Object.entries(parsed.providers)) {
    if (!PROVIDER_ID_PATTERN.test(id)) {
      errors.push({ id, message: 'web search overlay provider id is invalid' });
      continue;
    }
    if (!isRecord(entry)) {
      errors.push({ id, message: 'web search overlay provider entry must be an object' });
      continue;
    }
    providers[id] = { ...entry };
  }
  return { providers, errors };
}

/**
 * Write the overlay file atomically.
 *
 * @param filePath - overlay file path.
 * @param providers - complete provider map to persist.
 */
export function writeWebSearchOverlay(
  filePath: string,
  providers: Record<string, Record<string, unknown>>,
): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporary = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify({ providers }, null, 2)}\n`, 'utf8');
  fs.renameSync(temporary, filePath);
}

/** Merge two raw provider entries, preserving nested option objects for the same adapter. */
function mergeEntry(
  base: Record<string, unknown>,
  overlay: Record<string, unknown>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...base, ...overlay };
  const baseAdapter = typeof base.adapter === 'string' ? base.adapter.trim() : '';
  const overlayAdapter = typeof overlay.adapter === 'string' ? overlay.adapter.trim() : '';
  if (overlayAdapter !== '' && baseAdapter !== '' && overlayAdapter !== baseAdapter) {
    merged.options = isRecord(overlay.options) ? { ...overlay.options } : {};
  } else if (isRecord(base.options) && isRecord(overlay.options)) {
    merged.options = { ...base.options, ...overlay.options };
  }
  return merged;
}

/**
 * Merge the Host configuration and overlay provider entries.
 *
 * Built-in providers always keep the enabled flag from the Host configuration,
 * because that is the field the settings form and the live switch own. Custom
 * providers take all fields from the overlay; an overlay entry for a custom id
 * merges over any configuration entry of the same id.
 *
 * @param config - Host web search section, when present.
 * @param overlayProviders - provider entries read from the overlay file.
 * @returns merged configuration with the same section shape.
 */
export function mergeWebSearchConfig(
  config: WebSearchConfig | undefined,
  overlayProviders: Record<string, Record<string, unknown>>,
): WebSearchConfig {
  const merged: Record<string, Record<string, unknown>> = {};
  const configProviders: Record<string, unknown> | undefined = isRecord(config?.providers)
    ? config.providers
    : undefined;
  if (configProviders === undefined) {
    for (const [id, entry] of Object.entries(WEB_SEARCH_PROVIDER_DEFAULTS)) {
      merged[id] = { ...entry, options: { ...entry.options } };
    }
  }
  for (const [id, raw] of Object.entries(configProviders ?? {})) {
    if (!isRecord(raw)) continue;
    const fallback = WEB_SEARCH_PROVIDER_DEFAULTS[id];
    const entry = fallback === undefined ? { ...raw } : mergeEntry({ ...fallback, options: { ...fallback.options } }, raw);
    if (Object.hasOwn(WEB_SEARCH_PROVIDER_DEFAULTS, id)) {
      entry.enabled = raw.enabled === true;
    }
    merged[id] = entry;
  }
  for (const [id, raw] of Object.entries(overlayProviders)) {
    if (!isRecord(raw)) continue;
    if (Object.hasOwn(WEB_SEARCH_PROVIDER_DEFAULTS, id) && configProviders !== undefined && !Object.hasOwn(configProviders, id)) {
      continue;
    }
    const base = merged[id];
    const entry = base === undefined ? { ...raw } : mergeEntry(base, raw);
    if (Object.hasOwn(WEB_SEARCH_PROVIDER_DEFAULTS, id)) {
      const hostEntry = configProviders?.[id];
      entry.enabled = isRecord(hostEntry) ? hostEntry.enabled === true : false;
    }
    merged[id] = entry;
  }
  return {
    ...(typeof config?.file === 'string' ? { file: config.file } : {}),
    providers: merged as unknown as Record<string, WebSearchProviderEntryConfig>,
  };
}

/**
 * Read the overlay and merge it with the Host configuration.
 *
 * @param config - Host web search section, when present.
 * @param filePath - overlay file path.
 * @returns effective configuration, raw overlay providers and read errors.
 */
export function effectiveWebSearchConfig(
  config: WebSearchConfig | undefined,
  filePath: string,
): EffectiveWebSearchConfig {
  const overlay = readWebSearchOverlay(filePath);
  return {
    config: mergeWebSearchConfig(config, overlay.providers),
    providers: overlay.providers,
    errors: overlay.errors,
  };
}
