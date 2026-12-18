/**
 * Skill fit module, gate, tool, registration and rate limit checks.
 */
import { Config, resetJudgeCache } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import { plain } from '../dist/plain.js';
import { runSkillFitModuleChecks } from './selftest-skill-fit-module.ts';
import type { ConfigShape } from '../src/types.ts';
import type { SelftestEnv } from './selftest-conclusion.ts';
import {
  PRIVATE_MARKER,
  applyPlugin,
  createFakeContext,
  createFakeSkills,
  fakeAgent,
  preStepHook,
  type PreStepMessage,
  type ToolResult,
} from './harness.ts';

/**
 * Build one claimed human message for the pre-step hook.
 *
 * @param text - message text.
 * @returns pre-step message.
 */
function fitHuman(text: string): PreStepMessage {
  return {
    id: 'skill-fit-human',
    role: 'user',
    source: { kind: 'user' },
    content: [{ type: 'text', text }],
  };
}

/**
 * Extract the text of the first content block of a message.
 *
 * @param message - pre-step message.
 * @returns text content.
 */
function messageText(message: PreStepMessage | undefined): string {
  const content = message?.content;
  if (typeof content === 'string') return content;
  return content?.[0]?.text ?? '';
}

/**
 * Run the skill fit module, gate, tool, registration and rate limit checks.
 *
 * @param env - shared selftest environment.
 */
export async function runSkillFitChecks(env: SelftestEnv): Promise<void> {
  const { fake, logDir, failures, subHeader } = env;

  await runSkillFitModuleChecks(env);

  const defaultConfig = plain(Config({})) as unknown as ConfigShape;
  const defaultProblems: string[] = [];
  if (defaultConfig.skillFit?.enabled !== true) defaultProblems.push('skillFit.enabled default is not true');
  if (defaultConfig.skillFit?.fitAbove !== 0.65) defaultProblems.push('skillFit.fitAbove default is not 0.65');
  if (defaultConfig.skillFit?.maxSkills !== 3) defaultProblems.push('skillFit.maxSkills default is not 3');
  if (defaultConfig.skillFit?.excludeSkills?.length !== 0) defaultProblems.push('skillFit.excludeSkills default is not empty');
  if (defaultConfig.tools?.skillFit !== true) defaultProblems.push('tools.skillFit default is not true');
  if (defaultConfig.gates?.enabled !== true || defaultConfig.gates?.runInSubagents !== true) {
    defaultProblems.push('gates master defaults are not true');
  }
  if (defaultProblems.length > 0) failures.push({ name: 'skill-fit-defaults', problems: defaultProblems });

  // Gate, notice, registration and skill list lookup.
  resetLiveConfig();
  resetJudgeCache();
  const gateProblems: string[] = [];
  const gateCtx = createFakeContext();
  const gateSkills = createFakeSkills([
    { name: 'humanizer', description: 'Rewrite prose.', whenToUse: 'Use when editing text.', invocation: { modelInvocable: true, userInvocable: true } },
    { name: 'alpha', description: 'First skill.', invocation: { modelInvocable: true, userInvocable: true } },
  ]);
  gateCtx.skills = gateSkills;
  applyPlugin(
    gateCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      privacy: { markers: [PRIVATE_MARKER] },
      log: { enabled: true, dir: logDir },
      toolFit: { enabled: false },
    }),
  );

  const embedded = gateSkills.registered.get('systemone-tools');
  if (embedded === undefined) {
    gateProblems.push('systemone-tools skill was not registered');
  } else {
    if (embedded.source !== 'runtime' || embedded.provider !== 'systemone-tools') {
      gateProblems.push(`embedded skill source/provider is wrong: ${JSON.stringify(embedded)}`);
    }
    if (!String(embedded.description ?? '').includes('systemone_skill_fit')) {
      gateProblems.push('embedded skill description does not mention systemone_skill_fit');
    }
    const content = String(embedded.content ?? '');
    for (const name of [
      'systemone_command_risk',
      'systemone_conclusion_check',
      'systemone_injection_scan',
      'systemone_decide',
      'systemone_tool_fit',
      'systemone_skill_fit',
    ]) {
      if (!content.includes(name)) gateProblems.push(`embedded skill body misses ${name}`);
    }
  }

  const gateBefore = fake.state.calls;
  const agent = fakeAgent([], { cwd: '/tmp/skill-workspace' });
  const gateDecision = await preStepHook(gateCtx, agent, [
    fitHuman('revise este texto #fake:{"skill_2":{"type":"noul","noul":0.93,"confidence":0.9},"skill_1":{"type":"noul","noul":0.72}}'),
  ]);
  if (gateDecision?.messages?.length !== 2) {
    gateProblems.push(`expected one appended skill notice, got ${String(gateDecision?.messages?.length)}`);
  } else {
    const notice = gateDecision.messages[1];
    const text = messageText(notice);
    if (notice?.source?.kind !== 'systemone-skill-fit') gateProblems.push('skill notice source kind is wrong');
    if (!text.includes('humanizer (93%)') || !text.includes('alpha (72%)')) {
      gateProblems.push(`notice does not carry both skills and percentages: ${text}`);
    }
  }
  if (fake.state.calls - gateBefore !== 1) {
    gateProblems.push(`expected one provider call for the skill gate, got ${fake.state.calls - gateBefore}`);
  }
  if (gateSkills.lastListOptions?.cwd !== '/tmp/skill-workspace') {
    gateProblems.push(`skill list cwd is wrong: ${String(gateSkills.lastListOptions?.cwd)}`);
  }
  if (gateSkills.lastListOptions?.scope !== agent) {
    gateProblems.push('skill list scope is not the agent');
  }

  const nonHumanBefore = fake.state.calls;
  const nonHuman = await preStepHook(gateCtx, agent, [
    { ...fitHuman('texto interno'), source: { kind: 'plan-mode', form: 'notice' } },
  ]);
  if (nonHuman?.messages?.length !== 1 || fake.state.calls !== nonHumanBefore) {
    gateProblems.push('a non-human message triggered the skill fit gate');
  }

  const lowBefore = fake.state.calls;
  const low = await preStepHook(gateCtx, agent, [
    fitHuman('apenas converse #fake:{"skill_1":{"type":"noul","noul":0.1}}'),
  ]);
  if (low?.messages?.length !== 1 || fake.state.calls !== lowBefore + 1) {
    gateProblems.push('a request below the skill fit threshold still appended a notice');
  }

  const privateBefore = fake.state.calls;
  const privateDecision = await preStepHook(gateCtx, agent, [
    fitHuman(`leia ${PRIVATE_MARKER} agora #fake:{"skill_1":{"type":"noul","noul":0.99}}`),
  ]);
  if (privateDecision?.messages?.length !== 1 || fake.state.calls !== privateBefore) {
    gateProblems.push('a private marker still reached the provider or appended a skill notice');
  }
  if (gateProblems.length > 0) failures.push({ name: 'skill-fit-gate', problems: gateProblems });

  // On-demand tool result and invalid input.
  const toolProblems: string[] = [];
  const tool = gateCtx.registered.get('systemone_skill_fit');
  if (tool === undefined) {
    toolProblems.push('systemone_skill_fit is not registered');
  } else {
    const result = (await tool.execute(
      { request: 'revise o texto #fake:{"skill_2":{"type":"noul","noul":0.9,"confidence":0.9},"skill_1":{"type":"noul","noul":0.7}}' },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (
      result?.resolved !== true ||
      result?.skills?.[0]?.name !== 'humanizer' ||
      result?.skills?.length !== 2 ||
      result?.evaluated !== 2 ||
      result?.threshold !== 0.65
    ) {
      toolProblems.push(`skill fit tool result is wrong: ${JSON.stringify(result)}`);
    }
    const none = (await tool.execute(
      { request: 'nada #fake:{"skill_1":{"type":"noul","noul":0.1}}' },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (none?.resolved !== false || none?.skills?.length !== 0) {
      toolProblems.push(`low skill fit result is wrong: ${JSON.stringify(none)}`);
    }
    const invalidBefore = fake.state.calls;
    const invalid = (await tool.execute(
      { request: '   ' },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (invalid?.action !== 'invalid' || fake.state.calls !== invalidBefore) {
      toolProblems.push(`empty skill request was not invalid: ${JSON.stringify(invalid)}`);
    }
  }
  if (toolProblems.length > 0) failures.push({ name: 'skill-fit-tool', problems: toolProblems });

  // Disabled gate and tool, plus the missing service path.
  resetLiveConfig();
  resetJudgeCache();
  const offProblems: string[] = [];
  const offCtx = createFakeContext();
  offCtx.skills = createFakeSkills([{ name: 'alpha', description: 'First skill.', invocation: { modelInvocable: true, userInvocable: true } }]);
  applyPlugin(
    offCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      toolFit: { enabled: false },
      skillFit: { enabled: false },
    }),
  );
  const offBefore = fake.state.calls;
  const offDecision = await preStepHook(offCtx, fakeAgent([]), [fitHuman('revise #fake:{"skill_1":{"type":"noul","noul":0.99}}')]);
  if (offDecision?.messages?.length !== 1 || fake.state.calls !== offBefore) {
    offProblems.push('disabled skill fit gate still ran');
  }
  const offTool = offCtx.registered.get('systemone_skill_fit');
  if (offTool === undefined) {
    offProblems.push('systemone_skill_fit disappeared when the gate was disabled');
  } else {
    const offResult = (await offTool.execute(
      { request: 'qualquer' },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (offResult?.action !== 'unavailable' || !String(offResult?.reason ?? '').includes('skill fit gate off')) {
      offProblems.push(`disabled skill fit tool returned ${JSON.stringify(offResult)}`);
    }
  }
  if (offProblems.length > 0) failures.push({ name: 'skill-fit-disabled', problems: offProblems });

  // Missing skill service and registration error.
  resetLiveConfig();
  const missingCtx = createFakeContext();
  applyPlugin(
    missingCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      toolFit: { enabled: false },
    }),
  );
  const missingTool = missingCtx.registered.get('systemone_skill_fit');
  if (missingTool === undefined) {
    failures.push({ name: 'skill-fit-missing-service', problems: ['systemone_skill_fit not registered without skills service'] });
  } else {
    const missingResult = (await missingTool.execute(
      { request: 'qualquer' },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (missingResult?.action !== 'unavailable' || !String(missingResult?.reason ?? '').includes('skill registry unavailable')) {
      failures.push({
        name: 'skill-fit-missing-service',
        problems: [`expected unavailable without skill service, got ${JSON.stringify(missingResult)}`],
      });
    }
  }

  resetLiveConfig();
  resetJudgeCache();
  const brokenSkills = createFakeSkills([{ name: 'alpha', description: 'First skill.', invocation: { modelInvocable: true, userInvocable: true } }]);
  const brokenCtx = createFakeContext();
  brokenCtx.skills = brokenSkills;
  applyPlugin(
    brokenCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      toolFit: { enabled: false },
    }),
  );
  brokenSkills.fail = true;
  const brokenTool = brokenCtx.registered.get('systemone_skill_fit');
  if (brokenTool === undefined) {
    failures.push({ name: 'skill-fit-registry-error', problems: ['systemone_skill_fit not registered'] });
  } else {
    const brokenResult = (await brokenTool.execute(
      { request: 'qualquer' },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (
      brokenResult?.action !== 'unavailable' ||
      !String(brokenResult?.reason ?? '').includes('skill registry unavailable: skill registry boom')
    ) {
      failures.push({
        name: 'skill-fit-registry-error',
        problems: [`expected unavailable with registry cause, got ${JSON.stringify(brokenResult)}`],
      });
    }
  }

  // Rate limit of the on-demand skill fit tool.
  resetLiveConfig();
  resetJudgeCache();
  const rateCtx = createFakeContext();
  rateCtx.skills = createFakeSkills([{ name: 'alpha', description: 'First skill.', invocation: { modelInvocable: true, userInvocable: true } }]);
  applyPlugin(
    rateCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      toolFit: { enabled: false },
      skillFit: { maxPerMinute: 1 },
    }),
  );
  const rateProblems: string[] = [];
  const rateTool = rateCtx.registered.get('systemone_skill_fit');
  if (rateTool === undefined) {
    rateProblems.push('systemone_skill_fit is not registered in the rate-limit context');
  } else {
    const rateAgent = fakeAgent([]);
    rateAgent.session.id = 'rate-skill-selftest';
    const first = (await rateTool.execute(
      { request: 'primeiro #fake:{"skill_1":{"type":"noul","noul":0.9}}' },
      { agent: rateAgent, signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    const second = (await rateTool.execute(
      { request: 'segundo #fake:{"skill_1":{"type":"noul","noul":0.9}}' },
      { agent: rateAgent, signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (first?.resolved !== true || second?.action !== 'unavailable' || !/limit of 1/.test(String(second?.reason ?? ''))) {
      rateProblems.push(`rate limit failed: first=${JSON.stringify(first)} second=${JSON.stringify(second)}`);
    }
  }
  if (rateProblems.length > 0) failures.push({ name: 'skill-fit-rate-limit', problems: rateProblems });

  // Subagent switch and skill upload disposal.
  resetLiveConfig();
  const subCtx = createFakeContext();
  subCtx.skills = createFakeSkills([{ name: 'alpha', description: 'First skill.', invocation: { modelInvocable: true, userInvocable: true } }]);
  applyPlugin(
    subCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      toolFit: { enabled: false },
      skillFit: { runInSubagents: false },
    }),
  );
  const subBefore = fake.state.calls;
  const subDecision = await preStepHook(subCtx, fakeAgent([], subHeader), [
    fitHuman('revise #fake:{"skill_1":{"type":"noul","noul":0.99}}'),
  ]);
  if (subDecision?.messages?.length !== 1 || fake.state.calls !== subBefore) {
    failures.push({ name: 'skill-fit-subagent', problems: ['the subagent switch did not skip the skill gate'] });
  }
  const disposeBefore = subCtx.skills?.registered.size;
  subCtx.dispose();
  if (disposeBefore !== 1 || subCtx.skills?.registered.size !== 0) {
    failures.push({ name: 'skill-registration-dispose', problems: ['dispose did not remove the embedded skill'] });
  }
}
