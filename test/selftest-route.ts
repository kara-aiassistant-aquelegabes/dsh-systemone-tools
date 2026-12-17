/**
 * Model route and free consultation checks.
 */
import { Config, resetJudgeCache } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import { plain } from '../dist/plain.js';
import { createRouteHandler, resetRouteCache } from '../dist/route.js';
import type { ConfigShape } from '../src/types.ts';
import type { SelftestEnv } from './selftest-conclusion.ts';
import {
  applyPlugin,
  callRoute,
  createFakeContext,
  type ToolResult,
} from './harness.ts';

/**
 * Run the route, rate-limit and consultation checks.
 *
 * @param env - shared selftest environment.
 */
export async function runRouteChecks(env: SelftestEnv): Promise<void> {
  const { fake, ctx, logDir, failures } = env;

  // The model selector reads the provider list through the plugin's own route,
  // and the route is mounted through `ctx.inject` so a profile without a web
  // server keeps its gates.
  if (!ctx.routes.has('prefix:/systemone-tools')) {
    failures.push({ name: 'models-route-mounted', problems: ['the plugin registered no /systemone-tools prefix'] });
  }

  resetRouteCache();
  const route = createRouteHandler({
    configOf: () => plain(Config({ provider: 'systemone', baseURL: fake.url, model: 'typesafe/jev' })) as unknown as ConfigShape,
    apiKey: async () => 'selftest-key',
    version: 'selftest',
  });
  const routeAnswer = await callRoute(route, '/systemone-tools/models');
  const routeBody = routeAnswer.body as { models?: unknown } | undefined;
  const routeModels = Array.isArray(routeBody?.models)
    ? routeBody.models.filter((id): id is string => typeof id === 'string')
    : [];
  if (routeAnswer.status !== 200) {
    failures.push({ name: 'models-route', problems: [`status ${routeAnswer.status}`] });
  } else if (routeModels.length === 0) {
    failures.push({ name: 'models-route', problems: ['the route returned no model ids'] });
  } else if (routeModels.indexOf('typesafe/jev') === -1) {
    failures.push({
      name: 'models-route',
      problems: [`ids do not include the provider's own: ${routeModels.join(',')}`],
    });
  } else if (routeModels[0] !== 'typesafe/jev') {
    failures.push({
      name: 'models-route',
      problems: [`the adapter's own ids should come first, the list starts with ${routeModels[0]}`],
    });
  }

  // Route errors are structured codes: the client maps the code to localized
  // copy and keeps only unexpected technical detail as a suffix.
  resetRouteCache();
  const noKeyRoute = createRouteHandler({
    configOf: () => plain(Config({ provider: 'systemone', baseURL: fake.url, model: 'typesafe/jev' })) as unknown as ConfigShape,
    apiKey: async () => undefined,
    version: 'selftest',
  });
  const noKeyAnswer = await callRoute(noKeyRoute, '/systemone-tools/models');
  const noKeyBody = noKeyAnswer.body as
    | { error?: { code?: unknown; message?: unknown }; source?: unknown }
    | undefined;
  const noKeyError = noKeyBody?.error;
  if (
    noKeyAnswer.status !== 200 ||
    typeof noKeyError?.code !== 'string' ||
    noKeyError.code !== 'no-api-key' ||
    typeof noKeyError.message !== 'string' ||
    noKeyBody?.source !== 'known'
  ) {
    failures.push({
      name: 'models-route-no-key-code',
      problems: [`expected 200 with no-api-key error code, got ${JSON.stringify(noKeyAnswer.body)}`],
    });
  }
  resetRouteCache();
  const failingRoute = createRouteHandler({
    configOf: () =>
      plain(
        Config({ provider: 'systemone', baseURL: 'http://127.0.0.1:1/', model: 'typesafe/jev' }),
      ) as unknown as ConfigShape,
    apiKey: async () => 'selftest-key',
    version: 'selftest',
  });
  const failingAnswer = await callRoute(failingRoute, '/systemone-tools/models');
  const failingBody = failingAnswer.body as { error?: { code?: unknown; message?: unknown } } | undefined;
  if (
    failingAnswer.status !== 200 ||
    failingBody?.error?.code !== 'provider-error' ||
    typeof failingBody.error.message !== 'string'
  ) {
    failures.push({
      name: 'models-route-provider-error-code',
      problems: [`expected 200 with provider-error code, got ${JSON.stringify(failingAnswer.body)}`],
    });
  }

  // The per-minute ceiling turns a loop into a refusal instead of a bill.
  resetLiveConfig();
  resetJudgeCache();
  const limitedCtx = createFakeContext();
  applyPlugin(
    limitedCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      free: { maxPerMinute: 2 },
    }),
  );
  const limited = limitedCtx.registered.get('systemone_decide');
  if (limited === undefined) {
    failures.push({ name: 'per-minute-limit', problems: ['systemone_decide not registered'] });
  } else {
    const limitedAgent = { session: { id: 'ratelimit-selftest' } };
    const beforeRate = fake.state.calls;
    const rateResults: Array<ToolResult | undefined> = [];
    for (let index = 0; index < 3; index += 1) {
      rateResults.push(
        (await limited.execute(
          { state: `attempt ${index}`, question: 'do I go ahead?' },
          { signal: AbortSignal.timeout(10_000), agent: limitedAgent },
        )) as ToolResult,
      );
    }
    const rateCalls = fake.state.calls - beforeRate;
    if (rateCalls !== 2) failures.push({ name: 'per-minute-limit', problems: [`expected 2 calls, there were ${rateCalls}`] });
    if (rateResults[2]?.action !== 'unavailable') {
      failures.push({
        name: 'per-minute-limit',
        problems: [`the third one returned ${String(rateResults[2]?.action)}`],
      });
    }
  }
  resetLiveConfig();

  // A consultation that is switched off says so instead of silently answering.
  const offCtx = createFakeContext();
  applyPlugin(
    offCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      free: { enabled: false },
    }),
  );
  const offTool = offCtx.registered.get('systemone_decide');
  if (offTool === undefined) {
    failures.push({ name: 'free-disabled', problems: ['systemone_decide not registered'] });
  } else {
    const off = (await offTool.execute(
      { state: 'something', question: 'do I go ahead?' },
      { signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (off.action !== 'unavailable') {
      failures.push({ name: 'free-disabled', problems: [`expected unavailable, got ${String(off.action)}`] });
    }
  }

  // A settings save that touches one consultation field must not switch the
  // consultation off or reset its other numbers.
  resetLiveConfig();
  const partialFree = createFakeContext();
  const partialPlainGet = partialFree.get;
  partialFree.get = (name: string) =>
    name === 'settings'
      ? { describe: () => [{ ns: 'systemone-tools', value: { free: { confirmBelow: 0.2 } } }] }
      : partialPlainGet(name);
  applyPlugin(
    partialFree,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
    }),
  );
  const partialFreeTool = partialFree.registered.get('systemone_decide');
  if (partialFreeTool === undefined) {
    failures.push({ name: 'partial-config-free', problems: ['systemone_decide not registered'] });
  } else {
    const partialFreeResult = (await partialFreeTool.execute(
      { state: 'intermediate certainty #fake:{"decisao":{"type":"noul","noul":0.7}}', question: 'do I go ahead?' },
      { signal: AbortSignal.timeout(10_000), agent: { session: { id: 'partial-free-selftest' } } },
    )) as ToolResult;
    if (partialFreeResult.action !== 'decided') {
      failures.push({
        name: 'partial-config-free',
        problems: [
          `expected decided with confirmBelow 0.2, got ${String(partialFreeResult.action)} (${String(partialFreeResult.reason ?? 'no reason')})`,
        ],
      });
    }
  }
  resetLiveConfig();
}
