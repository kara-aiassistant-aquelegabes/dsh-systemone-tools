/**
 * Per-tool registration switches, circuit breaker and audit log checks.
 */
import fs from 'node:fs';
import path from 'node:path';
import { Config, resetJudgeCache } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import type { SelftestEnv } from './selftest-conclusion.ts';
import { STATE_SENTINEL, applyPlugin, createFakeContext, runCase } from './harness.ts';

/**
 * Run the live switch, circuit breaker and log checks.
 *
 * @param env - shared selftest environment.
 */
export async function runLiveChecks(env: SelftestEnv): Promise<void> {
  const { fake, ctx, logDir, failures } = env;

  // Per-tool registration switches and live volatile updates.
  resetLiveConfig();
  const switchFitCtx = createFakeContext();
  applyPlugin(
    switchFitCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
    }),
  );
  const switchProblems: string[] = [];
  let fitLive: Record<string, unknown> = {};
  const originalSwitchGet = switchFitCtx.get;
  switchFitCtx.get = (name: string) =>
    name === 'settings'
      ? { describe: () => [{ ns: 'systemone-tools', value: fitLive }] }
      : originalSwitchGet(name);
  /** Apply a live settings value and fire the volatile update hook. */
  const syncSwitch = (): void => {
    resetLiveConfig();
    switchFitCtx.handlers.get('loader/volatile-update')?.();
  };
  if (switchFitCtx.registered.size !== 6) {
    switchProblems.push(`expected 6 tools at mount, got ${switchFitCtx.registered.size}`);
  }
  fitLive = { tools: { commandRisk: false } };
  syncSwitch();
  if (switchFitCtx.registered.has('systemone_command_risk') || switchFitCtx.registered.size !== 5) {
    switchProblems.push(`commandRisk switch did not hide only that tool: ${switchFitCtx.registered.size}`);
  }
  const callsAfterFirstSync = switchFitCtx.registerCalls;
  syncSwitch();
  if (switchFitCtx.registerCalls !== callsAfterFirstSync) {
    switchProblems.push('an unchanged sync re-registered tools');
  }
  fitLive = { tools: { enabled: false } };
  syncSwitch();
  if (switchFitCtx.registered.size !== 0) switchProblems.push('master switch did not hide every tool');
  fitLive = { tools: { enabled: true } };
  syncSwitch();
  if (switchFitCtx.registered.size !== 6) {
    switchProblems.push(`master switch did not register the tools back: ${switchFitCtx.registered.size}`);
  }
  fitLive = { tools: { toolFit: false } };
  syncSwitch();
  if (switchFitCtx.registered.has('systemone_tool_fit') || !switchFitCtx.registered.has('systemone_decide')) {
    switchProblems.push('toolFit per-tool switch did not hide only systemone_tool_fit');
  }
  fitLive = { tools: { skillFit: false } };
  syncSwitch();
  if (switchFitCtx.registered.has('systemone_skill_fit') || !switchFitCtx.registered.has('systemone_tool_fit')) {
    switchProblems.push('skillFit per-tool switch did not hide only systemone_skill_fit');
  }
  if (switchProblems.length > 0) failures.push({ name: 'tool-registration-switches', problems: switchProblems });
  resetLiveConfig();
  resetJudgeCache();

  // Circuit breaker: three failures park the gate; the fourth call never leaves.
  const breakerBefore = fake.state.calls;
  for (let index = 0; index < 4; index += 1) {
    await runCase(ctx, { tool: 'bashRisk', command: 'rm -rf ./tmp #fake:fail' });
  }
  const breakerCalls = fake.state.calls - breakerBefore;
  env.breakerCalls = breakerCalls;
  if (breakerCalls > 3) {
    failures.push({ name: 'circuit-breaker', problems: [`expected 3 calls, there were ${breakerCalls}`] });
  }

  const logFiles = fs.readdirSync(logDir);
  if (logFiles.length === 0) failures.push({ name: 'log', problems: ['no log written'] });
  const logged = logFiles.map((file) => fs.readFileSync(path.join(logDir, file), 'utf8')).join('');
  const hasState = logged.includes(STATE_SENTINEL);
  if (hasState) failures.push({ name: 'log-privacy', problems: ['the log contains the text that was sent'] });
  if (!logged.includes('"kind":"decision","tool":"decision"')) {
    failures.push({ name: 'log-decision', problems: ['no decision line from the free consultation'] });
  }
}
