import type { PluginContext } from './types.js';
/**
 * Read the effective configuration, merging live settings over the fallback.
 *
 * @param ctx - plugin context; `settings` is optional.
 * @param ns - profile entry id of this plugin.
 * @param fallback - the config handed to `apply`.
 * @returns effective configuration.
 */
export declare function liveConfig<T>(ctx: PluginContext, ns: string, fallback: T): T;
/** Clear the cache (tests only). */
export declare function resetLiveConfig(): void;
