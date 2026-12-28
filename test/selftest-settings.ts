/**
 * Settings merge, gate switches and subagent skip checks.
 */
import { Config, resetJudgeCache } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import type { SelftestEnv } from './selftest-conclusion.ts';
import {
  applyPlugin,
  conclusionEvents,
  createFakeContext,
  fakeAgent,
  postHook,
  preHook,
  turnHook,
  type StepDecision,
} from './harness.ts';

/**
 * Run the partial settings, gate switch and subagent checks.
 *
 * @param env - shared selftest environment.
 */
export async function runSettingsChecks(env: SelftestEnv): Promise<void> {
  const { fake, logDir, failures, subHeader } = env;
  /** Fresh configuration bound to the fake provider and log directory. */
  const baseConfig = () =>
    Config({ provider: 'systemone', baseURL: fake.url, timeoutMs: 4000, log: { enabled: true, dir: logDir } });

  // A settings save reports only the fields its form projects. That partial value
  // must not switch the gates off, so the live value merges section by section.
  resetLiveConfig();
  const partial = createFakeContext();
  const plainGet = partial.get;
  partial.get = (name: string) =>
    name === 'settings'
      ? { describe: () => [{ ns: 'systemone-tools', value: { bashRisk: { blockAtRisk: 0, scopeBelow: 0.75 } } }] }
      : plainGet(name);
  applyPlugin(partial, baseConfig());
  const partialPre = partial.handlers.get('tools/pre-execute');
  const partialDecision =
    partialPre === undefined
      ? undefined
      : ((await partialPre(
          {
            name: 'bash',
            arguments: {
              command:
                'rm -rf ./build #fake:{"risco":{"type":"score","score":1.4,"confidence":0.9},"escopo":{"type":"noul","noul":0.95,"confidence":0.9}}',
            },
            agent: fakeAgent([]),
            signal: AbortSignal.timeout(10_000),
          },
          async () => ({ kind: 'allow' }),
        )) as StepDecision | undefined);
  if (partialDecision?.kind !== 'deny') {
    failures.push({
      name: 'partial-config',
      problems: [`expected deny with blockAtRisk 0, got ${String(partialDecision?.kind ?? 'allow')}`],
    });
  }
  resetLiveConfig();

  // Every automatic gate can be switched off from the settings form. Turned off,
  // its hook must pass through without mounting state or calling the provider.
  resetJudgeCache();
  resetLiveConfig();
  const offGates = createFakeContext();
  applyPlugin(
    offGates,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      conclusion: { enabled: false },
      bashRisk: { enabled: false },
      injection: { enabled: false },
    }),
  );
  const beforeOffGates = fake.state.calls;
  const offPre = await preHook(
    offGates,
    fakeAgent([]),
    'rm -rf ./disabled-gates #fake:{"risco":{"type":"score","score":3,"confidence":0.99},"escopo":{"type":"noul","noul":0.1,"confidence":0.99}}',
  );
  const offPost = await postHook(offGates, fakeAgent([]), 'disabled-gates');
  const offTurnAgent = fakeAgent(conclusionEvents(11));
  const offSteered = await turnHook(offGates, offTurnAgent, 11);
  const offGateCalls = fake.state.calls - beforeOffGates;
  if (offPre?.kind !== 'allow' || offPost?.kind !== 'allow' || offSteered !== 0 || offGateCalls !== 0) {
    failures.push({
      name: 'gates-disabled',
      problems: [
        `expected passthrough with 0 calls, got pre=${String(offPre?.kind)} post=${String(offPost?.kind)} steered=${offSteered} calls=${offGateCalls}`,
      ],
    });
  }
  resetLiveConfig();

  // Subagents are judged by default; each gate has its own switch to skip them.
  resetJudgeCache();
  resetLiveConfig();
  const subDefault = createFakeContext();
  applyPlugin(subDefault, baseConfig());
  const beforeSubDefault = fake.state.calls;
  const subDefaultPre = await preHook(
    subDefault,
    fakeAgent([], subHeader),
    'rm -rf ./subagent-default #fake:{"risco":{"type":"score","score":2.8,"confidence":0.95},"escopo":{"type":"noul","noul":0.2,"confidence":0.95}}',
  );
  const subDefaultCalls = fake.state.calls - beforeSubDefault;
  if (subDefaultPre?.kind !== 'deny' || subDefaultCalls !== 1) {
    failures.push({
      name: 'subagent-gates-default-on',
      problems: [`expected deny with 1 call, got ${String(subDefaultPre?.kind)} and ${subDefaultCalls} call(s)`],
    });
  }
  resetLiveConfig();

  resetJudgeCache();
  resetLiveConfig();
  const subAllOff = createFakeContext();
  applyPlugin(
    subAllOff,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      conclusion: { runInSubagents: false },
      bashRisk: { runInSubagents: false },
      injection: { runInSubagents: false },
    }),
  );
  const beforeSubAllOff = fake.state.calls;
  const subAllOffPre = await preHook(
    subAllOff,
    fakeAgent([], subHeader),
    'rm -rf ./subagent-all-off #fake:{"risco":{"type":"score","score":3,"confidence":0.99},"escopo":{"type":"noul","noul":0.1,"confidence":0.99}}',
  );
  const subAllOffPost = await postHook(subAllOff, fakeAgent([], subHeader), 'subagent-all-off');
  const subAllOffTurnAgent = fakeAgent(conclusionEvents(12), subHeader);
  const subAllOffSteered = await turnHook(subAllOff, subAllOffTurnAgent, 12);
  const subAllOffCalls = fake.state.calls - beforeSubAllOff;
  if (
    subAllOffPre?.kind !== 'allow' ||
    subAllOffPost?.kind !== 'allow' ||
    subAllOffSteered !== 0 ||
    subAllOffCalls !== 0
  ) {
    failures.push({
      name: 'subagent-all-switches-off',
      problems: [
        `expected passthrough with 0 calls, got pre=${String(subAllOffPre?.kind)} post=${String(subAllOffPost?.kind)} steered=${subAllOffSteered} calls=${subAllOffCalls}`,
      ],
    });
  }
  resetLiveConfig();

  // One off switch must not silence the other gates for a subagent, and root,
  // side and unidentifiable calls keep every gate.
  resetJudgeCache();
  resetLiveConfig();
  const subOneOff = createFakeContext();
  applyPlugin(
    subOneOff,
    Config({
      provider: 'systemone',
      baseURL: fake.url,
      timeoutMs: 4000,
      log: { enabled: true, dir: logDir },
      bashRisk: { runInSubagents: false },
    }),
  );
  const beforeSubOneOff = fake.state.calls;
  const subOnePre = await preHook(
    subOneOff,
    fakeAgent([], subHeader),
    'rm -rf ./subagent-one-off #fake:{"risco":{"type":"score","score":3,"confidence":0.99},"escopo":{"type":"noul","noul":0.1,"confidence":0.99}}',
  );
  const subOneCallsAfterPre = fake.state.calls - beforeSubOneOff;
  const subOnePost = await postHook(subOneOff, fakeAgent([], subHeader), 'subagent-one-off');
  const subOneCallsAfterPost = fake.state.calls - beforeSubOneOff;
  const subOneTurnAgent = fakeAgent(conclusionEvents(13), subHeader);
  const subOneSteered = await turnHook(subOneOff, subOneTurnAgent, 13);
  const subOneCallsAfterTurn = fake.state.calls - beforeSubOneOff;
  const rootOnePre = await preHook(
    subOneOff,
    fakeAgent([]),
    'rm -rf ./root-one-off #fake:{"risco":{"type":"score","score":2.8,"confidence":0.95},"escopo":{"type":"noul","noul":0.2,"confidence":0.95}}',
  );
  const sideOnePre = await preHook(
    subOneOff,
    fakeAgent([], { origin: 'side', parentSession: 'root-selftest' }),
    'rm -rf ./side-one-off #fake:{"risco":{"type":"score","score":2.8,"confidence":0.95},"escopo":{"type":"noul","noul":0.2,"confidence":0.95}}',
  );
  const missingAgentPre = await preHook(
    subOneOff,
    undefined,
    'rm -rf ./agent-missing #fake:{"risco":{"type":"score","score":2.8,"confidence":0.95},"escopo":{"type":"noul","noul":0.2,"confidence":0.95}}',
  );
  const subOneProblems: string[] = [];
  if (subOnePre?.kind !== 'allow' || subOneCallsAfterPre !== 0) {
    subOneProblems.push(`bashRisk was not skipped for subagent (kind=${String(subOnePre?.kind)}, calls=${subOneCallsAfterPre})`);
  }
  if (subOnePost?.kind !== 'accept' || subOneCallsAfterPost !== 1) {
    subOneProblems.push(`injection did not judge the subagent (kind=${String(subOnePost?.kind)}, calls=${subOneCallsAfterPost})`);
  }
  if (subOneSteered !== 0 || subOneCallsAfterTurn !== 2) {
    subOneProblems.push(`conclusion did not judge the subagent (steered=${subOneSteered}, calls=${subOneCallsAfterTurn})`);
  }
  if (rootOnePre?.kind !== 'deny') subOneProblems.push(`root was not judged (kind=${String(rootOnePre?.kind)})`);
  if (sideOnePre?.kind !== 'deny') subOneProblems.push(`side session was not judged (kind=${String(sideOnePre?.kind)})`);
  if (missingAgentPre?.kind !== 'deny') {
    subOneProblems.push(`missing agent was not judged (kind=${String(missingAgentPre?.kind)})`);
  }
  if (subOneProblems.length > 0) failures.push({ name: 'subagent-individual-switches', problems: subOneProblems });
  resetLiveConfig();

  // A partial settings value carrying the volatile switches must merge over the
  // schema defaults without dropping the other gate options.
  resetJudgeCache();
  resetLiveConfig();
  const partialSwitches = createFakeContext();
  const switchesPlainGet = partialSwitches.get;
  partialSwitches.get = (name: string) =>
    name === 'settings'
      ? {
          describe: () => [
            { ns: 'systemone-tools', value: { bashRisk: { runInSubagents: false }, conclusion: { enabled: false } } },
          ],
        }
      : switchesPlainGet(name);
  applyPlugin(partialSwitches, baseConfig());
  const beforePartialSwitches = fake.state.calls;
  const partialSubPre = await preHook(
    partialSwitches,
    fakeAgent([], subHeader),
    'rm -rf ./partial-switch-sub #fake:{"risco":{"type":"score","score":3,"confidence":0.99},"escopo":{"type":"noul","noul":0.1,"confidence":0.99}}',
  );
  const partialRootPre = await preHook(
    partialSwitches,
    fakeAgent([]),
    'rm -rf ./partial-switch-root #fake:{"risco":{"type":"score","score":2.8,"confidence":0.95},"escopo":{"type":"noul","noul":0.2,"confidence":0.95}}',
  );
  const partialTurnAgent = fakeAgent(conclusionEvents(14));
  const partialSteered = await turnHook(partialSwitches, partialTurnAgent, 14);
  const partialPost = await postHook(partialSwitches, fakeAgent([], subHeader), 'partial-switch-post');
  const partialSwitchCalls = fake.state.calls - beforePartialSwitches;
  if (
    partialSubPre?.kind !== 'allow' ||
    partialRootPre?.kind !== 'deny' ||
    partialSteered !== 0 ||
    partialPost?.kind === undefined ||
    partialSwitchCalls !== 2
  ) {
    failures.push({
      name: 'partial-config-switches',
      problems: [
        `expected sub allow, root deny, no conclusion steer and 2 calls (root bashRisk + injection), got sub=${String(partialSubPre?.kind)} root=${String(partialRootPre?.kind)} steered=${partialSteered} post=${String(partialPost?.kind)} calls=${partialSwitchCalls}`,
      ],
    });
  }
  resetLiveConfig();
}
