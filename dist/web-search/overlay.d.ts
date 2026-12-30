import type { WebSearchConfig, WebSearchConfigError } from './types.js';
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
/** Resolve the default overlay path from `$DSH_HOME` or the user home. */
export declare function defaultWebSearchFile(): string;
/** Resolve the overlay file path from the effective configuration. */
export declare function webSearchFilePath(config: {
    readonly webSearch?: {
        readonly file?: unknown;
    };
} | undefined): string;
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
export declare function readWebSearchOverlay(filePath: string): WebSearchOverlayRead;
/**
 * Write the overlay file atomically.
 *
 * @param filePath - overlay file path.
 * @param providers - complete provider map to persist.
 */
export declare function writeWebSearchOverlay(filePath: string, providers: Record<string, Record<string, unknown>>): void;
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
export declare function mergeWebSearchConfig(config: WebSearchConfig | undefined, overlayProviders: Record<string, Record<string, unknown>>): WebSearchConfig;
/**
 * Read the overlay and merge it with the Host configuration.
 *
 * @param config - Host web search section, when present.
 * @param filePath - overlay file path.
 * @returns effective configuration, raw overlay providers and read errors.
 */
export declare function effectiveWebSearchConfig(config: WebSearchConfig | undefined, filePath: string): EffectiveWebSearchConfig;
