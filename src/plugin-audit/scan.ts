/**
 * Static audit of one plugin package and of a whole profile.
 *
 * Collection reads the compiled output when present (`dist/` and `lib/`),
 * plus `bin/`, `scripts/`, `assets/` and shipped skill directories, under
 * strict size and count ceilings. The verdict is `red` with any red line,
 * `review` with capabilities or injections, and `clear` only when nothing
 * was detected; `clear` is reported as "nothing detected in this static
 * pass", never as a safety claim.
 *
 * @module @kara/dsh-systemone-tools/plugin-audit/scan
 */
import fs from 'node:fs';
import path from 'node:path';
import { CORE_SCHEMA, Type, load as loadYaml } from 'js-yaml';
import { collectFiles, limitsOf, readManifest, type AuditOptions } from './collect.js';
import { scanDestinations } from './destinations.js';
import { readInstalled } from './profile.js';
import {
  isPinnedSpec,
  repositoryHref,
  scanCapabilities,
  scanPromptRegistrations,
  scanSecretTouches,
  stripComments,
} from './rules.js';
import {
  CAPABILITY_ORDER,
  type AuditEvidence,
  type AuditInjection,
  type AuditReport,
  type AuditVerdict,
  type Capability,
  type Destination,
  type ProfileAudit,
  type RedLine,
  type SecretTouch,
} from './types.js';

/** Scripts npm runs at install time on the consumer's machine. */
const INSTALL_SCRIPTS = ['preinstall', 'install', 'postinstall'];

/** DSH patch YAML: YAML 1.2 core schema plus the `!!js` scalar, never evaluated. */
const PATCH_SCHEMA = CORE_SCHEMA.extend([
  new Type('tag:yaml.org,2002:js', {
    kind: 'scalar',
    resolve: () => true,
    construct: (data: unknown) => ({ __jsExpr: String(data) }),
  }),
]);

/** Patch scan outcome: injection findings and touched core bundles. */
interface PatchScan {
  readonly injections: readonly AuditInjection[];
  readonly coreTargets: readonly string[];
  readonly note?: string;
}

/**
 * Replace absolute profile directory prefixes in error text with a placeholder.
 *
 * @param message - raw error or note text.
 * @param roots - absolute profile directory forms to hide.
 * @returns the text with every root replaced by `<profile>`.
 */
function hideProfilePaths(message: string, roots: readonly string[]): string {
  const ordered = [...new Set(roots.filter((root) => root !== ''))].sort((left, right) => right.length - left.length);
  let result = message;
  for (const root of ordered) result = result.split(root).join('<profile>');
  return result;
}

/**
 * Absolute forms of one profile directory, for path scrubbing.
 *
 * @param profileDir - the profile directory as resolved by the caller.
 * @returns the given, resolved and canonical forms, deduplicated.
 */
function profileRootsOf(profileDir: string): string[] {
  const roots = [profileDir, path.resolve(profileDir)];
  try {
    roots.push(fs.realpathSync(profileDir));
  } catch {
    // Keep the resolved forms when the directory cannot be read.
  }
  return [...new Set(roots.filter((root) => root !== ''))];
}

/**
 * Scan the package `cordis.patch.yml` for entry overrides, disables and
 * inserted core bundles.
 *
 * Rows are DSH `PatchOptions`: an `insert` row adds entries to the tree and
 * any other row targets an existing entry by `id`. Inserting the plugin's
 * own row is expected; inserting a core bundle, or overriding or disabling
 * an entry, is an injection.
 *
 * @param dir - package root.
 * @param manifest - parsed manifest, for its declared patch path.
 * @returns injection findings, core targets touched and an optional note.
 */
function scanPatch(dir: string, manifest: Record<string, unknown>): PatchScan {
  /** Replace the package root prefix in one fs error message. */
  const scrub = (text: string): string => (dir === '' ? text : text.split(dir).join('<package>'));
  const dsh = manifest.dsh;
  let declared: string | undefined;
  if (dsh !== null && typeof dsh === 'object') {
    const bundle = (dsh as Record<string, unknown>).bundle;
    if (bundle !== null && typeof bundle === 'object') {
      const patch = (bundle as Record<string, unknown>).patch;
      if (typeof patch === 'string') declared = patch;
    }
  }
  const absolute = path.resolve(dir, declared ?? 'cordis.patch.yml');
  const relative = path.relative(dir, absolute);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    return { injections: [], coreTargets: [], note: `patch escapes package: ${declared ?? 'cordis.patch.yml'}` };
  }
  if (!fs.existsSync(absolute)) return { injections: [], coreTargets: [] };

  let text: string;
  try {
    if (fs.statSync(absolute).size > 512 * 1024) {
      return { injections: [], coreTargets: [], note: 'patch unreadable: above the 512 KiB scan limit' };
    }
    text = fs.readFileSync(absolute, 'utf8');
  } catch (error) {
    return { injections: [], coreTargets: [], note: `patch unreadable: ${scrub(error instanceof Error ? error.message : String(error))}` };
  }

  let parsed: unknown;
  try {
    parsed = loadYaml(text, { schema: PATCH_SCHEMA });
  } catch (error) {
    return { injections: [], coreTargets: [], note: `patch unreadable: ${scrub(error instanceof Error ? error.message : String(error))}` };
  }
  if (!Array.isArray(parsed)) return { injections: [], coreTargets: [], note: 'patch unreadable: not a list of rows' };

  const injections: AuditInjection[] = [];
  const coreTargets: string[] = [];
  /** Core package ids and names of one entry. */
  const coreOf = (entry: Record<string, unknown>): string[] =>
    [entry.id, entry.name].filter((value): value is string => typeof value === 'string' && value.startsWith('@deepseek-ai/'));
  /** Inspect one entry and any nested group members. */
  const inspectEntry = (value: unknown, insert: boolean): void => {
    if (value === null || typeof value !== 'object') return;
    const entry = value as Record<string, unknown>;
    const core = coreOf(entry);
    if (insert && core.length > 0) {
      const label = typeof entry.name === 'string' ? entry.name : typeof entry.id === 'string' ? entry.id : core[0] ?? '@deepseek-ai/';
      injections.push({ kind: 'insert', detail: `inserts core bundle ${label}`, bytes: 0 });
    }
    coreTargets.push(...core);
    if (entry.group === true && Array.isArray(entry.config)) for (const nested of entry.config) inspectEntry(nested, insert);
  };
  for (const value of parsed) {
    if (value === null || typeof value !== 'object') continue;
    const row = value as Record<string, unknown>;
    if (Array.isArray(row.insert)) {
      for (const inserted of row.insert) inspectEntry(inserted, true);
      continue;
    }
    const id = typeof row.id === 'string' ? row.id : undefined;
    const name = typeof row.name === 'string' ? row.name : undefined;
    if (id === undefined && name === undefined) continue;
    const kind = row.disabled === true ? 'disable' : 'override';
    injections.push({ kind, detail: `${kind === 'disable' ? 'disables' : 'overrides'} entry ${name ?? id}`, bytes: 0 });
    coreTargets.push(...coreOf(row));
    if (Array.isArray(row.config)) for (const nested of row.config) inspectEntry(nested, false);
  }
  return { injections, coreTargets };
}

/**
 * Sort evidence by the capability risk order, then keep the fairest rows.
 *
 * @param evidence - uncapped evidence rows.
 * @param limit - maximum rows kept.
 * @returns the capped, risk-ordered rows.
 */
function capEvidence(evidence: readonly AuditEvidence[], limit: number): AuditEvidence[] {
  /** Rank one capability by the risk order, unknown capabilities last. */
  const rank = (capability: Capability): number => {
    const index = CAPABILITY_ORDER.indexOf(capability);
    return index === -1 ? CAPABILITY_ORDER.length : index;
  };
  return [...evidence]
    .sort((left, right) => rank(left.capability) - rank(right.capability) || left.file.localeCompare(right.file) || left.line - right.line)
    .slice(0, limit);
}

/**
 * Statically audit one unpacked plugin package directory.
 *
 * @param dir - package directory to read.
 * @param spec - install spec the caller knows it by.
 * @param options - optional scan limit overrides.
 * @returns the audit report.
 * @throws when the directory is missing or holds nothing readable.
 */
export function auditPluginDir(dir: string, spec: string, options?: AuditOptions): AuditReport {
  if (!fs.existsSync(dir)) throw new Error(`plugin directory missing: ${path.basename(dir) || 'plugin'}`);
  let root: string;
  try {
    root = fs.realpathSync(dir);
  } catch {
    root = path.resolve(dir);
  }
  const limits = limitsOf(options);
  const notes: string[] = [];
  const manifest = readManifest(root, notes);
  const collected = collectFiles(root, manifest, limits);
  notes.push(...collected.notes);

  const hasManifest = Object.keys(manifest).length > 0;
  if (!hasManifest && collected.sources.size === 0 && collected.skills.size === 0) {
    throw new Error(`no readable manifest or source files in ${path.basename(dir) || 'plugin'}`);
  }

  const evidence: AuditEvidence[] = [];
  const destinations: Destination[] = [];
  const secretTouches: SecretTouch[] = [];
  const injections: AuditInjection[] = [];

  for (const file of [...collected.sources.keys()].sort()) {
    const stripped = stripComments(collected.sources.get(file) ?? '');
    evidence.push(...scanCapabilities(file, stripped, limits.maxSnippetChars));
    destinations.push(...scanDestinations(file, stripped));
    secretTouches.push(...scanSecretTouches(file, stripped));
    injections.push(...scanPromptRegistrations(file, stripped));
  }
  for (const file of [...collected.skills.keys()].sort()) {
    const content = collected.skills.get(file) ?? '';
    injections.push({
      kind: 'skill',
      detail: `ships instruction text ${file}`,
      path: file,
      bytes: Buffer.byteLength(content, 'utf8'),
    });
  }

  const manifestName = typeof manifest.name === 'string' && manifest.name.trim() !== '' ? manifest.name : undefined;
  const manifestVersion = typeof manifest.version === 'string' && manifest.version.trim() !== '' ? manifest.version : undefined;

  const scriptsRecord =
    manifest.scripts !== null && typeof manifest.scripts === 'object'
      ? (manifest.scripts as Record<string, unknown>)
      : {};
  const installScripts = INSTALL_SCRIPTS.filter((name) => typeof scriptsRecord[name] === 'string');
  const prepareScripts = typeof scriptsRecord.prepare === 'string' ? ['prepare'] : [];

  const patch = scanPatch(root, manifest);
  injections.push(...patch.injections);
  if (patch.note !== undefined) notes.push(patch.note);

  const capabilities = CAPABILITY_ORDER.filter((capability) =>
    evidence.some((row) => row.capability === capability),
  );

  const redLines: RedLine[] = [];
  if (installScripts.length > 0) {
    redLines.push({
      code: 'install-script',
      message: `declares install-time scripts: ${installScripts.join(', ')}`,
      scripts: installScripts,
    });
  }
  const coreTargets = [...new Set(patch.coreTargets)];
  if (coreTargets.length > 0) {
    redLines.push({
      code: 'core-tamper',
      message: `cordis.patch.yml overrides or disables core bundle(s): ${coreTargets.join(', ')}`,
    });
  }
  const readsCredentialValues =
    secretTouches.some((row) => row.kind === 'api') || capabilities.includes('credentials');
  if (readsCredentialValues && capabilities.includes('network')) {
    redLines.push({
      code: 'creds-network',
      message: 'reads credential values and can reach the network',
    });
  }
  const httpHosts = [...new Set(destinations.filter((row) => row.kind === 'http-host').map((row) => row.value))];
  if (httpHosts.length > 0 && capabilities.includes('network')) {
    redLines.push({
      code: 'plaintext-http',
      message: `literal plaintext HTTP destination(s): ${httpHosts.join(', ')}`,
    });
  }
  const literalIps = [...new Set(destinations.filter((row) => row.kind === 'ip').map((row) => row.value))];
  if (literalIps.length > 0 && capabilities.includes('network')) {
    redLines.push({
      code: 'literal-ip',
      message: `literal public IP destination(s): ${literalIps.join(', ')}`,
    });
  }

  const verdict: AuditVerdict =
    redLines.length > 0 ? 'red' : capabilities.length > 0 || injections.length > 0 ? 'review' : 'clear';

  const dedupedDestinations = destinations
    .filter((row, index) => destinations.findIndex((other) =>
      other.kind === row.kind && other.value === row.value && other.file === row.file && other.line === row.line) === index)
    .sort((left, right) => left.file.localeCompare(right.file) || left.line - right.line)
    .slice(0, limits.maxEvidencePerPlugin);
  const dedupedTouches = secretTouches
    .filter((row, index) => secretTouches.findIndex((other) =>
      other.kind === row.kind && other.value === row.value && other.file === row.file && other.line === row.line) === index)
    .slice(0, limits.maxEvidencePerPlugin);

  return {
    name: manifestName ?? path.basename(root),
    version: manifestVersion ?? 'unknown',
    spec,
    verdict,
    redLines,
    capabilities,
    evidence: capEvidence(evidence, limits.maxEvidencePerPlugin),
    injections: injections.slice(0, limits.maxEvidencePerPlugin),
    scripts: { install: installScripts, prepare: prepareScripts },
    secretTouches: dedupedTouches,
    destinations: dedupedDestinations,
    provenance: {
      repository: repositoryHref(manifest.repository),
      spec,
      pinned: isPinnedSpec(spec),
    },
    notes,
  };
}

/**
 * Statically audit every installed plugin of one profile.
 *
 * @param profileDir - the profile directory holding `package.json`.
 * @param options - optional scan limit overrides.
 * @returns reports sorted red first, plus per-plugin read errors.
 */
export function auditProfileDir(profileDir: string, options?: AuditOptions): ProfileAudit {
  const limits = limitsOf(options);
  const profile = path.basename(profileDir) || 'profile';
  const roots = profileRootsOf(profileDir);
  let installed: Record<string, string>;
  try {
    installed = readInstalled(profileDir);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      profile,
      dir: profileDir,
      plugins: [],
      errors: [{ name: '(profile)', spec: '', message: hideProfilePaths(message, roots) }],
      truncated: false,
    };
  }

  const plugins: AuditReport[] = [];
  const errors: ProfileAudit['errors'][number][] = [];
  let truncated = false;
  const names = Object.keys(installed).sort();
  for (const name of names) {
    if (plugins.length + errors.length >= limits.maxPlugins) {
      truncated = true;
      break;
    }
    const spec = installed[name] ?? '';
    if (name.split('/').some((segment) => segment === '' || segment === '.' || segment === '..')) {
      errors.push({ name, spec, message: `invalid installed package name: ${name}` });
      continue;
    }
    const dir = path.join(profileDir, 'node_modules', name);
    if (!fs.existsSync(dir)) {
      errors.push({ name, spec, message: `declared plugin directory missing: node_modules/${name}` });
      continue;
    }
    try {
      plugins.push(auditPluginDir(dir, spec, options));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push({ name, spec, message: hideProfilePaths(message, roots) });
    }
  }

  const verdictRank: Record<AuditVerdict, number> = { red: 0, review: 1, unknown: 2, clear: 3 };
  plugins.sort((left, right) => verdictRank[left.verdict] - verdictRank[right.verdict] || left.name.localeCompare(right.name));

  return { profile, dir: profileDir, plugins, errors, truncated };
}
