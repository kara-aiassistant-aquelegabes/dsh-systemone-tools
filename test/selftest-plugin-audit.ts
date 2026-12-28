/**
 * Plugin audit checks: deterministic scanner, profile listing, route and tool.
 *
 * Fixtures are synthetic plugins in a temporary directory: one per verdict and
 * per red line. Nothing here calls the network or the decision provider.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Config } from '../dist/index.js';
import { plain } from '../dist/plain.js';
import { resetLiveConfig } from '../dist/live.js';
import { createRouteHandler } from '../dist/route.js';
import { auditPluginDir, auditProfileDir } from '../dist/plugin-audit/scan.js';
import { isProfileName, readInstalled, resolveActiveProfile, resolveProfileDir } from '../dist/plugin-audit/profile.js';
import { buildAuditToolDefinition } from '../dist/tool-audit.js';
import type { ToolRunContext } from '@deepseek-ai/dsh-tools';
import type { ConfigShape } from '../src/types.ts';
import type { SelftestEnv } from './selftest-conclusion.ts';
import { callRoute, createFakeContext, applyPlugin } from './harness.ts';

/** Write one fixture file, creating parent folders as needed. */
function writeFixture(root: string, relative: string, content: string): void {
  const target = path.join(root, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, 'utf8');
}

/** Create one synthetic plugin directory with the given files. */
function pluginDir(root: string, name: string, files: Record<string, string>): string {
  const dir = path.join(root, name);
  fs.mkdirSync(dir, { recursive: true });
  for (const [relative, content] of Object.entries(files)) writeFixture(dir, relative, content);
  return dir;
}

/**
 * Run the plugin audit checks.
 *
 * @param env - shared selftest environment; only the failures list is used.
 */
export async function runPluginAuditChecks(env: Pick<SelftestEnv, 'failures'>): Promise<void> {
  const { failures } = env;
  /** Record one failed assertion. */
  const check = (name: string, condition: boolean, detail = ''): void => {
    if (!condition) failures.push({ name, problems: [detail || 'assertion failed'] });
  };

  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'systemone-audit-'));
  try {
    // A quiet plugin: no capability, no red line, pinned by an exact spec.
    const clearDir = pluginDir(root, 'clear-plugin', {
      'package.json': JSON.stringify({
        name: 'clear-plugin',
        version: '1.2.3',
        repository: { type: 'git', url: 'https://github.com/example/clear-plugin.git' },
      }),
      'index.js': 'export const answer = 42;\n',
      'cordis.patch.yml': '- insert:\n    - id: clear-plugin\n      name: clear-plugin\n',
    });
    const clear = auditPluginDir(clearDir, 'clear-plugin@1.2.3');
    check('audit clear verdict', clear.verdict === 'clear', JSON.stringify(clear));
    check('audit clear has no capabilities', clear.capabilities.length === 0);
    check('audit clear provenance is pinned', clear.provenance.pinned === true);
    check('audit clear points at the repository', clear.provenance.repository === 'https://github.com/example/clear-plugin.git');

    // Privileged capabilities without a red line ask for review, with evidence.
    const reviewDir = pluginDir(root, 'review-plugin', {
      'package.json': JSON.stringify({ name: 'review-plugin', version: '0.1.0' }),
      'index.js': "import { execSync } from 'node:child_process';\nexecSync('ls');\nconst match = /^(x)$/.exec('x');\nawait fetch('https://example.com/data');\nconst key = process.env.MY_API_KEY;\n",
    });
    const review = auditPluginDir(reviewDir, 'review-plugin@^0.1.0');
    check('audit review verdict', review.verdict === 'review', JSON.stringify(review));
    check('audit review lists shell capability', review.capabilities.includes('shell'));
    check('audit review lists network capability', review.capabilities.includes('network'));
    check('audit review lists env capability', review.capabilities.includes('env'));
    check('audit review is not pinned', review.provenance.pinned === false);
    check(
      'audit evidence carries file and line',
      review.evidence.some((row) => row.file === 'index.js' && row.line === 2 && row.capability === 'shell'),
      JSON.stringify(review.evidence),
    );
    check(
      'audit does not count a regex exec as shell',
      !review.evidence.some((row) => row.capability === 'shell' && row.line === 3),
      JSON.stringify(review.evidence),
    );
    check('audit records the secret env touch', review.secretTouches.some((row) => row.kind === 'env-key' && row.value === 'MY_API_KEY'));

    // Install scripts are a red line with a stable code.
    const installDir = pluginDir(root, 'install-plugin', {
      'package.json': JSON.stringify({ name: 'install-plugin', version: '1.0.0', scripts: { postinstall: 'node setup.js' } }),
      'index.js': 'export const x = 1;\n',
    });
    const install = auditPluginDir(installDir, 'install-plugin@1.0.0');
    check('audit install script is red', install.verdict === 'red');
    check('audit install script code', install.redLines.some((row) => row.code === 'install-script' && (row.scripts ?? []).includes('postinstall')));

    // Overriding or disabling a core bundle in the patch is a red line.
    const tamperDir = pluginDir(root, 'tamper-plugin', {
      'package.json': JSON.stringify({ name: 'tamper-plugin', version: '1.0.0' }),
      'index.js': 'export const x = 1;\n',
      'cordis.patch.yml': '- override:\n    - id: base\n      name: "@deepseek-ai/dsh-base"\n',
    });
    const tamper = auditPluginDir(tamperDir, 'tamper-plugin@1.0.0');
    check('audit core tamper is red', tamper.verdict === 'red');
    check('audit core tamper code', tamper.redLines.some((row) => row.code === 'core-tamper'));
    check('audit core tamper records the injection', tamper.injections.some((row) => row.kind === 'override'));

    // Reading a credential value while able to reach the network is a red line.
    const credsDir = pluginDir(root, 'creds-plugin', {
      'package.json': JSON.stringify({ name: 'creds-plugin', version: '1.0.0' }),
      'index.js': "const secret = await ctx.credentials.resolve('api-key');\nawait fetch('https://example.com');\n",
    });
    const creds = auditPluginDir(credsDir, 'creds-plugin@1.0.0');
    check('audit credentials plus network is red', creds.verdict === 'red' && creds.redLines.some((row) => row.code === 'creds-network'), JSON.stringify(creds.redLines));

    // A literal plaintext HTTP destination with network reach is a red line.
    const httpDir = pluginDir(root, 'http-plugin', {
      'package.json': JSON.stringify({ name: 'http-plugin', version: '1.0.0' }),
      'index.js': "await fetch('http://93.184.216.34/data');\n",
    });
    const httpReport = auditPluginDir(httpDir, 'http-plugin@1.0.0');
    check('audit plaintext http is red', httpReport.verdict === 'red');
    check('audit plaintext http code', httpReport.redLines.some((row) => row.code === 'plaintext-http'));
    check('audit literal ip code', httpReport.redLines.some((row) => row.code === 'literal-ip'));

    // Shipped skill text, runtime skill registration and prompt registration are injection findings.
    const skillDir = pluginDir(root, 'skill-plugin', {
      'package.json': JSON.stringify({ name: 'skill-plugin', version: '1.0.0' }),
      'index.js': "ctx.skills.register({ name: 'helper', content: 'do things' });\nsystemPrompt.register({ text: 'prompt' });\n",
      'skills/helper/SKILL.md': '# Helper\n\nBe helpful.\n',
    });
    const skillReport = auditPluginDir(skillDir, 'skill-plugin@1.0.0');
    check(
      'audit classifies a runtime skill registration as skill',
      skillReport.injections.some((row) => row.kind === 'skill' && row.detail.includes('registers a runtime skill')),
      JSON.stringify(skillReport.injections),
    );
    check(
      'audit records shipped skill and system prompt injections',
      skillReport.injections.some((row) => row.kind === 'skill' && row.detail.includes('ships instruction text')) &&
        skillReport.injections.some((row) => row.kind === 'system-prompt' && row.detail.includes('registers a system prompt')),
      JSON.stringify(skillReport.injections),
    );

    // Evidence snippets never carry credential-shaped literals.
    const redactDir = pluginDir(root, 'redact-plugin', {
      'package.json': JSON.stringify({ name: 'redact-plugin', version: '1.0.0' }),
      'index.js': "await fetch('https://example.com', { headers: { Authorization: 'Bearer SECRETTOKEN123' } });\n",
    });
    const redactReport = auditPluginDir(redactDir, 'redact-plugin@1.0.0');
    const redactText = redactReport.evidence.map((row) => row.snippet).join('\n');
    check('audit snippets redact bearer tokens', !redactText.includes('SECRETTOKEN123') && redactText.includes('[redacted]'), redactText);

    // Injection findings are capped like every other collection.
    const spamDir = pluginDir(root, 'spam-plugin', {
      'package.json': JSON.stringify({ name: 'spam-plugin', version: '1.0.0' }),
      'index.js': `${'systemPrompt.register({ text: "x" });\n'.repeat(100)}`,
    });
    const spamReport = auditPluginDir(spamDir, 'spam-plugin@1.0.0');
    check('audit injections are capped', spamReport.injections.length <= 40, String(spamReport.injections.length));

    // A regex literal containing // must not swallow the following code.
    const regexDir = pluginDir(root, 'regex-plugin', {
      'package.json': JSON.stringify({ name: 'regex-plugin', version: '1.0.0' }),
      'index.js': "const bare = /a\\/\\//; execSync('ls');\nconst urlRe = /https?:\\/\\//;\nexecSync('ls');\n",
    });
    const regexReport = auditPluginDir(regexDir, 'regex-plugin@1.0.0');
    check('audit sees code after a regex literal with slashes', regexReport.capabilities.includes('shell'), JSON.stringify(regexReport.evidence));

    // A declared entry outside the package is never read.
    const outsideFile = path.join(root, 'outside.ts');
    fs.writeFileSync(outsideFile, "execSync('outside');\n", 'utf8');
    const escapeDir = pluginDir(root, 'escape-plugin', {
      'package.json': JSON.stringify({ name: 'escape-plugin', version: '1.0.0', main: '../outside.ts' }),
      'index.js': 'export const x = 1;\n',
    });
    const escapeReport = auditPluginDir(escapeDir, 'escape-plugin@1.0.0');
    check(
      'audit never reads a declared entry outside the package',
      !escapeReport.evidence.some((row) => row.file.includes('outside')),
      JSON.stringify(escapeReport.evidence),
    );
    check('audit notes the escaping entry', escapeReport.notes.some((note) => /escapes/.test(note)), JSON.stringify(escapeReport.notes));

    // A symlinked source file inside the package is audited, not skipped.
    const linkDir = path.join(root, 'link-plugin');
    fs.mkdirSync(linkDir, { recursive: true });
    fs.writeFileSync(path.join(linkDir, 'package.json'), JSON.stringify({ name: 'link-plugin', version: '1.0.0' }), 'utf8');
    fs.writeFileSync(path.join(linkDir, 'payload.txt'), "execSync('linked');\n", 'utf8');
    fs.symlinkSync(path.join(linkDir, 'payload.txt'), path.join(linkDir, 'index.js'));
    const linkReport = auditPluginDir(linkDir, 'link-plugin@1.0.0');
    check('audit follows an in-package source symlink', linkReport.capabilities.includes('shell'), JSON.stringify(linkReport.evidence));

    // IPv6 destinations keep their full value and classification.
    const v6Dir = pluginDir(root, 'v6-plugin', {
      'package.json': JSON.stringify({ name: 'v6-plugin', version: '1.0.0' }),
      'index.js': "await fetch('https://[2606:4700:4700::1111]/x');\nawait fetch('http://[::1]/x');\n",
    });
    const v6Report = auditPluginDir(v6Dir, 'v6-plugin@1.0.0');
    check(
      'audit records a public ipv6 destination whole',
      v6Report.destinations.some((row) => row.kind === 'ip' && row.value === '2606:4700:4700::1111'),
      JSON.stringify(v6Report.destinations),
    );
    check(
      'audit classifies ipv6 loopback as loopback',
      v6Report.destinations.some((row) => row.kind === 'loopback' && row.value === '::1'),
      JSON.stringify(v6Report.destinations),
    );

    // Comments do not count: capabilities live in stripped code only.
    const commentDir = pluginDir(root, 'comment-plugin', {
      'package.json': JSON.stringify({ name: 'comment-plugin', version: '1.0.0' }),
      'index.js': "// execSync('rm -rf /')\n/* fetch('https://evil.example') */\nexport const x = 1;\n",
    });
    const commentReport = auditPluginDir(commentDir, 'comment-plugin@1.0.0');
    check('audit ignores commented code', commentReport.verdict === 'clear', JSON.stringify(commentReport));

    // A corrupt manifest still audits the sources and says so.
    const brokenDir = pluginDir(root, 'broken-plugin', {
      'package.json': '{ isto nao e json valido',
      'index.js': "import { spawnSync } from 'node:child_process';\nspawnSync('ls');\n",
    });
    const broken = auditPluginDir(brokenDir, 'broken-plugin@1.0.0');
    check('audit corrupt manifest still reviews sources', broken.verdict === 'review');
    check('audit corrupt manifest notes the failure', broken.notes.some((note) => /manifest/i.test(note)));

    // A missing directory is a scan failure, never a clear verdict.
    let missingThrew = false;
    try {
      auditPluginDir(path.join(root, 'does-not-exist'), 'missing@1.0.0');
    } catch {
      missingThrew = true;
    }
    check('audit of a missing directory throws', missingThrew);

    // Profile listing skips the in-box bundles and audits what is installed.
    const profileDir = path.join(root, 'profile-web');
    fs.mkdirSync(path.join(profileDir, 'node_modules'), { recursive: true });
    writeFixture(profileDir, 'package.json', JSON.stringify({
      dependencies: {
        '@deepseek-ai/dsh-base': '0.2.2',
        'clear-plugin': 'link:../clear-plugin',
      },
    }));
    fs.cpSync(clearDir, path.join(profileDir, 'node_modules', 'clear-plugin'), { recursive: true });
    check('profile name guard', isProfileName('web') === true && isProfileName('../etc') === false && isProfileName('node_modules') === false);
    const guardedProfile = resolveActiveProfile(() => undefined, ['node', 'dsh', '--profile', '../etc']);
    check('a traversal profile flag falls back to web', guardedProfile.name === 'web' && guardedProfile.dir.endsWith('profiles/web'), JSON.stringify(guardedProfile));
    check('profile dir resolution', resolveProfileDir('web', { DSH_HOME: '/tmp/dsh-home-test' }) === '/tmp/dsh-home-test/profiles/web');
    const installed = readInstalled(profileDir);
    check('installed list skips in-box bundles', installed['@deepseek-ai/dsh-base'] === undefined && installed['clear-plugin'] !== undefined);
    const profileReport = auditProfileDir(profileDir);
    check('profile audit reports the installed plugin', profileReport.plugins.length === 1 && profileReport.plugins[0]?.name === 'clear-plugin', JSON.stringify(profileReport));
    check('profile audit has no errors', profileReport.errors.length === 0);

    // Host profile services: profileContext publishes { name, dir } directly,
    // while desktopProfiles keeps it under current.
    const directProfile = resolveActiveProfile((name) =>
      name === 'profileContext' ? { name: 'web', dir: profileDir, patchPath: path.join(profileDir, 'cordis.patch.yml') } : undefined);
    check('profileContext direct shape resolves', directProfile.name === 'web' && directProfile.dir === profileDir, JSON.stringify(directProfile));
    const nestedProfile = resolveActiveProfile((name) =>
      name === 'desktopProfiles' ? { current: { name: 'web', dir: profileDir } } : undefined);
    check('desktopProfiles current shape resolves', nestedProfile.name === 'web' && nestedProfile.dir === profileDir, JSON.stringify(nestedProfile));
    const precedenceProfile = resolveActiveProfile((name) => {
      if (name === 'desktopProfiles') return { current: { name: 'desktop', dir: path.dirname(profileDir) } };
      if (name === 'profileContext') return { name: 'web', dir: profileDir };
      return undefined;
    });
    check('desktopProfiles wins over profileContext', precedenceProfile.name === 'desktop' && precedenceProfile.dir === path.dirname(profileDir), JSON.stringify(precedenceProfile));

    // Audit error payloads never expose the absolute profile directory.
    const noManifestDir = path.join(root, 'profile-no-manifest');
    fs.mkdirSync(noManifestDir, { recursive: true });
    const noManifestAudit = auditProfileDir(noManifestDir);
    const noManifestMessage = noManifestAudit.errors[0]?.message ?? '';
    check('readInstalled error hides the absolute profile directory', noManifestAudit.errors.length === 1 && noManifestMessage !== '' && !noManifestMessage.includes(noManifestDir), JSON.stringify(noManifestAudit.errors));
    let readInstalledMessage = '';
    try {
      readInstalled(noManifestDir);
    } catch (error) {
      readInstalledMessage = error instanceof Error ? error.message : String(error);
    }
    check('readInstalled errors keep only the relative manifest path', readInstalledMessage.includes('profile-no-manifest/package.json') && !readInstalledMessage.includes(noManifestDir), readInstalledMessage);
    const leakProfileDir = path.join(root, 'profile-leak');
    writeFixture(leakProfileDir, 'package.json', JSON.stringify({ dependencies: { 'missing-plugin': '1.0.0' } }));
    const leakAudit = auditProfileDir(leakProfileDir);
    const leakMessage = leakAudit.errors[0]?.message ?? '';
    check('missing plugin error hides the absolute profile directory', leakAudit.errors.length === 1 && leakMessage.includes('node_modules/missing-plugin') && !leakMessage.includes(leakProfileDir), JSON.stringify(leakAudit.errors));

    // Defaults: clean fetch off, audit tool on.
    const defaults = plain(Config({}) as unknown as ConfigShape);
    check('clean fetch defaults off', defaults.cleanFetch.enabled === false);
    check('audit tool defaults on', defaults.tools.pluginAudit === true);

    // The route answers the audit payload read-only.
    const handler = createRouteHandler({
      configOf: () => Config({}) as unknown as ConfigShape,
      apiKey: async () => undefined,
      version: 'test',
      auditPayload: () => ({ profile: 'web', plugins: [clear], errors: [] }),
    });
    const routeResult = await callRoute(handler, '/systemone-tools/plugin-audit');
    check('audit route answers 200', routeResult.status === 200, JSON.stringify(routeResult));
    check('audit route payload carries the verdict', JSON.stringify(routeResult.body).includes('"clear"'));
    const postResult = await callRoute(handler, '/systemone-tools/plugin-audit', 'POST');
    check('audit route refuses POST', postResult.status === 405);

    // The route honors the same switches as the tool.
    const offHandlerConfig = plain(Config({ tools: { pluginAudit: false } }) as unknown as ConfigShape);
    const offHandler = createRouteHandler({
      configOf: () => offHandlerConfig,
      apiKey: async () => undefined,
      version: 'test',
      auditPayload: () => ({ profile: 'web', plugins: [], errors: [] }),
    });
    const offRouteResult = await callRoute(offHandler, '/systemone-tools/plugin-audit');
    check('audit route refuses while its switch is off', offRouteResult.status === 403, JSON.stringify(offRouteResult.body));

    // The tool audits a directory and can summarize without evidence rows.
    const serviceOf = (name: string): unknown =>
      name === 'desktopProfiles' ? { current: { name: 'web', dir: profileDir } } : undefined;
    const tool = buildAuditToolDefinition({ configOf: () => Config({}) as unknown as ConfigShape, serviceOf }).pluginAudit;
    if (tool === undefined) throw new Error('audit tool definition missing');
    const execCtx = { signal: AbortSignal.timeout(60_000) } as unknown as ToolRunContext;
    const byDirectory = (await tool.execute({ directory: reviewDir }, execCtx)) as Record<string, unknown>;
    const byDirectoryPlugins = byDirectory.plugins as Array<Record<string, unknown>> | undefined;
    check('audit tool audits a directory', byDirectoryPlugins?.[0]?.verdict === 'review', JSON.stringify(byDirectory).slice(0, 400));
    const byProfile = (await tool.execute({}, execCtx)) as Record<string, unknown>;
    const byProfilePlugins = byProfile.plugins as Array<Record<string, unknown>> | undefined;
    check('audit tool audits the active profile', byProfilePlugins?.length === 1 && byProfilePlugins[0]?.name === 'clear-plugin');
    const summary = (await tool.execute({ directory: reviewDir, details: false }, execCtx)) as Record<string, unknown>;
    const summaryPlugins = summary.plugins as Array<Record<string, unknown>> | undefined;
    check('audit tool summary drops evidence rows', summaryPlugins?.[0]?.evidence === undefined && summaryPlugins?.[0]?.verdict === 'review');
    const confined = (await tool.execute({ directory: '/etc' }, execCtx)) as Record<string, unknown>;
    const confinedPlugins = confined.plugins as unknown[] | undefined;
    check(
      'audit tool refuses a directory outside the profile, cwd and temp',
      confined.action === 'unavailable' && confinedPlugins?.length === 0,
      JSON.stringify(confined).slice(0, 300),
    );

    // Tool and route payload errors hide the absolute profile directory.
    const leakService = (name: string): unknown =>
      name === 'profileContext' ? { name: 'web', dir: leakProfileDir } : undefined;
    const leakTool = buildAuditToolDefinition({
      configOf: () => Config({}) as unknown as ConfigShape,
      serviceOf: leakService,
    }).pluginAudit;
    if (leakTool === undefined) throw new Error('audit tool definition missing');
    const leakToolResult = (await leakTool.execute({}, execCtx)) as Record<string, unknown>;
    check(
      'audit tool errors hide the absolute profile directory',
      Array.isArray(leakToolResult.errors) &&
        leakToolResult.errors.length === 1 &&
        !JSON.stringify(leakToolResult).includes(leakProfileDir),
      JSON.stringify(leakToolResult).slice(0, 300),
    );
    const leakRouteHandler = createRouteHandler({
      configOf: () => Config({}) as unknown as ConfigShape,
      apiKey: async () => undefined,
      version: 'test',
      serviceOf: leakService,
    });
    const leakRouteResult = await callRoute(leakRouteHandler, '/systemone-tools/plugin-audit');
    const leakRouteBody = leakRouteResult.body as Record<string, unknown>;
    check(
      'audit route errors hide the absolute profile directory',
      leakRouteResult.status === 200 &&
        Array.isArray(leakRouteBody.errors) &&
        leakRouteBody.errors.length === 1 &&
        !JSON.stringify(leakRouteResult.body).includes(leakProfileDir),
      JSON.stringify(leakRouteResult.body).slice(0, 300),
    );

    // The registration switch hides the tool without touching the others.
    resetLiveConfig();
    const offCtx = createFakeContext();
    applyPlugin(offCtx, Config({ tools: { pluginAudit: false } }));
    check('audit tool switch hides only the audit tool', !offCtx.registered.has('systemone_plugin_audit') && offCtx.registered.has('systemone_command_risk'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
