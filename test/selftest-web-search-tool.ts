/**
 * Web search configuration tool checks: list, set, remove and select actions.
 *
 * The tool runs against a fake settings service, a fake web registry and a
 * temporary overlay file; no network, no decision model and no key value is
 * touched.
 */
import fs from 'node:fs';
import { Config } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import { plain } from '../dist/plain.js';
import { readWebSearchOverlay } from '../dist/web-search/overlay.js';
import { buildWebSearchConfigToolDefinition } from '../dist/tool-web-search.js';
import type { ConfigShape, SettingsPathOp } from '../src/types.ts';
import type { SelftestEnv } from './selftest-conclusion.ts';
import type { FakeTool } from './harness-types.ts';
import { applyPlugin, createFakeContext } from './harness.ts';
import {
  cleanupToolContext,
  createFakeSettings,
  mountToolContext,
  runTool,
} from './selftest-web-search-settings.ts';

/** Find one provider summary in a list payload. */
function providerFrom(result: Record<string, unknown>, id: string): Record<string, unknown> | undefined {
  const providers = result.providers;
  return Array.isArray(providers) ? (providers as Array<Record<string, unknown>>).find((p) => p.id === id) : undefined;
}

/** Read the value of one recorded set operation. */
function valueOf(op: SettingsPathOp | undefined): Record<string, unknown> {
  return op?.op === 'set' && op.value !== null && typeof op.value === 'object' ? (op.value as Record<string, unknown>) : {};
}

/**
 * Run the web search configuration tool checks.
 *
 * @param env - shared selftest environment; only the failures list is used.
 */
export async function runWebSearchToolChecks(env: Pick<SelftestEnv, 'failures'>): Promise<void> {
  const { failures } = env;
  /** Record one failed assertion. */
  const check = (name: string, condition: boolean, detail = ''): void => {
    if (!condition) failures.push({ name, problems: [detail || 'assertion failed'] });
  };
  const keyEnv = 'SYSTEMONE_WEB_SEARCH_TEST_KEY';
  const keyValue = 'sk-test-SECRETVALUE-12345';
  const previousKey = process.env[keyEnv];
  process.env[keyEnv] = keyValue;
  try {
    const settings = createFakeSettings({ 'systemone-tools': {}, web: { searchProvider: 'systemone-tavily' } });
    const main = mountToolContext(settings);
    if (main.tool === undefined) throw new Error('web search config tool missing');
    const tool = main.tool;

    const listDefault = await runTool(tool, {});
    const defaultProviders = listDefault.providers as Array<Record<string, unknown>>;
    const adapters = listDefault.adapters as Array<Record<string, unknown>>;
    check('list returns both built-in providers with flags', listDefault.action === 'listed' && defaultProviders.length === 2 && defaultProviders.every((p) => typeof p.keyReady === 'boolean' && p.registered === true && p.available === false), JSON.stringify(defaultProviders));
    check('list reports selected provider from the web namespace', listDefault.selected === 'systemone-tavily', JSON.stringify(listDefault.selected));
    check('list returns the adapter catalog', adapters.length === 2 && adapters.some((a) => a.kind === 'tavily' && a.defaultTitle === 'Tavily (System One)' && a.defaultApiKeyEnv === 'TAVILY_API_KEY' && a.defaultBaseURL === 'https://api.tavily.com' && Array.isArray(a.optionKeys) && (a.optionKeys as string[]).includes('searchDepth') && typeof a.defaultOptions === 'object'), JSON.stringify(adapters));
    check('list reports no config errors on defaults', Array.isArray(listDefault.errors) && listDefault.errors.length === 0);

    const bare = plain(Config({}) as unknown as ConfigShape);
    delete (bare as unknown as Record<string, unknown>).webSearch;
    const bareTool = buildWebSearchConfigToolDefinition({ configOf: () => bare }).webSearchConfig;
    const bareList = await runTool(bareTool as unknown as FakeTool, { action: 'list' });
    check('list falls back to built-in defaults without a webSearch section', bareList.action === 'listed' && Array.isArray(bareList.providers) && (bareList.providers as unknown[]).length === 2 && Array.isArray(bareList.errors) && (bareList.errors as unknown[]).length === 0, JSON.stringify(bareList));

    const created = await runTool(tool, { action: 'set', id: 'custom-tavily', adapter: 'tavily', enabled: true, title: '  My Search  ', apiKeyEnv: keyEnv, baseURL: '', options: { searchDepth: 'advanced' }, select: true });
    const overlayAfterCreate = readWebSearchOverlay(main.file).providers['custom-tavily'];
    check('set creates a custom provider in the overlay file', created.action === 'updated' && created.created === true && overlayAfterCreate?.adapter === 'tavily' && overlayAfterCreate.enabled === true && overlayAfterCreate.title === 'My Search' && overlayAfterCreate.apiKeyEnv === keyEnv && overlayAfterCreate.baseURL === 'https://api.tavily.com' && JSON.stringify(overlayAfterCreate.options) === JSON.stringify({ searchDepth: 'advanced', includeAnswer: false, timeoutMs: 15_000, maxResponseBytes: 2_000_000 }), JSON.stringify(overlayAfterCreate));
    const selectCall = settings.calls[0];
    check('set with select writes only the web searchProvider setting', settings.calls.length === 1 && selectCall?.ns === 'web' && selectCall.ops.length === 1 && selectCall.ops[0]?.op === 'set' && selectCall.ops[0].path.join('.') === 'searchProvider' && selectCall.ops[0].value === 'custom-tavily' && created.selected === 'custom-tavily' && Array.isArray(created.warnings) && created.warnings.length === 0, JSON.stringify(settings.calls));
    const createdSummary = created.provider as Record<string, unknown> | undefined;
    check('set returns the updated provider summary and reconciles the registry', createdSummary?.enabled === true && createdSummary.keyReady === true && createdSummary.available === true && createdSummary.registered === true && main.web.searchProviders.has('custom-tavily') && main.web.searchProviders.get('custom-tavily')?.available() === true, JSON.stringify(created.provider));

    settings.calls.length = 0;
    const updated = await runTool(tool, { action: 'set', id: 'systemone-tavily', enabled: true });
    const updateCall = settings.calls[0];
    check('set updates a built-in switch with only the changed path', updated.action === 'updated' && updated.created === undefined && updateCall?.ns === 'systemone-tools' && updateCall.ops.length === 1 && updateCall.ops[0]?.op === 'set' && updateCall.ops[0].path.join('.') === 'webSearch.providers.systemone-tavily.enabled' && updateCall.ops[0].value === true, JSON.stringify(settings.calls));
    check('updated built-in is available live', main.web.searchProviders.get('systemone-tavily')?.available() === true);

    settings.calls.length = 0;
    const overridden = await runTool(tool, { action: 'set', id: 'systemone-tavily', title: 'Renamed Search', options: { searchDepth: 'advanced' } });
    const overlayOverride = readWebSearchOverlay(main.file).providers['systemone-tavily'];
    check('set updates non-switch built-in fields through the overlay file', overridden.action === 'updated' && settings.calls.length === 0 && overlayOverride?.title === 'Renamed Search' && overlayOverride.enabled === undefined && JSON.stringify(overlayOverride.options) === JSON.stringify({ searchDepth: 'advanced', includeAnswer: false, timeoutMs: 15_000, maxResponseBytes: 2_000_000 }) && (overridden.provider as Record<string, unknown>)?.title === 'Renamed Search' && main.web.searchProviders.get('systemone-tavily')?.title === 'Renamed Search', JSON.stringify({ overlayOverride, calls: settings.calls }));

    settings.calls.length = 0;
    const overlayBeforeRejections = fs.readFileSync(main.file, 'utf8');
    const rejections: Array<[string, Record<string, unknown>, string]> = [
      ['adapter change', { action: 'set', id: 'custom-tavily', adapter: 'exa' }, 'adapter'],
      ['unknown adapter', { action: 'set', id: 'other-provider', adapter: 'nope' }, 'unknown adapter'],
      ['invalid baseURL', { action: 'set', id: 'other-provider', adapter: 'tavily', baseURL: 'http://plain.example' }, 'invalid baseURL'],
      ['invalid option key', { action: 'set', id: 'other-provider', adapter: 'tavily', options: { bogus: 1 } }, 'unknown option'],
      ['invalid option value', { action: 'set', id: 'other-provider', adapter: 'tavily', options: { timeoutMs: 5 } }, 'timeoutMs'],
      ['invalid apiKeyEnv name', { action: 'set', id: 'other-provider', adapter: 'tavily', apiKeyEnv: 'not a name' }, 'apiKeyEnv'],
      ['apiKeyEnv restriction', { action: 'set', id: 'other-provider', adapter: 'tavily', apiKeyEnv: 'OTHER_API_KEY' }, 'SYSTEMONE_WEB_SEARCH_'],
    ];
    for (const [label, args, needle] of rejections) {
      const result = await runTool(tool, args);
      check(`set rejects ${label}`, result.action === 'invalid' && String(result.reason ?? '').includes(needle), JSON.stringify(result));
    }
    check('invalid baseURL failure does not echo the value', !String((await runTool(tool, { action: 'set', id: 'other-provider', adapter: 'tavily', baseURL: 'http://secret.example/key' })).reason ?? '').includes('secret.example'));
    check('rejected sets never reach settings or the overlay', settings.calls.length === 0 && fs.readFileSync(main.file, 'utf8') === overlayBeforeRejections, `${settings.calls.length} call(s)`);

    const removeBuiltin = await runTool(tool, { action: 'remove', id: 'systemone-tavily' });
    check('remove rejects a built-in provider', removeBuiltin.action === 'invalid' && String(removeBuiltin.reason ?? '').includes('enabled: false'), JSON.stringify(removeBuiltin));
    settings.calls.length = 0;
    const removed = await runTool(tool, { action: 'remove', id: 'custom-tavily' });
    const removeWarnings = removed.warnings as string[] | undefined;
    check('remove deletes a custom provider from the overlay and registry', removed.action === 'removed' && removed.id === 'custom-tavily' && settings.calls.length === 0 && readWebSearchOverlay(main.file).providers['custom-tavily'] === undefined && !main.web.searchProviders.has('custom-tavily') && Array.isArray(removeWarnings) && removeWarnings.some((w) => w.includes('still selected')), JSON.stringify({ removed, calls: settings.calls }));

    settings.calls.length = 0;
    const selectedDisabled = await runTool(tool, { action: 'select', id: 'systemone-exa' });
    const selectOnlyCall = settings.calls[0];
    const selectWarnings = selectedDisabled.warnings as string[] | undefined;
    check('select writes searchProvider in the web namespace', selectedDisabled.action === 'selected' && selectedDisabled.selected === 'systemone-exa' && selectOnlyCall?.ns === 'web' && selectOnlyCall.ops.length === 1 && selectOnlyCall.ops[0]?.op === 'set' && selectOnlyCall.ops[0].path.join('.') === 'searchProvider' && selectOnlyCall.ops[0].value === 'systemone-exa', JSON.stringify(settings.calls));
    check('select warns when the provider is disabled', Array.isArray(selectWarnings) && selectWarnings.some((w) => w.includes('disabled')), JSON.stringify(selectedDisabled));
    const selectMissing = await runTool(tool, { action: 'select', id: 'missing-provider' });
    check('select rejects a missing provider', selectMissing.action === 'invalid' && String(selectMissing.reason ?? '').includes('unknown provider'), JSON.stringify(selectMissing));

    settings.calls.length = 0;
    const createdNoKey = await runTool(tool, { action: 'set', id: 'no-key-provider', adapter: 'exa', enabled: true, apiKeyEnv: 'SYSTEMONE_WEB_SEARCH_MISSING', select: true });
    const keyWarnings = createdNoKey.warnings as string[] | undefined;
    check('select warns when no credential is ready', createdNoKey.action === 'updated' && Array.isArray(keyWarnings) && keyWarnings.some((w) => w.includes('SYSTEMONE_WEB_SEARCH_MISSING')), JSON.stringify(createdNoKey));
    check('set reconciles the registry', main.web.searchProviders.has('no-key-provider') && main.web.searchProviders.get('no-key-provider')?.available() === true);
    const listedAfter = await runTool(tool, { action: 'list' });
    check('list shows the new provider selected', listedAfter.action === 'listed' && listedAfter.selected === 'no-key-provider' && providerFrom(listedAfter, 'no-key-provider')?.keyReady === false, JSON.stringify(providerFrom(listedAfter, 'no-key-provider')));
    const overlayText = fs.existsSync(main.file) ? fs.readFileSync(main.file, 'utf8') : '';
    check('web-search outputs and overlay never expose key values', !JSON.stringify([listDefault, bareList, created, updated, overridden, removed, selectedDisabled, createdNoKey, listedAfter]).includes(keyValue) && !overlayText.includes(keyValue));
    cleanupToolContext(main);

    // Tool switch: execute returns unavailable and the registry hides the tool.
    resetLiveConfig();
    const offConfig = plain(Config({ tools: { webSearchConfig: false } }) as unknown as ConfigShape);
    const offTool = buildWebSearchConfigToolDefinition({ configOf: () => offConfig }).webSearchConfig;
    const offResult = await runTool(offTool as unknown as FakeTool, {});
    check('web search config tool off answers unavailable', offResult.action === 'unavailable' && offResult.reason === 'web search configuration tool off', JSON.stringify(offResult));
    const offCtx = createFakeContext();
    applyPlugin(offCtx, Config({ tools: { webSearchConfig: false } }));
    check('web search config switch hides the tool', !offCtx.registered.has('systemone_web_search_config'));
    offCtx.dispose();
  } finally {
    if (previousKey === undefined) delete process.env[keyEnv];
    else process.env[keyEnv] = previousKey;
    resetLiveConfig();
  }
}
