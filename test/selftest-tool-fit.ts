/**
 * Tool fit module, gate, tool and rate limit checks.
 */
import { Config, resetJudgeCache } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import { plain } from '../dist/plain.js';
import { runToolFitModuleChecks } from './selftest-tool-fit-module.ts';
import type { ConfigShape } from '../src/types.ts';
import type { SelftestEnv } from './selftest-conclusion.ts';
import {
  PRIVATE_MARKER,
  applyPlugin,
  createFakeContext,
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
    id: 'fit-human',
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
 * Run the tool fit module, gate and tool checks.
 *
 * @param env - shared selftest environment.
 */
export async function runToolFitChecks(env: SelftestEnv): Promise<void> {
  const { fake, ctx, logDir, failures, subHeader } = env;

  await runToolFitModuleChecks(env);

  // Config defaults for the gate and per-tool switches.
  const defaultConfig = plain(Config({})) as unknown as ConfigShape;
  const defaultProblems: string[] = [];
  if (defaultConfig.toolFit?.fitAbove !== 0.65) defaultProblems.push('toolFit.fitAbove default is not 0.65');
  if (defaultConfig.toolFit?.maxTools !== 3) defaultProblems.push('toolFit.maxTools default is not 3');
  if (defaultConfig.tools?.commandRisk !== true || defaultConfig.tools?.toolFit !== true) {
    defaultProblems.push('tools per-tool defaults are not true');
  }
  if (defaultProblems.length > 0) failures.push({ name: 'tool-fit-defaults', problems: defaultProblems });

  // Gate and on-demand tool for tool fit.
  resetLiveConfig();
  resetJudgeCache();
  const fitNoticeProblems: string[] = [];
  const gateBefore = fake.state.calls;
  const fitDecision = await preStepHook(
    ctx,
    fakeAgent([]),
    [
      fitHuman(
        'adicione 5 cenouras na minha lista #fake:{"tool_3":{"type":"noul","noul":0.93},"tool_1":{"type":"noul","noul":0.72}}',
      ),
    ],
  );
  if (fitDecision?.messages?.length !== 2) {
    fitNoticeProblems.push(`expected one appended message, got ${String(fitDecision?.messages?.length)}`);
  } else {
    const notice = fitDecision.messages[1];
    const noticeText = messageText(notice);
    if (notice?.source?.kind !== 'systemone-tool-fit') fitNoticeProblems.push('notice source kind is wrong');
    if (!noticeText.includes('systemone_decide') || !/systemone_decide \(93%\)/.test(noticeText)) {
      fitNoticeProblems.push(`notice does not include systemone_decide at 93%: ${noticeText}`);
    }
    if (!noticeText.includes('systemone_command_risk')) {
      fitNoticeProblems.push(`notice does not include the second selected tool: ${noticeText}`);
    }
  }
  if (fake.state.calls - gateBefore !== 1) {
    fitNoticeProblems.push(`expected one provider call for the gate, got ${fake.state.calls - gateBefore}`);
  }

  const nonHumanBefore = fake.state.calls;
  const noticeMessages: PreStepMessage[] = [
    { ...fitHuman('texto interno'), source: { kind: 'plan-mode', form: 'notice' } },
  ];
  const nonHumanDecision = await preStepHook(ctx, fakeAgent([]), noticeMessages);
  if (nonHumanDecision?.messages?.length !== 1 || fake.state.calls !== nonHumanBefore) {
    fitNoticeProblems.push('a non-human message triggered the tool fit gate');
  }

  const noFitBefore = fake.state.calls;
  const noFitDecision = await preStepHook(ctx, fakeAgent([]), [
    fitHuman('apenas converse #fake:{"tool_1":{"type":"noul","noul":0.1}}'),
  ]);
  if (noFitDecision?.messages?.length !== 1 || fake.state.calls !== noFitBefore + 1) {
    fitNoticeProblems.push('a request below the threshold still appended a notice');
  }

  const privateBefore = fake.state.calls;
  const privateDecision = await preStepHook(ctx, fakeAgent([]), [
    fitHuman(`leia ${PRIVATE_MARKER} agora #fake:{"tool_1":{"type":"noul","noul":0.99}}`),
  ]);
  if (privateDecision?.messages?.length !== 1 || fake.state.calls !== privateBefore) {
    fitNoticeProblems.push('a private marker still reached the provider or appended a notice');
  }

  const timelineBefore = fake.state.calls;
  const timelineNotice: PreStepMessage = {
    id: 'timeline-notice',
    role: 'user',
    source: { kind: 'user' },
    content: [
      {
        type: 'text',
        text: 'Continue task tree "build" (tree_1) from its saved progress. Tasks active at the checkpoint: none.',
      },
    ],
  };
  const timelineDecision = await preStepHook(ctx, fakeAgent([]), [timelineNotice]);
  if (timelineDecision?.messages?.length !== 1 || fake.state.calls !== timelineBefore) {
    fitNoticeProblems.push('a synthetic DSH timeline notice triggered the tool fit gate');
  }

  const goalBefore = fake.state.calls;
  const goalNotice: PreStepMessage = {
    id: 'goal-reference',
    role: 'user',
    source: { kind: 'user' },
    content: [{ type: 'text', text: 'Reference attachments for the goal objective.' }],
  };
  const goalDecision = await preStepHook(ctx, fakeAgent([]), [goalNotice]);
  if (goalDecision?.messages?.length !== 1 || fake.state.calls !== goalBefore) {
    fitNoticeProblems.push('a synthetic DSH goal reference notice triggered the tool fit gate');
  }

  const imageBefore = fake.state.calls;
  const imageOnly: PreStepMessage = {
    id: 'image-only',
    role: 'user',
    source: { kind: 'user' },
    content: [{ type: 'image', attachment: 'att-selftest' }],
  };
  const imageDecision = await preStepHook(ctx, fakeAgent([]), [imageOnly]);
  if (imageDecision?.messages?.length !== 1 || fake.state.calls !== imageBefore) {
    fitNoticeProblems.push('an image-only message triggered the tool fit gate');
  }

  const fitTool = ctx.registered.get('systemone_tool_fit');
  if (fitTool === undefined) {
    fitNoticeProblems.push('systemone_tool_fit is not registered');
  } else {
    const fitResult = (await fitTool.execute(
      {
        request:
          'consulta livre #fake:{"tool_3":{"type":"noul","noul":0.9,"confidence":0.9},"tool_1":{"type":"noul","noul":0.7}}',
      },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (
      fitResult?.resolved !== true ||
      fitResult?.tools?.[0]?.name !== 'systemone_decide' ||
      fitResult?.tools?.length !== 2 ||
      fitResult?.evaluated !== 4 ||
      fitResult?.threshold !== 0.65
    ) {
      fitNoticeProblems.push(`tool fit result is wrong: ${JSON.stringify(fitResult)}`);
    }
    const lowResult = (await fitTool.execute(
      { request: 'nada #fake:{"tool_1":{"type":"noul","noul":0.1}}' },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (lowResult?.resolved !== false || lowResult?.tools?.length !== 0) {
      fitNoticeProblems.push(`low fit result is wrong: ${JSON.stringify(lowResult)}`);
    }
    const invalidBefore = fake.state.calls;
    const invalidResult = (await fitTool.execute(
      { request: '   ' },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (invalidResult?.action !== 'invalid' || fake.state.calls !== invalidBefore) {
      fitNoticeProblems.push(`empty request was not invalid without a call: ${JSON.stringify(invalidResult)}`);
    }
  }
  if (fitNoticeProblems.length > 0) failures.push({ name: 'tool-fit-runtime', problems: fitNoticeProblems });

  // Rate limit of the on-demand tool fit tool.
  resetLiveConfig();
  resetJudgeCache();
  const fitRateCtx = createFakeContext();
  applyPlugin(
    fitRateCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      toolFit: { maxPerMinute: 1 },
    }),
  );
  const fitRateProblems: string[] = [];
  const fitRateTool = fitRateCtx.registered.get('systemone_tool_fit');
  if (fitRateTool === undefined) {
    fitRateProblems.push('systemone_tool_fit is not registered in the rate-limit context');
  } else {
    const rateAgent = fakeAgent([]);
    rateAgent.session.id = 'rate-fit-selftest';
    const rateFirst = (await fitRateTool.execute(
      { request: 'primeiro #fake:{"tool_1":{"type":"noul","noul":0.9}}' },
      { agent: rateAgent, signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    const rateSecond = (await fitRateTool.execute(
      { request: 'segundo #fake:{"tool_1":{"type":"noul","noul":0.9}}' },
      { agent: rateAgent, signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (
      rateFirst?.resolved !== true ||
      rateSecond?.action !== 'unavailable' ||
      !/limit of 1/.test(rateSecond?.reason ?? '')
    ) {
      fitRateProblems.push(
        `rate limit failed: first=${JSON.stringify(rateFirst)} second=${JSON.stringify(rateSecond)}`,
      );
    }
  }
  if (fitRateProblems.length > 0) failures.push({ name: 'tool-fit-rate-limit', problems: fitRateProblems });

  // Gate disabled and subagent switch.
  resetLiveConfig();
  const fitOffCtx = createFakeContext();
  applyPlugin(
    fitOffCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      toolFit: { enabled: false },
    }),
  );
  const fitOffProblems: string[] = [];
  const offBefore = fake.state.calls;
  const offDecision = await preStepHook(
    fitOffCtx,
    fakeAgent([]),
    [fitHuman('adicione algo #fake:{"tool_1":{"type":"noul","noul":0.99}}')],
  );
  if (offDecision?.messages?.length !== 1 || fake.state.calls !== offBefore) {
    fitOffProblems.push('disabled tool fit gate still ran');
  }
  const offTool = fitOffCtx.registered.get('systemone_tool_fit');
  if (offTool === undefined) {
    fitOffProblems.push('systemone_tool_fit disappeared when the gate was disabled');
  } else {
    const offResult = (await offTool.execute(
      { request: 'qualquer' },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (offResult?.action !== 'unavailable') {
      fitOffProblems.push(`disabled gate tool returned ${JSON.stringify(offResult)}`);
    }
  }
  if (fitOffProblems.length > 0) failures.push({ name: 'tool-fit-disabled', problems: fitOffProblems });

  // A tool registry failure is reported as unavailable with its reason, not as
  // an empty catalog.
  resetLiveConfig();
  const brokenRegistry = createFakeContext();
  applyPlugin(
    brokenRegistry,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
    }),
  );
  brokenRegistry.tools.getAll = () => {
    throw new Error('registry boom');
  };
  const brokenTool = brokenRegistry.registered.get('systemone_tool_fit');
  if (brokenTool === undefined) {
    failures.push({ name: 'tool-fit-registry-error', problems: ['systemone_tool_fit not registered'] });
  } else {
    const brokenResult = (await brokenTool.execute(
      { request: 'adicione algo' },
      { agent: fakeAgent([]), signal: AbortSignal.timeout(10_000) },
    )) as ToolResult;
    if (
      brokenResult?.action !== 'unavailable' ||
      !(brokenResult?.reason ?? '').includes('tool registry unavailable: registry boom')
    ) {
      failures.push({
        name: 'tool-fit-registry-error',
        problems: [`expected unavailable with the registry cause, got ${JSON.stringify(brokenResult)}`],
      });
    }
  }

  resetLiveConfig();
  const fitSubCtx = createFakeContext();
  applyPlugin(
    fitSubCtx,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      toolFit: { runInSubagents: false },
    }),
  );
  const subFitBefore = fake.state.calls;
  const subFitDecision = await preStepHook(
    fitSubCtx,
    fakeAgent([], subHeader),
    [fitHuman('adicione algo #fake:{"tool_1":{"type":"noul","noul":0.99}}')],
  );
  if (subFitDecision?.messages?.length !== 1 || fake.state.calls !== subFitBefore) {
    failures.push({ name: 'tool-fit-subagent', problems: ['the subagent switch did not skip the gate'] });
  }
}
