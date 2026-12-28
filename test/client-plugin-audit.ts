/**
 * Client plugin audit tab and panel checks.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { fieldKeys, findAll, settle, setup, walk, type TestNode } from './client-harness.ts';

/** Audit route payload with one red and one review plugin. */
function auditPayload(): Record<string, unknown> {
  return {
    profile: 'web',
    truncated: false,
    errors: [],
    plugins: [
      {
        name: 'alpha-plugin',
        version: '1.0.0',
        spec: 'alpha-plugin@1.0.0',
        verdict: 'red',
        redLines: [{ code: 'install-script', message: 'declares install-time scripts: postinstall' }],
        capabilities: ['shell', 'network'],
        injections: [],
        scripts: { install: ['postinstall'], prepare: [] },
        provenance: { repository: 'https://example.test/alpha', spec: 'alpha-plugin@1.0.0', pinned: true },
        evidence: [{ capability: 'shell', file: 'index.js', line: 3, snippet: "execSync('ls')", rule: 'shell-child-process' }],
        notes: [],
      },
      {
        name: 'beta-plugin',
        version: '0.2.0',
        spec: 'beta-plugin@^0.2.0',
        verdict: 'review',
        redLines: [],
        capabilities: ['network'],
        injections: [{ kind: 'skill', detail: 'ships instruction text skills/x/SKILL.md', path: 'skills/x/SKILL.md' }],
        scripts: { install: [], prepare: [] },
        provenance: { repository: null, spec: 'beta-plugin@^0.2.0', pinned: false },
        evidence: [{ capability: 'network', file: 'index.js', line: 1, snippet: "fetch('https://example.test')", rule: 'network-fetch-call' }],
        notes: [],
      },
    ],
  };
}

/** Fetch stub answering the models route and the audit route by URL. */
async function routedFetch(input: unknown): Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }> {
  if (String(input).includes('/systemone-tools/plugin-audit')) {
    return { ok: true, status: 200, json: async () => auditPayload() };
  }
  return { ok: true, status: 200, json: async () => ({ models: ['typesafe/jev'] }) };
}

/** Read the joined text of every descendant of one node. */
function textOf(root: unknown): string {
  const parts: string[] = [];
  walk(root, (node) => {
    if (typeof node.props?.children === 'string') parts.push(node.props.children);
  });
  return parts.join('\n');
}

/**
 * Render the audit panel component directly, as the activity tests do.
 *
 * @param client - test setup wired to the route stub.
 * @returns the panel component.
 */
function panelComponent(client: ReturnType<typeof setup>): (props: { t: typeof client.t }) => unknown {
  const helpers = client.module.helpers as unknown as Record<string, unknown>;
  return helpers.PluginAudit as (props: { t: typeof client.t }) => unknown;
}

/** Render the audit panel twice so its fetch effect settles into state. */
async function renderPanel(client: ReturnType<typeof setup>): Promise<TestNode> {
  const component = panelComponent(client);
  let tree = client.harness.render(component, { t: client.t });
  await settle();
  tree = client.harness.render(component, { t: client.t });
  await settle();
  return client.harness.render(component, { t: client.t });
}

test('the Plugins tab holds the audit switch and mounts the audit panel', async (t) => {
  const client = setup({ fetchImpl: routedFetch });
  t.after(() => client.restore());

  let tree = client.render();
  await settle();
  tree = client.render();
  const tabs = findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0];
  assert.ok(tabs);
  (tabs.props.onChange as (value: string) => void)('plugins');
  tree = client.render();

  assert.ok(fieldKeys(tree).includes('toolPluginAudit'), 'the audit tool switch lives in the Plugins tab');
  const panel = findAll(tree, (node) => node.props?.role === 'tabpanel')[0];
  assert.ok(panel);
  assert.equal(panel.props.id, 'systemone-panel-plugins');
  assert.equal(panel.props['aria-labelledby'], 'systemone-tab-plugins');
  const panelFn = (client.module.helpers as unknown as Record<string, unknown>).PluginAudit;
  assert.equal(findAll(tree, (node) => node.type === panelFn).length, 1, 'the tab mounts the audit panel component');
  assert.equal(
    findAll(tree, (node) => typeof node.type === 'string' && ['select', 'button', 'input'].includes(node.type)).length,
    0,
    'the tab renders no raw form elements',
  );
});

test('the panel lists plugins with verdicts and expandable evidence', async (t) => {
  const client = setup({ fetchImpl: routedFetch });
  t.after(() => client.restore());

  const component = panelComponent(client);
  let tree = await renderPanel(client);

  assert.deepEqual(
    findAll(tree, (node) => typeof node.props?.['data-audit-plugin'] === 'string').map((node) => node.props['data-audit-plugin']),
    ['alpha-plugin', 'beta-plugin'],
  );
  assert.deepEqual(
    findAll(tree, (node) => typeof node.props?.['data-audit-plugin'] === 'string').map((node) => node.props['data-audit-verdict']),
    ['red', 'review'],
  );
  const redMetric = findAll(tree, (node) => node.props?.['data-metric'] === 'red')[0];
  assert.ok(redMetric);
  assert.match(textOf(redMetric), /1/);

  const refresh = findAll(tree, (node) => node.type === client.natives.Button && node.props['aria-label'] === 'Refresh plugin audit')[0];
  assert.ok(refresh, 'refresh is an icon-only native Button with an accessible name');
  assert.equal(typeof refresh.props.onClick, 'function');

  const details = findAll(tree, (node) => node.type === client.natives.Button && node.props['aria-label'] === 'Details')[0];
  assert.ok(details);
  (details.props.onClick as () => void)();
  tree = client.harness.render(component, { t: client.t });
  const detail = findAll(tree, (node) => node.props?.['data-audit-detail'] === 'alpha-plugin')[0];
  assert.ok(detail, 'expanding a card shows its detail');
  const detailText = textOf(detail);
  assert.match(detailText, /install-script/);
  assert.match(detailText, /index\.js:3/);
  assert.match(detailText, /execSync/);

  assert.equal(
    findAll(tree, (node) => typeof node.type === 'string' && ['select', 'button', 'input'].includes(node.type)).length,
    0,
    'the panel renders no raw form elements',
  );
});

test('the panel shows an error when the audit route fails', async (t) => {
  const client = setup({
    fetchImpl: async (input: unknown) =>
      String(input).includes('/systemone-tools/plugin-audit')
        ? { ok: false, status: 500, json: async () => ({}) }
        : { ok: true, status: 200, json: async () => ({ models: [] }) },
  });
  t.after(() => client.restore());

  const tree = await renderPanel(client);
  const alert = findAll(tree, (node) => node.props?.role === 'alert')[0];
  assert.ok(alert, 'a failed audit load is announced');
  assert.match(textOf(alert), /Could not load the plugin audit/);
});

test('the panel shows loading and empty states', async (t) => {
  const client = setup({
    fetchImpl: async (input: unknown) =>
      String(input).includes('/systemone-tools/plugin-audit')
        ? { ok: true, status: 200, json: async () => ({ profile: 'web', plugins: [], errors: [], truncated: false }) }
        : { ok: true, status: 200, json: async () => ({ models: [] }) },
  });
  t.after(() => client.restore());
  const component = panelComponent(client);

  const loadingTree = client.harness.render(component, { t: client.t });
  assert.match(textOf(loadingTree), /Loading plugin audit/);
  await settle();
  let tree = client.harness.render(component, { t: client.t });
  await settle();
  tree = client.harness.render(component, { t: client.t });
  assert.match(textOf(tree), /No installed plugins were reported by this profile/);
});

test('the audit helpers are exported and validate payloads', async (t) => {
  const client = setup({ fetchImpl: routedFetch });
  t.after(() => client.restore());
  const helpers = client.module.helpers as unknown as Record<string, unknown>;
  assert.ok(helpers.PluginAudit);
  const parse = helpers.parsePluginAuditPayload as (raw: unknown) => Record<string, unknown> | undefined;
  const parsed = parse(auditPayload());
  assert.ok(parsed);
  assert.equal((parsed.plugins as Array<Record<string, unknown>>).length, 2);
  assert.equal(parse('nope'), undefined);
  const filtered = parse({ plugins: [{ name: 3 }] });
  assert.ok(filtered);
  assert.equal((filtered.plugins as unknown[]).length, 0);
});
