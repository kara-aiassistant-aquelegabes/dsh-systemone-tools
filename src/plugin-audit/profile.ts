/**
 * Profile resolution and installed-plugin listing for the audit scanner.
 *
 * The active profile comes from the host services when they name one (the
 * desktop shell, then the launcher), then from the `--profile` argument,
 * then the `web` default, mirroring the standalone trust scanner. All of it
 * is read-only: this module never installs, removes or writes anything.
 *
 * @module @kara/dsh-systemone-tools/plugin-audit/profile
 */
import fs from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

/** Bundles the profile ships by default; never community plugins to audit. */
export const INBOX_BUNDLES: ReadonlySet<string> = new Set([
  '@deepseek-ai/dsh-base',
  '@deepseek-ai/dsh-web-app',
  '@deepseek-ai/dsh-headless',
]);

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
export function isProfileName(name: string): boolean {
  return name !== '' && name !== '.' && name !== '..' && name !== 'node_modules'
    && !name.includes('/') && !name.includes('\\') && !name.includes('\0');
}

/**
 * Read a host-published `{ name, dir }` pair, or undefined when unusable.
 *
 * @param value - unknown service payload.
 * @returns the narrowed profile, or undefined.
 */
export function hostProfile(value: unknown): ActiveProfile | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { name, dir } = value as { name?: unknown; dir?: unknown };
  if (typeof name !== 'string' || typeof dir !== 'string') return undefined;
  const trimmedName = name.trim();
  const trimmedDir = dir.trim();
  if (!isProfileName(trimmedName) || !path.isAbsolute(trimmedDir)) return undefined;
  return { name: trimmedName, dir: trimmedDir };
}

/**
 * Resolve the directory of a named profile under the DSH home.
 *
 * @param profile - profile name.
 * @param env - environment carrying the optional `DSH_HOME` override.
 * @returns the absolute profile directory.
 */
export function resolveProfileDir(profile: string, env: NodeJS.ProcessEnv = process.env): string {
  const home = env.DSH_HOME ?? path.join(homedir(), '.dsh');
  return path.join(home, 'profiles', profile);
}

/**
 * Read the `--profile` value from an argument list.
 *
 * @param argv - process arguments.
 * @returns the flag value, or undefined.
 */
function argvProfile(argv: readonly string[]): string | undefined {
  const flag = argv.indexOf('--profile');
  if (flag === -1) return undefined;
  const value = argv[flag + 1];
  return value !== undefined && !value.startsWith('-') && isProfileName(value) ? value : undefined;
}

/**
 * Read the `current` field of a host profile service payload.
 *
 * @param get - typed service accessor over the plugin context.
 * @param serviceName - service to read.
 * @returns the narrowed profile the service publishes, when any.
 */
function currentOf(get: (name: string) => unknown, serviceName: string): ActiveProfile | undefined {
  const service = get(serviceName);
  if (typeof service !== 'object' || service === null) return undefined;
  return hostProfile((service as { current?: unknown }).current);
}

/**
 * Resolve the profile this host process serves.
 *
 * The desktop shell profile wins, then the launcher's `profileContext`,
 * then the `--profile` flag, then the `web` default.
 *
 * @param get - typed service accessor over the plugin context.
 * @param argv - process arguments.
 * @param env - environment carrying the optional `DSH_HOME` override.
 * @returns the active profile name and directory.
 */
export function resolveActiveProfile(
  get: (name: string) => unknown,
  argv: readonly string[] = process.argv,
  env: NodeJS.ProcessEnv = process.env,
): ActiveProfile {
  const shellProfile = currentOf(get, 'desktopProfiles');
  if (shellProfile !== undefined) return shellProfile;
  const launched = currentOf(get, 'profileContext');
  if (launched !== undefined) return launched;
  const name = argvProfile(argv) ?? 'web';
  return { name, dir: resolveProfileDir(name, env) };
}

/**
 * List the community plugins a profile declares, name to install spec.
 *
 * @param profileDir - the profile directory holding `package.json`.
 * @returns dependency name to spec, without the in-box bundles.
 * @throws when the profile or its manifest cannot be read.
 */
export function readInstalled(profileDir: string): Record<string, string> {
  const pkgPath = path.join(profileDir, 'package.json');
  if (!fs.existsSync(profileDir)) {
    throw new Error(`profile directory does not exist: ${profileDir}`);
  }
  if (!fs.existsSync(pkgPath)) {
    throw new Error(`profile package.json missing: ${pkgPath}`);
  }
  let manifest: { dependencies?: Record<string, string> };
  try {
    manifest = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { dependencies?: Record<string, string> };
  } catch (error) {
    throw new Error(`profile package.json corrupt: ${error instanceof Error ? error.message : String(error)}`);
  }
  const installed: Record<string, string> = {};
  for (const [name, spec] of Object.entries(manifest.dependencies ?? {})) {
    if (!INBOX_BUNDLES.has(name)) installed[name] = spec;
  }
  return installed;
}
