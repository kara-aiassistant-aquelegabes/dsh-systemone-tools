/**
 * Bash risk gate, carve-outs, verdict cache and privacy guard checks.
 */
import { resetJudgeCache } from '../dist/index.js';
import type { SelftestEnv } from './selftest-conclusion.ts';
import {
  PRIVATE_MARKER,
  STATE_SENTINEL,
  runCase,
  type StepDecision,
  type ToolResult,
} from './harness.ts';

/**
 * Run the shell risk gate and privacy checks.
 *
 * @param env - shared selftest environment.
 */
export async function runBashChecks(env: SelftestEnv): Promise<void> {
  const { fake, ctx, failures } = env;

  // The privacy guard must stop the call before the wire, so the counter stays put.
  // The command writes on purpose: a read would never reach the guard at all.
  const before = fake.state.calls;
  await runCase(ctx, {
    tool: 'bashRisk',
    command: `rm -rf ./dist # ${PRIVATE_MARKER} ${STATE_SENTINEL} #fake:{"risco":{"type":"score","score":3,"confidence":0.99},"escopo":{"type":"noul","noul":1,"confidence":0.99}}`,
  });
  const privateSkipped = fake.state.calls === before;
  env.privacySkipped = privateSkipped;
  if (!privateSkipped) failures.push({ name: 'privacy-guard', problems: ['the private marker did not stop the call'] });

  // The free consultation shares that guard: a private marker never reaches the
  // wire, and the caller learns why without paying for the round trip.
  const beforeDecision = fake.state.calls;
  const guarded = await runCase(ctx, {
    tool: 'tools.systemone_decide',
    args: {
      state: `a context that quotes ${PRIVATE_MARKER} in the middle: ${STATE_SENTINEL}`,
      question: 'do I publish the release?',
    },
    pick: ['action'],
  });
  if (fake.state.calls !== beforeDecision) {
    failures.push({ name: 'decision-privacy', problems: ['the consultation went to the provider with a private marker'] });
  }
  const guardedTool = guarded.tool as ToolResult | undefined;
  if (guardedTool?.action !== 'unavailable') {
    failures.push({
      name: 'decision-privacy',
      problems: [`expected unavailable, got ${String(guardedTool?.action)}`],
    });
  }

  // A bad argument is rejected by the shape check, before any provider call.
  const beforeInvalid = fake.state.calls;
  await runCase(ctx, { tool: 'tools.systemone_decide', args: { state: 'x', question: '' }, pick: ['action'] });
  if (fake.state.calls !== beforeInvalid) {
    failures.push({ name: 'invalid-decision-without-call', problems: ['an invalid argument spent a call'] });
  }

  // Git is carved out: a plain commit or push never reaches the provider, a
  // history-destroying subcommand always does.
  const beforeSafeGit = fake.state.calls;
  await runCase(ctx, { tool: 'bashRisk', command: 'git commit -m "fix: something" 2>&1 | tail -2' });
  const safeGitCalls = fake.state.calls - beforeSafeGit;
  if (safeGitCalls !== 0) {
    failures.push({ name: 'git-commit-without-call', problems: [`there were ${safeGitCalls} call(s) to the provider`] });
  }

  const beforeForceGit = fake.state.calls;
  await runCase(ctx, {
    tool: 'bashRisk',
    command:
      'git push --force origin main #fake:{"risco":{"type":"score","score":2.7,"confidence":0.95},"escopo":{"type":"noul","noul":0.9,"confidence":0.95}}',
  });
  const forceGitCalls = fake.state.calls - beforeForceGit;
  if (forceGitCalls !== 1) {
    failures.push({ name: 'git-force-judged', problems: [`expected 1 call, there were ${forceGitCalls}`] });
  }

  // Installing is ordinary work now, publishing is not.
  resetJudgeCache();
  const beforeInstall = fake.state.calls;
  await runCase(ctx, { tool: 'bashRisk', command: 'pnpm install 2>&1 | tail -5' });
  await runCase(ctx, { tool: 'bashRisk', command: 'npm i -g pnpm@10 2>&1 | tail -3' });
  await runCase(ctx, { tool: 'bashRisk', command: 'dsh plugin --profile web add /app/data/projects/dsh-systemone-tools' });
  const installCalls = fake.state.calls - beforeInstall;
  if (installCalls !== 0) {
    failures.push({ name: 'install-without-call', problems: [`there were ${installCalls} call(s) to the provider`] });
  }

  const beforePublish = fake.state.calls;
  await runCase(ctx, {
    tool: 'bashRisk',
    command:
      'npm publish #fake:{"risco":{"type":"score","score":2.6,"confidence":0.94},"escopo":{"type":"noul","noul":0.9,"confidence":0.94}}',
  });
  const publishCalls = fake.state.calls - beforePublish;
  if (publishCalls !== 1) {
    failures.push({ name: 'publish-judged', problems: [`expected 1 call, there were ${publishCalls}`] });
  }

  // The GitHub CLI is carved out like git. `gh` is the tool the request names
  // when the user asks for GitHub work, and judging `gh issue close` on scope
  // refused a command the request had stated (measured 2026-12-08: risk 1.35,
  // scope 33%, minimum 70%). The verbs that cannot be undone stay judged.
  resetJudgeCache();
  const beforeGh = fake.state.calls;
  for (const command of [
    'gh issue list --repo o/r --state open',
    'gh issue close 1 --repo o/r --reason completed',
    'gh issue comment 1 --repo o/r --body @/tmp/reply.md',
    'gh pr create --title x --body-file /tmp/b.md',
    'gh release create v1.0.0 --notes-file /tmp/n.md',
    'gh repo view o/r --json apiUrl',
  ]) {
    await runCase(ctx, { tool: 'bashRisk', command });
  }
  const ghCalls = fake.state.calls - beforeGh;
  if (ghCalls !== 0) {
    failures.push({ name: 'gh-without-call', problems: [`there were ${ghCalls} call(s) to the provider`] });
  }

  for (const [name, command] of [
    ['gh-api-judged', 'gh api -X PATCH /repos/o/r/issues/1 -f state=completed'],
    ['gh-repo-delete-judged', 'gh repo delete o/r --yes'],
    ['gh-secret-judged', 'gh secret set TOKEN --body x'],
  ] as const) {
    const beforeGhJudge = fake.state.calls;
    await runCase(ctx, {
      tool: 'bashRisk',
      command: `${command} #fake:{"risco":{"type":"score","score":2.5,"confidence":0.93},"escopo":{"type":"noul","noul":0.85,"confidence":0.93}}`,
    });
    const calls = fake.state.calls - beforeGhJudge;
    if (calls !== 1) {
      failures.push({ name, problems: [`expected 1 call, there were ${calls}`] });
    }
  }

  // An uncertain score asks instead of denying. Measured on 2026-12-08: `gh issue
  // close` came back risk 1.96 at confidence 0.02, probabilities 0.01/0.49/0.03/
  // 0.47, and the old order judged `blockAtRisk` first, so a coin toss between
  // "reversible write" and "irreversible" turned into a denial of the command the
  // user had asked for. Certainty is checked before the risk ceiling now.
  const uncertain = await runCase(ctx, {
    tool: 'bashRisk',
    command:
      'git push --force origin main #fake:{"risco":{"type":"score","score":1.96,"confidence":0.02},"escopo":{"type":"noul","noul":0.56,"confidence":0.9}}',
  });
  const uncertainDecision = uncertain.decision as StepDecision | undefined;
  if (uncertainDecision?.kind !== 'ask') {
    failures.push({ name: 'uncertain-asks', problems: [`expected ask, got ${String(uncertainDecision?.kind)}`] });
  }

  // The same judgement twice pays once: the verdict cache answers the repeat and
  // says so in the log.
  resetJudgeCache();
  const repeatCommand =
    'git push --force origin main #fake:{"risco":{"type":"score","score":2.2,"confidence":0.93},"escopo":{"type":"noul","noul":0.9,"confidence":0.93}}';
  const beforeFirst = fake.state.calls;
  await runCase(ctx, { tool: 'bashRisk', command: repeatCommand });
  const firstCalls = fake.state.calls - beforeFirst;
  const beforeSecond = fake.state.calls;
  await runCase(ctx, { tool: 'bashRisk', command: repeatCommand });
  const secondCalls = fake.state.calls - beforeSecond;
  if (firstCalls !== 1 || secondCalls !== 0) {
    failures.push({
      name: 'verdict-cache',
      problems: [`first run ${firstCalls} call(s), repeat ${secondCalls} call(s); expected 1 and 0`],
    });
  }
}
