/** Bundles the profile ships by default; never community plugins to audit. */
export declare const INBOX_BUNDLES: ReadonlySet<string>;
/** A resolved profile name and the directory its manifest lives in. */
export interface ActiveProfile {
    readonly name: string;
    readonly dir: string;
}
/**
 * Whether a name is usable as a DSH profile name.
 *
 * @param name - candidate profile name.
 * @returns true when the name is a plain, traversal-free profile name.
 */
export declare function isProfileName(name: string): boolean;
/**
 * Read a host-published `{ name, dir }` pair, or undefined when unusable.
 *
 * @param value - unknown service payload.
 * @returns the narrowed profile, or undefined.
 */
export declare function hostProfile(value: unknown): ActiveProfile | undefined;
/**
 * Resolve the directory of a named profile under the DSH home.
 *
 * @param profile - profile name.
 * @param env - environment carrying the optional `DSH_HOME` override.
 * @returns the absolute profile directory.
 */
export declare function resolveProfileDir(profile: string, env?: NodeJS.ProcessEnv): string;
/**
 * Resolve the profile this host process serves.
 *
 * The desktop shell profile wins, then the launcher's `profileContext`
 * (published directly or under `current`), then the `--profile` flag,
 * then the `web` default.
 *
 * @param get - typed service accessor over the plugin context.
 * @param argv - process arguments.
 * @param env - environment carrying the optional `DSH_HOME` override.
 * @returns the active profile name and directory.
 */
export declare function resolveActiveProfile(get: (name: string) => unknown, argv?: readonly string[], env?: NodeJS.ProcessEnv): ActiveProfile;
/**
 * List the community plugins a profile declares, name to install spec.
 *
 * @param profileDir - the profile directory holding `package.json`.
 * @returns dependency name to spec, without the in-box bundles.
 * @throws when the profile or its manifest cannot be read.
 */
export declare function readInstalled(profileDir: string): Record<string, string>;
