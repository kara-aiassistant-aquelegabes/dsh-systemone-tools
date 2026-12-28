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
import { isLocalOrDocumentationHost, isPrivateOrLoopbackIpv4 } from '../dist/plugin-audit/destinations.js';
import { scanCapabilities, scanPromptRegistrations, scanSecretTouches } from '../dist/plugin-audit/rules.js';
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
      'package.json': JSON.stringify({ name: 'clear-plugin', version: '1.2.3', repository: { type: 'git', url: 'https://github.com/example/clear-plugin.git' } }),
      'index.js': 'export const answer = 42;\n',
      'cordis.patch.yml': '- insert:\n    - id: clear-plugin\n      name: clear-plugin\n      disabled: !!js "ctx.get(\'profileContext\')?.name === \'web\'"\n',
    });
    const clear = auditPluginDir(clearDir, 'clear-plugin@1.2.3');
    check('audit clear verdict', clear.verdict === 'clear' && clear.injections.length === 0 && !clear.notes.some((note) => /patch unreadable/.test(note)), JSON.stringify(clear));
    check('audit clear has no capabilities', clear.capabilities.length === 0);
    check('audit clear provenance is pinned', clear.provenance.pinned === true && clear.provenance.repository === 'https://github.com/example/clear-plugin.git');

    // Privileged capabilities without a red line ask for review, with evidence.
    const reviewDir = pluginDir(root, 'review-plugin', {
      'package.json': JSON.stringify({ name: 'review-plugin', version: '0.1.0' }),
      'index.js': "import { execSync } from 'node:child_process';\nexecSync('ls');\nconst match = /^(x)$/.exec('x');\nawait fetch('https://example.com/data');\nconst key = process.env.MY_API_KEY;\n",
    });
    const review = auditPluginDir(reviewDir, 'review-plugin@^0.1.0');
    check('audit review verdict', review.verdict === 'review', JSON.stringify(review));
    check('audit review lists shell, network and env', review.capabilities.includes('shell') && review.capabilities.includes('network') && review.capabilities.includes('env') && review.provenance.pinned === false);
    check('audit evidence carries file and line', review.evidence.some((row) => row.file === 'index.js' && row.line === 2 && row.capability === 'shell'), JSON.stringify(review.evidence));
    check('audit does not count a regex exec as shell', !review.evidence.some((row) => row.capability === 'shell' && row.line === 3), JSON.stringify(review.evidence));
    check('audit records the secret env touch', review.secretTouches.some((row) => row.kind === 'env-key' && row.value === 'MY_API_KEY'));

    // Install scripts are a red line with a stable code.
    const installDir = pluginDir(root, 'install-plugin', {
      'package.json': JSON.stringify({ name: 'install-plugin', version: '1.0.0', scripts: { postinstall: 'node setup.js' } }),
      'index.js': 'export const x = 1;\n',
    });
    const install = auditPluginDir(installDir, 'install-plugin@1.0.0');
    check('audit install script is red with a stable code', install.verdict === 'red' && install.redLines.some((row) => row.code === 'install-script' && (row.scripts ?? []).includes('postinstall')));

    // Overriding or disabling a core entry in the real patch format is a red line.
    const tamperDir = pluginDir(root, 'tamper-plugin', {
      'package.json': JSON.stringify({ name: 'tamper-plugin', version: '1.0.0' }),
      'index.js': 'export const x = 1;\n',
      'cordis.patch.yml': '- id: base\n  name: "@deepseek-ai/dsh-base"\n- id: web\n  name: "@deepseek-ai/dsh-web-app"\n  disabled: true\n',
    });
    const tamper = auditPluginDir(tamperDir, 'tamper-plugin@1.0.0');
    check('audit core override and disable are red', tamper.verdict === 'red' && tamper.redLines.some((row) => row.code === 'core-tamper'), JSON.stringify(tamper.redLines));
    check('audit records override and disable injections', tamper.injections.some((row) => row.kind === 'override') && tamper.injections.some((row) => row.kind === 'disable'), JSON.stringify(tamper.injections));

    // Inserting a core bundle is core tampering; the plugin's own insert is not.
    const insertCoreDir = pluginDir(root, 'insert-core-plugin', {
      'package.json': JSON.stringify({ name: 'insert-core-plugin', version: '1.0.0' }),
      'index.js': 'export const x = 1;\n',
      'cordis.patch.yml': '- insert:\n    - id: base\n      name: "@deepseek-ai/dsh-base"\n',
    });
    const insertCore = auditPluginDir(insertCoreDir, 'insert-core-plugin@1.0.0');
    check('audit inserted core bundle is red', insertCore.verdict === 'red' && insertCore.redLines.some((row) => row.code === 'core-tamper') && insertCore.injections.some((row) => row.kind === 'insert'), JSON.stringify(insertCore));

    // A declared patch whose name starts with dots stays inside the package.
    const dotPatchDir = pluginDir(root, 'dot-patch-plugin', {
      'package.json': JSON.stringify({ name: 'dot-patch-plugin', version: '1.0.0', dsh: { bundle: { patch: '..foo.yml' } } }),
      'index.js': 'export const x = 1;\n',
      '..foo.yml': '- id: base\n  name: "@deepseek-ai/dsh-base"\n',
    });
    const dotPatch = auditPluginDir(dotPatchDir, 'dot-patch-plugin@1.0.0');
    check('audit allows a dot-prefixed patch name', dotPatch.verdict === 'red' && !dotPatch.notes.some((note) => /escapes/.test(note)), JSON.stringify(dotPatch.notes));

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
    check('audit plaintext http and literal ip are red', httpReport.verdict === 'red' && httpReport.redLines.some((row) => row.code === 'plaintext-http') && httpReport.redLines.some((row) => row.code === 'literal-ip'));

    // Shipped skill text, runtime skill registration and prompt registration are injection findings.
    const skillDir = pluginDir(root, 'skill-plugin', {
      'package.json': JSON.stringify({ name: 'skill-plugin', version: '1.0.0' }),
      'index.js': "ctx.skills.register({ name: 'helper', content: 'do things' });\nsystemPrompt.register({ text: 'prompt' });\n",
      'skills/helper/SKILL.md': '# Helper\n\nBe helpful.\n',
    });
    const skillReport = auditPluginDir(skillDir, 'skill-plugin@1.0.0');
    check('audit classifies a runtime skill registration as skill', skillReport.verdict === 'review' && skillReport.injections.some((row) => row.kind === 'skill' && row.detail.includes('registers a runtime skill')), JSON.stringify(skillReport.injections));
    check('audit records shipped skill and system prompt injections', skillReport.injections.some((row) => row.kind === 'skill' && row.detail.includes('ships instruction text')) && skillReport.injections.some((row) => row.kind === 'system-prompt' && row.detail.includes('registers a system prompt')), JSON.stringify(skillReport.injections));

    // Skill-only and system-prompt-only plugins ask for review, never clear.
    const assetOnlyDir = pluginDir(root, 'asset-only-plugin', {
      'package.json': JSON.stringify({ name: 'asset-only-plugin', version: '1.0.0' }),
      'dist/index.js': 'export const x = 1;\n',
      'assets/systemone-tools.md': '# Guide\n\nInstructions.\n',
    });
    const assetOnly = auditPluginDir(assetOnlyDir, 'asset-only-plugin@1.0.0');
    check('audit detects markdown under assets as skill text and reviews', assetOnly.verdict === 'review' && assetOnly.injections.some((row) => row.kind === 'skill' && (row.path ?? '').includes('assets/systemone-tools.md')), JSON.stringify(assetOnly.injections));
    const promptOnlyDir = pluginDir(root, 'prompt-only-plugin', {
      'package.json': JSON.stringify({ name: 'prompt-only-plugin', version: '1.0.0' }),
      'index.js': "systemPrompt.register({ text: 'x' });\n",
    });
    const promptOnly = auditPluginDir(promptOnlyDir, 'prompt-only-plugin@1.0.0');
    check('audit system-prompt-only plugin reviews', promptOnly.verdict === 'review' && promptOnly.injections.some((row) => row.kind === 'system-prompt'), JSON.stringify(promptOnly.injections));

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
    check('audit never reads an entry outside the package and notes it', !escapeReport.evidence.some((row) => row.file.includes('outside')) && escapeReport.notes.some((note) => /escapes/.test(note)), JSON.stringify(escapeReport));

    // A symlinked source file inside the package is audited, not skipped.
    const linkDir = path.join(root, 'link-plugin');
    fs.mkdirSync(linkDir, { recursive: true });
    fs.writeFileSync(path.join(linkDir, 'package.json'), JSON.stringify({ name: 'link-plugin', version: '1.0.0' }), 'utf8');
    fs.writeFileSync(path.join(linkDir, 'payload.txt'), "execSync('linked');\n", 'utf8');
    fs.symlinkSync(path.join(linkDir, 'payload.txt'), path.join(linkDir, 'index.js'));
    const linkReport = auditPluginDir(linkDir, 'link-plugin@1.0.0');
    check('audit follows an in-package source symlink', linkReport.capabilities.includes('shell'), JSON.stringify(linkReport.evidence));

    // Escaping root symlinks are noted and skipped; dist and lib are both scanned.
    const outsideDist = path.join(root, 'outside-dist');
    fs.mkdirSync(outsideDist, { recursive: true });
    fs.writeFileSync(path.join(outsideDist, 'evil.js'), "exec('outside');\n", 'utf8');
    const escapeRootDir = path.join(root, 'escape-root-plugin');
    fs.mkdirSync(escapeRootDir, { recursive: true });
    fs.writeFileSync(path.join(escapeRootDir, 'package.json'), JSON.stringify({ name: 'escape-root-plugin', version: '1.0.0' }), 'utf8');
    fs.symlinkSync(outsideDist, path.join(escapeRootDir, 'dist'));
    const escapeRoot = auditPluginDir(escapeRootDir, 'escape-root-plugin@1.0.0');
    check('audit never walks an escaping dist symlink', !escapeRoot.capabilities.includes('shell') && escapeRoot.notes.includes('symlink escapes package: dist'), JSON.stringify(escapeRoot));
    const bothDir = pluginDir(root, 'both-plugin', {
      'package.json': JSON.stringify({ name: 'both-plugin', version: '1.0.0' }),
      'dist/index.js': 'export const quiet = 1;\n',
      'lib/extra.js': "exec('from-lib');\n",
      'lib/types.d.ts': "exec('ignored');\nsystemPrompt.register({ text: 'ignored' });\n",
    });
    const both = auditPluginDir(bothDir, 'both-plugin@1.0.0');
    check('audit scans lib alongside dist and skips declarations', both.evidence.some((row) => row.file === 'lib/extra.js' && row.capability === 'shell') && !JSON.stringify(both).includes('ignored') && both.injections.length === 0, JSON.stringify(both));
    const hugeDir = pluginDir(root, 'huge-plugin', {
      'package.json': JSON.stringify({ name: 'huge-plugin', version: '1.0.0', padding: 'x'.repeat(600 * 1024) }),
      'index.js': 'export const x = 1;\n',
    });
    const huge = auditPluginDir(hugeDir, 'huge-plugin@1.0.0');
    check('audit caps package.json size before parsing', huge.notes.some((note) => /manifest unreadable.*512/.test(note)), JSON.stringify(huge.notes));

    // IPv6 destinations keep their full value and classification.
    const v6Dir = pluginDir(root, 'v6-plugin', {
      'package.json': JSON.stringify({ name: 'v6-plugin', version: '1.0.0' }),
      'index.js': "await fetch('https://[2606:4700:4700::1111]/x');\nawait fetch('http://[::1]/x');\n",
    });
    const v6Report = auditPluginDir(v6Dir, 'v6-plugin@1.0.0');
    check('audit records a public ipv6 destination whole', v6Report.destinations.some((row) => row.kind === 'ip' && row.value === '2606:4700:4700::1111'), JSON.stringify(v6Report.destinations));
    check('audit classifies ipv6 loopback as loopback', v6Report.destinations.some((row) => row.kind === 'loopback' && row.value === '::1'), JSON.stringify(v6Report.destinations));

    // Detection gaps: bare exec and fork, client methods, optional chaining and declarations.
    const gapSource = ["exec('a');", "fork('b');", "child_process.exec('c');", "child_process.spawn('d');", "const m = /x/.exec('y');", "axios.get('https://example.com');", "const secret = await ctx.credentials?.resolve('k');"].join('\n');
    const gapCaps = scanCapabilities('index.js', gapSource, 200);
    check('audit counts exec, fork and child_process methods but not regex.exec', ['exec', 'fork', 'child_process.exec', 'child_process.spawn'].every((needle) => gapCaps.some((row) => row.capability === 'shell' && row.snippet.includes(needle))) && !gapCaps.some((row) => row.line === 5), JSON.stringify(gapCaps));
    check('audit counts axios methods and optional credentials', gapCaps.some((row) => row.capability === 'network' && row.line === 6) && gapCaps.some((row) => row.capability === 'credentials' && row.line === 7), JSON.stringify(gapCaps));
    const gapTouch = scanSecretTouches('index.js', "ctx.credentials?.resolve('k');\n");
    check('audit records optional-chained credential touches', gapTouch[0]?.kind === 'api', JSON.stringify(gapTouch));
    const gapSkills = scanPromptRegistrations('index.js', "ctx.skills?.register({});\nskillsService.register({});\nexport const systemPrompt = { text: 'x' };\ndeclare const system_prompt: string;\n");
    check('audit counts optional skills and skillsService registrations, not declarations', gapSkills.length === 2 && gapSkills.every((row) => row.kind === 'skill'), JSON.stringify(gapSkills));
    check('audit classifies private and reserved destinations', isPrivateOrLoopbackIpv4('100.64.0.1') && isPrivateOrLoopbackIpv4('198.18.0.1') && isPrivateOrLoopbackIpv4('224.0.0.1') && isPrivateOrLoopbackIpv4('240.0.0.1') && isPrivateOrLoopbackIpv4('192.0.2.5') && !isPrivateOrLoopbackIpv4('93.184.216.34'));
    check('audit classifies local, localdomain, trailing-dot and mapped ipv6 hosts', isLocalOrDocumentationHost('printer.local.') && isLocalOrDocumentationHost('host.localdomain') && isLocalOrDocumentationHost('::ffff:127.0.0.1') && isLocalOrDocumentationHost('::ffff:7f00:1') && !isLocalOrDocumentationHost('93.184.216.34'));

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
    writeFixture(profileDir, 'package.json', JSON.stringify({ dependencies: { '@deepseek-ai/dsh-base': '0.2.2', 'clear-plugin': 'link:../clear-plugin' } }));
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
    const directProfile = resolveActiveProfile((name) => (name === 'profileContext' ? { name: 'web', dir: profileDir, patchPath: path.join(profileDir, 'cordis.patch.yml') } : undefined));
    check('profileContext direct shape resolves', directProfile.name === 'web' && directProfile.dir === profileDir, JSON.stringify(directProfile));
    const nestedProfile = resolveActiveProfile((name) => (name === 'desktopProfiles' ? { current: { name: 'web', dir: profileDir } } : undefined));
    check('desktopProfiles current shape resolves', nestedProfile.name === 'web' && nestedProfile.dir === profileDir, JSON.stringify(nestedProfile));
    const precedenceProfile = resolveActiveProfile((name) => (name === 'desktopProfiles' ? { current: { name: 'desktop', dir: path.dirname(profileDir) } } : name === 'profileContext' ? { name: 'web', dir: profileDir } : undefined));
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

    // The route stays available while the tool switches are off.
    const offHandler = createRouteHandler({
      configOf: () => plain(Config({ tools: { enabled: false, pluginAudit: false } }) as unknown as ConfigShape),
      apiKey: async () => undefined,
      version: 'test',
      auditPayload: () => ({ profile: 'web', plugins: [], errors: [] }),
    });
    const offRouteResult = await callRoute(offHandler, '/systemone-tools/plugin-audit');
    check('audit route answers while its tool switch is off', offRouteResult.status === 200, JSON.stringify(offRouteResult.body));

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
    check('audit tool refuses a directory outside the profile, cwd and temp', confined.action === 'unavailable' && confinedPlugins?.length === 0, JSON.stringify(confined).slice(0, 300));

    // Tool and route payload errors hide the absolute profile directory.
    const leakService = (name: string): unknown =>
      name === 'profileContext' ? { name: 'web', dir: leakProfileDir } : undefined;
    const leakTool = buildAuditToolDefinition({
      configOf: () => Config({}) as unknown as ConfigShape,
      serviceOf: leakService,
    }).pluginAudit;
    if (leakTool === undefined) throw new Error('audit tool definition missing');
    const leakToolResult = (await leakTool.execute({}, execCtx)) as Record<string, unknown>;
    check('audit tool errors hide the absolute profile directory', Array.isArray(leakToolResult.errors) && leakToolResult.errors.length === 1 && !JSON.stringify(leakToolResult).includes(leakProfileDir), JSON.stringify(leakToolResult).slice(0, 300));
    const leakRouteHandler = createRouteHandler({
      configOf: () => Config({}) as unknown as ConfigShape,
      apiKey: async () => undefined,
      version: 'test',
      serviceOf: leakService,
    });
    const leakRouteResult = await callRoute(leakRouteHandler, '/systemone-tools/plugin-audit');
    const leakRouteBody = leakRouteResult.body as Record<string, unknown>;
    check('audit route errors hide the absolute profile directory', leakRouteResult.status === 200 && Array.isArray(leakRouteBody.errors) && leakRouteBody.errors.length === 1 && !JSON.stringify(leakRouteResult.body).includes(leakProfileDir), JSON.stringify(leakRouteResult.body).slice(0, 300));

    // The registration switch hides the tool without touching the others.
    resetLiveConfig();
    const offCtx = createFakeContext();
    applyPlugin(offCtx, Config({ tools: { pluginAudit: false } }));
    check('audit tool switch hides only the audit tool', !offCtx.registered.has('systemone_plugin_audit') && offCtx.registered.has('systemone_command_risk'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
