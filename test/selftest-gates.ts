/**
 * Master gate switch checks for the automatic gates and fixed-question tools.
 */
import { Config, resetJudgeCache } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import type { SelftestEnv } from './selftest-conclusion.ts';
import {
  PRIVATE_MARKER,
  applyPlugin,
  conclusionEvents,
  createFakeContext,
  createFakeSkills,
  fakeAgent,
  postHook,
  preHook,
  preStepHook,
  turnHook,
} from './harness.ts';

/**
 * Run the master gate switch checks.
 *
 * @param env - shared selftest environment.
 */
export async function runGateMasterChecks(env: SelftestEnv): Promise<void> {
  const { fake, logDir, failures, subHeader } = env;

  // Master gates off: every hook passes through, fixed-question tools answer
  // unavailable and the free consultation is outside the master switch.
  resetJudgeCache();
  resetLiveConfig();
  const offCtx = createFakeContext();
  offCtx.skills = createFakeSkills([
    { name: 'alpha', description: 'First skill.', invocation: { modelInvocable: true, userInvocable: true } },
  ]);
  applyPlugin(
    offCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      privacy: { markers: [PRIVATE_MARKER] },
      log: { enabled: true, dir: logDir },
      gates: { enabled: false },
    }),
  );
  const offProblems: string[] = [];
  const offBefore = fake.state.calls;
  const offPreStep = await preStepHook(offCtx, fakeAgent([]), [
    {
      role: 'user',
      source: { kind: 'user' },
      content: [{ type: 'text', text: 'faca algo #fake:{"tool_1":{"type":"noul","noul":0.99},"skill_1":{"type":"noul","noul":0.99}}' }],
    },
  ]);
  const offBash = await preHook(
    offCtx,
    fakeAgent([]),
    'rm -rf ./master-off #fake:{"risco":{"type":"score","score":3,"confidence":0.99},"escopo":{"type":"noul","noul":0.1,"confidence":0.99}}',
  );
  const offPost = await postHook(offCtx, fakeAgent([]), 'master-off');
  const offTurnAgent = fakeAgent(conclusionEvents(15));
  const offSteered = await turnHook(offCtx, offTurnAgent, 15);
  const offCalls = fake.state.calls - offBefore;
  if (
    offPreStep?.messages?.length !== 1 ||
    offBash?.kind !== 'allow' ||
    offPost?.kind !== 'allow' ||
    offSteered !== 0 ||
    offCalls !== 0
  ) {
    offProblems.push(
      `master gates off leaked a gate: preStep=${String(offPreStep?.messages?.length)} bash=${String(offBash?.kind)} post=${String(offPost?.kind)} steered=${offSteered} calls=${offCalls}`,
    );
  }
  for (const name of [
    'systemone_command_risk',
    'systemone_conclusion_check',
    'systemone_injection_scan',
    'systemone_tool_fit',
    'systemone_skill_fit',
  ]) {
    const tool = offCtx.registered.get(name);
    if (tool === undefined) {
      offProblems.push(`${name} not registered with master gates off`);
      continue;
    }
    const result = (await tool.execute(
      { command: 'ls', claim: 'x', evidence: 'y', text: 'z', request: 'anything' },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as { action?: string; verdict?: string };
    if (result?.action !== 'unavailable' && result?.verdict !== 'unavailable') {
      offProblems.push(`${name} answered while the gate master was off: ${JSON.stringify(result)}`);
    }
  }
  const decide = offCtx.registered.get('systemone_decide');
  if (decide === undefined) {
    offProblems.push('systemone_decide missing with master gates off');
  } else {
    const decideResult = (await decide.execute(
      { state: 'teste #fake:{"decisao":{"type":"noul","noul":0.9}}', question: 'vale testar?' },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as { action?: string };
    if (decideResult?.action === 'unavailable') {
      offProblems.push('free consultation was disabled by the master gate switch');
    }
  }
  if (offProblems.length > 0) failures.push({ name: 'master-gates-off', problems: offProblems });
  resetLiveConfig();

  // Master subagents off: every gate skips subagents, root sessions still run
  // and on-demand tools remain callable in subagents.
  resetJudgeCache();
  resetLiveConfig();
  const subCtx = createFakeContext();
  subCtx.skills = createFakeSkills([
    { name: 'alpha', description: 'First skill.', invocation: { modelInvocable: true, userInvocable: true } },
  ]);
  applyPlugin(
    subCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      gates: { runInSubagents: false },
    }),
  );
  const subProblems: string[] = [];
  const subBefore = fake.state.calls;
  const subPreStep = await preStepHook(subCtx, fakeAgent([], subHeader), [
    {
      role: 'user',
      source: { kind: 'user' },
      content: [{ type: 'text', text: 'faca algo #fake:{"tool_1":{"type":"noul","noul":0.99},"skill_1":{"type":"noul","noul":0.99}}' }],
    },
  ]);
  const subBash = await preHook(
    subCtx,
    fakeAgent([], subHeader),
    'rm -rf ./master-sub #fake:{"risco":{"type":"score","score":3,"confidence":0.99},"escopo":{"type":"noul","noul":0.1,"confidence":0.99}}',
  );
  const subPost = await postHook(subCtx, fakeAgent([], subHeader), 'master-sub');
  const subTurnAgent = fakeAgent(conclusionEvents(16), subHeader);
  const subSteered = await turnHook(subCtx, subTurnAgent, 16);
  if (
    subPreStep?.messages?.length !== 1 ||
    subBash?.kind !== 'allow' ||
    subPost?.kind !== 'allow' ||
    subSteered !== 0 ||
    fake.state.calls !== subBefore
  ) {
    subProblems.push(
      `master subagent off leaked a gate: preStep=${String(subPreStep?.messages?.length)} bash=${String(subBash?.kind)} post=${String(subPost?.kind)} steered=${subSteered} calls=${fake.state.calls - subBefore}`,
    );
  }
  const subTool = subCtx.registered.get('systemone_tool_fit');
  if (subTool === undefined) {
    subProblems.push('systemone_tool_fit missing in subagent context');
  } else {
    const subToolResult = (await subTool.execute(
      { request: 'qualquer #fake:{"tool_1":{"type":"noul","noul":0.9}}' },
      { agent: fakeAgent([], subHeader), signal: AbortSignal.timeout(10_000) },
    )) as { resolved?: boolean };
    if (subToolResult?.resolved !== true) {
      subProblems.push(`on-demand tool failed in subagent: ${JSON.stringify(subToolResult)}`);
    }
  }
  const rootPre = await preHook(
    subCtx,
    fakeAgent([]),
    'rm -rf ./master-sub-root #fake:{"risco":{"type":"score","score":2.8,"confidence":0.95},"escopo":{"type":"noul","noul":0.2,"confidence":0.95}}',
  );
  if (rootPre?.kind !== 'deny') {
    subProblems.push(`root session was skipped by master subagent off: ${String(rootPre?.kind)}`);
  }
  if (subProblems.length > 0) failures.push({ name: 'master-gates-subagents-off', problems: subProblems });
  resetLiveConfig();
}
