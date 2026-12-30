#!/usr/bin/env node
/**
 * Self-test for the gates and the five tools.
 *
 * Everything here runs against a local fake endpoint: transport, policy,
 * thresholds, actions, the privacy guard, the circuit breaker, the audit log
 * and the two-turn evidence window, with no provider credit spent and no
 * network access.
 *
 * Exit code 0 when every check passes, 1 otherwise.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Config } from '../dist/index.js';
import { runBashChecks } from './selftest-bash.ts';
import { runConclusionChecks, type SelftestEnv } from './selftest-conclusion.ts';
import { runGateMasterChecks } from './selftest-gates.ts';
import { runInjectionChecks } from './selftest-injection.ts';
import { runInjectionLogChecks } from './selftest-injection-log.ts';
import { runInjectionModuleChecks } from './selftest-injection-module.ts';
import { runCleanFetchChecks } from './selftest-clean-fetch.ts';
import { runCleanFetchSiteChecks } from './selftest-clean-fetch-sites.ts';
import { runLiveChecks } from './selftest-live.ts';
import { runPluginAuditChecks } from './selftest-plugin-audit.ts';
import { runRouteChecks } from './selftest-route.ts';
import { runSettingsChecks } from './selftest-settings.ts';
import { runSkillFitChecks } from './selftest-skill-fit.ts';
import { runToolFitChecks } from './selftest-tool-fit.ts';
import { runWebSearchChecks } from './selftest-web-search.ts';
import { runWebSearchSettingsChecks } from './selftest-web-search-settings.ts';
import { runWebSearchToolChecks } from './selftest-web-search-tool.ts';
import {
  KEY,
  PRIVATE_MARKER,
  applyPlugin,
  check,
  createFakeContext,
  runCase,
  startFake,
  type Failure,
  type TestCase,
} from './harness.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CATALOG = path.join(HERE, 'cases/selftest.jsonl');

const cases = fs
  .readFileSync(CATALOG, 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line.length > 0 && !line.startsWith('//'))
  .map((line) => JSON.parse(line) as TestCase);

const failures: Failure[] = [];

// The manifest is what makes this package a bundle and a client plugin. A
// rewrite that drops `dsh` breaks both at once, and the Host only says
// "declares no dsh.bundle" at boot.
const manifest = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
  main?: string;
  engines?: { node?: string };
  dsh?: { bundle?: { patch?: string }; client?: { platform?: string } };
  exports?: Record<string, unknown>;
  files?: string[];
};
const manifestProblems: string[] = [];
if (manifest.dsh?.bundle?.patch === undefined) {
  manifestProblems.push('dsh.bundle.patch missing');
} else if (!fs.existsSync(new URL(`../${manifest.dsh.bundle.patch}`, import.meta.url))) {
  manifestProblems.push(`dsh.bundle.patch points at a missing file: ${manifest.dsh.bundle.patch}`);
}
if (manifest.dsh?.client?.platform !== 'web') manifestProblems.push('dsh.client.platform is not web');
const clientExport = manifest.exports?.['./client'];
if (clientExport === undefined) manifestProblems.push('exports ./client missing');
if (manifest.main === undefined || !fs.existsSync(new URL(`../${manifest.main}`, import.meta.url))) {
  manifestProblems.push('main entry is missing on disk');
}
if (typeof clientExport === 'string' && !fs.existsSync(new URL(`../${clientExport}`, import.meta.url))) {
  manifestProblems.push('exports ./client points at a missing file');
}
for (const entry of manifest.files ?? []) {
  if (entry.includes('*')) continue;
  if (!fs.existsSync(new URL(`../${entry}`, import.meta.url))) {
    manifestProblems.push(`files points at a missing file: ${entry}`);
  }
}
  if (manifestProblems.length > 0) failures.push({ name: 'manifest', problems: manifestProblems });

const fake = await startFake();
const logDir = fs.mkdtempSync(path.join(os.tmpdir(), 'systemone-selftest-'));
process.env[KEY] = process.env[KEY] ?? 'selftest-key';

const config = Config({
  provider: 'systemone',
  baseURL: fake.url,
  timeoutMs: 4000,
  privacy: { markers: [PRIVATE_MARKER] },
  log: { enabled: true, dir: logDir },
});

const ctx = createFakeContext();
applyPlugin(ctx, config);

let passed = 0;
const expectedTools = [
  'systemone_command_risk',
  'systemone_conclusion_check',
  'systemone_injection_scan',
  'systemone_decide',
  'systemone_tool_fit',
  'systemone_skill_fit',
  'systemone_plugin_audit',
  'systemone_web_search_config',
];
const missingTools = expectedTools.filter((name) => !ctx.registered.has(name));
if (missingTools.length > 0) {
  failures.push({ name: 'tools', problems: [`not registered: ${missingTools.join(', ')}`] });
}

for (const testCase of cases) {
  const observed = await runCase(ctx, testCase);
  const problems = check(observed, testCase.expect);
  if (problems.length === 0) passed += 1;
  else failures.push({ name: testCase.name ?? 'case', problems, observed });
}

const env: SelftestEnv = {
  fake,
  ctx,
  logDir,
  failures,
  subHeader: { origin: 'subagent', parentSession: 'root-selftest', delegationDepth: 1 },
};

await runConclusionChecks(env);
await runBashChecks(env);
await runRouteChecks(env);
await runSettingsChecks(env);
await runGateMasterChecks(env);
runInjectionModuleChecks(env);
await runInjectionChecks(env);
await runInjectionLogChecks(env);
await runToolFitChecks(env);
await runSkillFitChecks(env);
await runLiveChecks(env);
await runCleanFetchChecks(env);
await runCleanFetchSiteChecks(env);
await runPluginAuditChecks(env);
await runWebSearchChecks(env);
await runWebSearchSettingsChecks(env);
await runWebSearchToolChecks(env);

fake.server.close();
fs.rmSync(logDir, { recursive: true, force: true });

console.log(`selftest: ${passed}/${cases.length} cases, ${fake.state.calls} calls to the fake endpoint`);
console.log(`  privacy guard: ${env.privacySkipped === true ? 'ok' : 'FAILED'}`);
console.log(
  `  circuit breaker: ${(env.breakerCalls ?? 99) <= 3 ? 'ok' : 'FAILED'} (${String(env.breakerCalls)} calls over 4 attempts)`,
);
console.log(`  log without raw text: ${failures.some((failure) => failure.name === 'log-privacy') ? 'FAILED' : 'ok'}`);
for (const failure of failures) {
  console.error(`  ! ${failure.name}: ${failure.problems.join('; ')}`);
  if (failure.observed !== undefined) console.error(`    observed: ${JSON.stringify(failure.observed)}`);
}
process.exitCode = failures.length === 0 ? 0 : 1;
