/**
 * Web search settings checks: registry reconciliation, failures and service shapes.
 *
 * Everything runs offline: the web service search registry is a local fake map,
 * the settings service is an in-memory namespace store with revisions, and the
 * overlay file lives in a temporary directory.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Config } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import { writeWebSearchOverlay } from '../dist/web-search/overlay.js';
import type { ConfigShape, SettingsPathOp, SettingsService } from '../src/types.ts';
import type { WebSearchProviderLike } from '../src/web-search/types.ts';
import type { SelftestEnv } from './selftest-conclusion.ts';
import type { FakeContext, FakeTool } from './harness-types.ts';
import { applyPlugin, createFakeContext } from './harness.ts';

/** Fake web service extension that records search provider registrations. */
export interface SearchWeb {
  searchProviders: Map<string, WebSearchProviderLike>;
  registerSearchProvider(provider: WebSearchProviderLike): () => void;
}

/** Fake settings service over mutable namespaces with revisions and recorded calls. */
export interface FakeSettings extends SettingsService {
  state: Map<string, { value: Record<string, unknown>; revision: number }>;
  calls: Array<{ ns: string; ops: readonly SettingsPathOp[]; revision: number | undefined }>;
}

/** Class-shaped settings service with a non-Object prototype, like the host one. */
class ClassSettingsService {
  readonly inner: FakeSettings;
  readonly writable: boolean;

  /** Wrap one fake settings service in a class instance. */
  constructor(inner: FakeSettings) {
    this.inner = inner;
    this.writable = inner.writable !== false;
  }

  /** Delegate namespace description to the wrapped service. */
  describe(options: { redactSecrets: boolean }): unknown {
    return this.inner.describe?.(options);
  }

  /** Delegate one namespace mutation to the wrapped service. */
  async mutate(ns: string, ops: readonly SettingsPathOp[], expectedRevision?: number): Promise<void> {
    if (this.inner.mutate === undefined) throw new Error('mutate missing');
    await this.inner.mutate(ns, ops, expectedRevision);
  }
}

/** Attach search provider registration to a fresh fake context. */
export function installSearchWeb(ctx: FakeContext): SearchWeb {
  const searchProviders = new Map<string, WebSearchProviderLike>();
  const web = ctx.web as unknown as SearchWeb;
  web.searchProviders = searchProviders;
  web.registerSearchProvider = (provider) => {
    if (searchProviders.has(provider.id)) throw new Error(`a web provider with id "${provider.id}" is already registered`);
    searchProviders.set(provider.id, provider);
    return () => {
      if (searchProviders.get(provider.id) === provider) searchProviders.delete(provider.id);
    };
  };
  return web;
}

/** Apply path operations to a plain settings value tree. */
function applyOps(target: Record<string, unknown>, ops: readonly SettingsPathOp[]): void {
  for (const op of ops) {
    let cursor: Record<string, unknown> = target;
    for (const key of op.path.slice(0, -1)) {
      const next = cursor[key];
      if (next !== null && typeof next === 'object' && !Array.isArray(next)) {
        cursor = next as Record<string, unknown>;
      } else {
        const created: Record<string, unknown> = {};
        cursor[key] = created;
        cursor = created;
      }
    }
    const last = op.path[op.path.length - 1];
    if (last === undefined) continue;
    if (op.op === 'unset') delete cursor[last];
    else cursor[last] = structuredClone(op.value);
  }
}

/** Build an in-memory settings service with revisions and recorded mutation calls. */
export function createFakeSettings(
  initial: Record<string, Record<string, unknown>>,
  options: { writable?: boolean } = {},
): FakeSettings {
  const state = new Map<string, { value: Record<string, unknown>; revision: number }>();
  for (const [ns, value] of Object.entries(initial)) state.set(ns, { value: structuredClone(value), revision: 1 });
  const calls: FakeSettings['calls'] = [];
  return {
    writable: options.writable !== false,
    state,
    calls,
    describe(): unknown {
      return [...state.entries()].map(([ns, entry]) => ({ ns, value: structuredClone(entry.value), revision: entry.revision }));
    },
    async mutate(ns, ops, expectedRevision) {
      const entry = state.get(ns);
      if (entry === undefined) throw new Error(`No configurable plugin entry "${ns}"`);
      if (expectedRevision !== undefined && expectedRevision !== entry.revision) {
        throw new Error(`settings namespace "${ns}" changed since it was read (expected revision ${String(expectedRevision)}, now ${String(entry.revision)})`);
      }
      calls.push({ ns, ops: structuredClone(ops), revision: expectedRevision });
      applyOps(entry.value, ops);
      entry.revision += 1;
    },
  };
}

/** Execute one tool call through the fake tool definition. */
export async function runTool(tool: FakeTool | undefined, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (tool === undefined) throw new Error('web search config tool missing');
  return (await tool.execute(args, { signal: AbortSignal.timeout(60_000) })) as Record<string, unknown>;
}

/** Result of mounting the plugin with a fake web, fake settings and temp overlay. */
export interface MountedToolContext {
  ctx: FakeContext;
  web: SearchWeb;
  tool: FakeTool | undefined;
  file: string;
  dir: string;
}

/** Mount the plugin with a fake web, optional fake settings and a temp overlay file. */
export function mountToolContext(
  settings: FakeSettings | undefined,
  options: { file?: string; config?: Record<string, unknown> } = {},
): MountedToolContext {
  resetLiveConfig();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'systemone-websearch-'));
  const file = options.file ?? path.join(dir, 'web-search.json');
  const ctx = createFakeContext();
  const web = installSearchWeb(ctx);
  if (settings !== undefined) ctx.get = (name: string) => (name === 'settings' ? settings : undefined);
  applyPlugin(ctx, Config({ webSearch: { file }, ...options.config }));
  return { ctx, web, tool: ctx.registered.get('systemone_web_search_config'), file, dir };
}

/** Dispose one mounted context and remove its temp overlay directory. */
export function cleanupToolContext(mounted: MountedToolContext): void {
  mounted.ctx.dispose();
  fs.rmSync(mounted.dir, { recursive: true, force: true });
}

/**
 * Run the web search registry and settings integration checks.
 *
 * @param env - shared selftest environment; only the failures list is used.
 */
export async function runWebSearchSettingsChecks(env: Pick<SelftestEnv, 'failures'>): Promise<void> {
  const { failures } = env;
  /** Record one failed assertion. */
  const check = (name: string, condition: boolean, detail = ''): void => {
    if (!condition) failures.push({ name, problems: [detail || 'assertion failed'] });
  };

  // Default registration, live toggle and disposal through settings.
  const liveSettings = createFakeSettings({ 'systemone-tools': {}, web: { searchProvider: 'systemone-tavily' } });
  const live = mountToolContext(liveSettings);
  check('web-search registers both built-in providers', live.web.searchProviders.size === 2 && live.web.searchProviders.has('systemone-tavily') && live.web.searchProviders.has('systemone-exa'), [...live.web.searchProviders.keys()].join(','));
  check('web-search registers a disabled provider unavailable', live.web.searchProviders.get('systemone-tavily')?.available() === false);
  await liveSettings.mutate?.('systemone-tools', [{ op: 'set', path: ['webSearch', 'providers', 'systemone-tavily', 'enabled'], value: true }], 1);
  live.ctx.handlers.get('loader/volatile-update')?.();
  check('enabling a provider live makes it available', live.web.searchProviders.get('systemone-tavily')?.available() === true);
  cleanupToolContext(live);
  check('disposing the plugin removes search providers', live.web.searchProviders.size === 0);

  // Duplicate id: registration failure is warned and reported, others still register.
  resetLiveConfig();
  const dupDir = fs.mkdtempSync(path.join(os.tmpdir(), 'systemone-websearch-'));
  const dupCtx = createFakeContext();
  const dupWeb = installSearchWeb(dupCtx);
  const dupWarnings: string[] = [];
  dupCtx.logger.warn = (message: string) => {
    dupWarnings.push(message);
  };
  dupWeb.searchProviders.set('systemone-tavily', { id: 'systemone-tavily', available: () => false, search: async () => ({ sources: [], truncated: false }) });
  applyPlugin(dupCtx, Config({ webSearch: { file: path.join(dupDir, 'web-search.json') } }));
  const dupList = await runTool(dupCtx.registered.get('systemone_web_search_config'), { action: 'list' });
  const dupErrors = dupList.errors as Array<{ id: string; message: string }>;
  check('duplicate provider id warns and is reported without aborting', dupWarnings.some((w) => w.includes('systemone-tavily')) && dupErrors.some((e) => e.id === 'systemone-tavily' && e.message.includes('could not register')) && dupWeb.searchProviders.has('systemone-exa'), JSON.stringify(dupErrors));
  dupCtx.dispose();
  fs.rmSync(dupDir, { recursive: true, force: true });

  // Invalid overlay options: the provider is skipped and the error is reported.
  resetLiveConfig();
  const badDir = fs.mkdtempSync(path.join(os.tmpdir(), 'systemone-websearch-'));
  const badFile = path.join(badDir, 'web-search.json');
  writeWebSearchOverlay(badFile, { 'bad-provider': { adapter: 'tavily', enabled: true, title: '', apiKeyEnv: 'TAVILY_API_KEY', baseURL: 'https://api.tavily.com', options: { unknownOption: true } } });
  const badCtx = createFakeContext();
  const badWeb = installSearchWeb(badCtx);
  applyPlugin(badCtx, Config({ webSearch: { file: badFile } }));
  const badList = await runTool(badCtx.registered.get('systemone_web_search_config'), { action: 'list' });
  const badErrors = badList.errors as Array<{ id: string; message: string }>;
  check('invalid options are skipped with a config error', !badWeb.searchProviders.has('bad-provider') && badErrors.some((e) => e.id === 'bad-provider' && e.message.includes('unknown option')), JSON.stringify(badErrors));
  badCtx.dispose();
  fs.rmSync(badDir, { recursive: true, force: true });

  // Malformed overlay JSON keeps built-ins usable and reports the error.
  resetLiveConfig();
  const jsonDir = fs.mkdtempSync(path.join(os.tmpdir(), 'systemone-websearch-'));
  const jsonFile = path.join(jsonDir, 'web-search.json');
  fs.writeFileSync(jsonFile, '{broken', 'utf8');
  const jsonCtx = createFakeContext();
  const jsonWeb = installSearchWeb(jsonCtx);
  applyPlugin(jsonCtx, Config({ webSearch: { file: jsonFile } }));
  const jsonList = await runTool(jsonCtx.registered.get('systemone_web_search_config'), { action: 'list' });
  const jsonErrors = jsonList.errors as Array<{ id: string; message: string }>;
  check('malformed overlay JSON is reported while built-ins stay registered', jsonWeb.searchProviders.has('systemone-tavily') && jsonErrors.some((e) => e.id === 'overlay' && e.message.includes('not valid JSON')), JSON.stringify(jsonErrors));
  jsonCtx.dispose();
  fs.rmSync(jsonDir, { recursive: true, force: true });

  // Settings absence: custom overlay writes work, built-in switches and selection do not.
  const noSettings = mountToolContext(undefined);
  const noSettingsSet = await runTool(noSettings.tool, { action: 'set', id: 'custom-one', adapter: 'tavily' });
  check('custom set works without settings and writes the overlay', noSettingsSet.action === 'updated' && noSettingsSet.created === true && fs.existsSync(noSettings.file), JSON.stringify(noSettingsSet));
  const noSettingsBuiltin = await runTool(noSettings.tool, { action: 'set', id: 'systemone-tavily', enabled: true });
  check('built-in enable without settings answers unavailable', noSettingsBuiltin.action === 'unavailable' && String(noSettingsBuiltin.reason ?? '').includes('settings'), JSON.stringify(noSettingsBuiltin));
  const noSettingsSelect = await runTool(noSettings.tool, { action: 'select', id: 'custom-one' });
  check('select without settings answers unavailable', noSettingsSelect.action === 'unavailable' && String(noSettingsSelect.reason ?? '').includes('settings'), JSON.stringify(noSettingsSelect));
  const noSettingsList = await runTool(noSettings.tool, { action: 'list' });
  check('list works without settings and shows overlay custom provider', noSettingsList.action === 'listed' && noSettingsList.selected === null && Array.isArray(noSettingsList.providers) && (noSettingsList.providers as Array<{ id: string }>).some((p) => p.id === 'custom-one'), JSON.stringify(noSettingsList));
  cleanupToolContext(noSettings);

  // Read-only settings block built-in switches and selection but not overlay writes.
  const readOnly = mountToolContext(createFakeSettings({ 'systemone-tools': {}, web: {} }, { writable: false }));
  const readOnlyOverlay = await runTool(readOnly.tool, { action: 'set', id: 'custom-one', adapter: 'tavily' });
  check('custom set works with read-only settings', readOnlyOverlay.action === 'updated' && readOnlyOverlay.created === true, JSON.stringify(readOnlyOverlay));
  const readOnlyResult = await runTool(readOnly.tool, { action: 'set', id: 'systemone-tavily', enabled: true });
  check('non-writable settings answer unavailable for a built-in switch', readOnlyResult.action === 'unavailable' && String(readOnlyResult.reason ?? '').includes('writable'), JSON.stringify(readOnlyResult));
  cleanupToolContext(readOnly);

  // Missing namespace, revision conflict and class-shaped settings service.
  const brokenSettings = createFakeSettings({ web: {} });
  const broken = mountToolContext(brokenSettings);
  const missingNs = await runTool(broken.tool, { action: 'set', id: 'systemone-tavily', enabled: true });
  check('missing settings namespace answers unavailable', missingNs.action === 'unavailable' && String(missingNs.reason ?? '').includes('namespace'), JSON.stringify(missingNs));
  brokenSettings.state.set('systemone-tools', { value: {}, revision: 1 });
  brokenSettings.mutate = async () => {
    throw new Error('settings namespace "systemone-tools" changed since it was read (expected revision 1, now 2)');
  };
  const conflict = await runTool(broken.tool, { action: 'set', id: 'systemone-tavily', enabled: true });
  check('revision conflict answers error with the reason', conflict.action === 'error' && String(conflict.reason ?? '').includes('changed since it was read'), JSON.stringify(conflict));
  cleanupToolContext(broken);

  resetLiveConfig();
  const classInner = createFakeSettings({ 'systemone-tools': {}, web: {} });
  const classService = new ClassSettingsService(classInner);
  const classDir = fs.mkdtempSync(path.join(os.tmpdir(), 'systemone-websearch-'));
  const classCtx = createFakeContext();
  installSearchWeb(classCtx);
  classCtx.get = (name: string) => (name === 'settings' ? classService : undefined);
  applyPlugin(classCtx, Config({ webSearch: { file: path.join(classDir, 'web-search.json') } }));
  const classResult = await runTool(classCtx.registered.get('systemone_web_search_config'), { action: 'set', id: 'systemone-tavily', enabled: true, select: true });
  check('class-shaped settings service is accepted', classResult.action === 'updated' && classResult.selected === 'systemone-tavily' && classInner.calls.length === 2 && Object.getPrototypeOf(classService) !== Object.prototype, JSON.stringify(classResult));
  classCtx.dispose();
  fs.rmSync(classDir, { recursive: true, force: true });
  resetLiveConfig();
}
