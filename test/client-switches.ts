/**
 * Client switch, master dependency, save and restore behaviour checks.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { baseState, findAll, settle, setup } from './client-harness.ts';

test('the Tools tab has a master switch and seven native tool switches', async (t) => {
  const calls: Array<{ ops: unknown[]; revision: number | undefined }> = [];
  /** Record one form mutation for later assertions. */
  const mutate = (ops: unknown[], revision: number | undefined): Promise<boolean> => {
    calls.push({ ops, revision });
    return Promise.resolve(true);
  };
  const client = setup({
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ models: ['typesafe/jev'] }) }),
    mutate,
  });
  t.after(() => client.restore());

  let tree = client.render({ mutate });
  await settle();
  tree = client.render({ mutate });

  const switches = findAll(tree, (node) => node.type === client.natives.Switch);
  assert.equal(switches.length, 8);
  const labels = switches.map((node) => node.props.label);
  assert.deepEqual(labels, [
    'Enable all tools',
    'Command risk',
    'Conclusion check',
    'Injection scan',
    'Free consultation',
    'Tool fit',
    'Skill fit',
    'Web search configuration',
  ]);
  for (const toggle of switches) {
    assert.equal(toggle.props.checked, true);
    assert.equal(toggle.props.disabled, false);
  }

  /** Find one switch by its accessible label. */
  const byLabel = (label: string) => switches.find((node) => node.props.label === label);
  for (const label of ['Command risk', 'Skill fit']) {
    const toggle = byLabel(label);
    assert.ok(toggle, label);
    (toggle.props.onChange as (next: boolean) => void)(false);
  }
  tree = client.render({ mutate });
  const save = findAll(tree, (node) => node.type === client.natives.Button).find(
    (button) => button.props.children === 'Save',
  );
  assert.ok(save);
  assert.equal(save.props.disabled, false);
  (save.props.onClick as () => void)();
  await settle();
  assert.equal(calls.length, 1);
  assert.ok(calls[0]);
  assert.equal(calls[0].revision, 1);
  assert.deepEqual(calls[0].ops, [
    { op: 'set', path: ['tools', 'commandRisk'], value: false },
    { op: 'set', path: ['tools', 'skillFit'], value: false },
  ]);

  // Turning the master off disables every per-tool switch without changing it.
  const master = byLabel('Enable all tools');
  assert.ok(master);
  (master.props.onChange as (next: boolean) => void)(false);
  tree = client.render({ mutate });
  const afterMasterOff = findAll(tree, (node) => node.type === client.natives.Switch);
  const masterAfter = afterMasterOff.find((node) => node.props.label === 'Enable all tools');
  assert.ok(masterAfter);
  assert.equal(masterAfter.props.disabled, false);
  for (const node of afterMasterOff) {
    if (node.props.label === 'Enable all tools') continue;
    assert.equal(node.props.disabled, true, `${String(node.props.label)} must be disabled when the master is off`);
  }
});

test('the Gates tab holds the two master switches and the gate and subagent switches', async (t) => {
  const client = setup({
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ models: ['typesafe/jev'] }) }),
  });
  t.after(() => client.restore());

  let tree = client.render();
  await settle();
  tree = client.render();
  const tabs = findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0];
  assert.ok(tabs);
  (tabs.props.onChange as (value: string) => void)('gates');
  tree = client.render();

  const switches = findAll(tree, (node) => node.type === client.natives.Switch);
  assert.equal(switches.length, 15);
  assert.deepEqual(
    switches.map((node) => node.props.label),
    [
      'Enable all gates',
      'Enable the conclusion checker',
      'Enable the shell risk gate',
      'Enable the injection filter',
      'Enable the tool fit gate',
      'Enable the skill fit gate',
      'Run all gates in subagents',
      'Run the conclusion checker in subagents',
      'Run the shell risk gate in subagents',
      'Run the injection filter in subagents',
      'Run the tool fit gate in subagents',
      'Run the skill fit gate in subagents',
      'Clean HTTP fetch provider',
      'Tavily web search provider',
      'Exa web search provider',
    ],
  );
  for (const toggle of switches) {
    if (
      toggle.props.label === 'Clean HTTP fetch provider' ||
      toggle.props.label === 'Tavily web search provider' ||
      toggle.props.label === 'Exa web search provider'
    ) {
      assert.equal(toggle.props.checked, false, `${String(toggle.props.label)} defaults off`);
      assert.equal(toggle.props.disabled, false);
      continue;
    }
    assert.equal(toggle.props.checked, true);
    assert.equal(toggle.props.disabled, false);
  }

  const master = switches.find((node) => node.props.label === 'Enable all gates');
  assert.ok(master);
  (master.props.onChange as (next: boolean) => void)(false);
  tree = client.render();
  const afterOff = findAll(tree, (node) => node.type === client.natives.Switch);
  for (const node of afterOff) {
    if (node.props.label === 'Enable all gates') continue;
    if (
      node.props.label === 'Clean HTTP fetch provider' ||
      node.props.label === 'Tavily web search provider' ||
      node.props.label === 'Exa web search provider'
    ) {
      assert.equal(node.props.disabled, false, `${String(node.props.label)} stays independent of the gates master`);
      continue;
    }
    assert.equal(node.props.disabled, true, `${String(node.props.label)} disabled when all gates are off`);
  }
  const masterAfter = afterOff.find((node) => node.props.label === 'Enable all gates');
  assert.ok(masterAfter);
  (masterAfter.props.onChange as (next: boolean) => void)(true);
  tree = client.render();
  const masterBack = findAll(tree, (node) => node.type === client.natives.Switch);
  const subMaster = masterBack.find((node) => node.props.label === 'Run all gates in subagents');
  assert.ok(subMaster);
  (subMaster.props.onChange as (next: boolean) => void)(false);
  tree = client.render();
  const afterSubOff = findAll(tree, (node) => node.type === client.natives.Switch);
  for (const node of afterSubOff) {
    if (node.props.label === 'Enable all gates' || node.props.label === 'Run all gates in subagents') continue;
    if (String(node.props.label).includes('subagents')) {
      assert.equal(node.props.disabled, true, `${String(node.props.label)} disabled when subagent master is off`);
    }
  }
  for (const label of ['Enable the conclusion checker', 'Enable the shell risk gate']) {
    const node = afterSubOff.find((item) => item.props.label === label);
    assert.ok(node, label);
    assert.equal(node.props.disabled, false, `${label} stays independent of the subagent master`);
  }
});

test('boolean switches default to true when the snapshot omits them and restore unsets every field', async (t) => {
  const calls: Array<{ ops: unknown[]; revision: number | undefined }> = [];
  /** Record one form mutation for later assertions. */
  const mutate = (ops: unknown[], revision: number | undefined): Promise<boolean> => {
    calls.push({ ops, revision });
    return Promise.resolve(true);
  };
  const client = setup({
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ models: ['typesafe/jev'] }) }),
  });
  t.after(() => client.restore());

  const state = {
    model: 'typesafe/jev',
    conclusion: { blockBelow: 0.5 },
    bashRisk: { blockAtRisk: 2, scopeBelow: 0.75 },
    injection: { blockAbove: 0.6, noteAbove: 0.4 },
    toolFit: { fitAbove: 0.65, maxTools: 3 },
    skillFit: { fitAbove: 0.65, maxSkills: 3 },
    askBelow: 0.65,
    free: { model: '', confirmBelow: 0.65, maxOptions: 6, maxPerMinute: 20, maxStateChars: 8000 },
  };
  let tree = client.render({ state, mutate });
  await settle();
  tree = client.render({ state, mutate });
  const toolSwitches = findAll(tree, (node) => node.type === client.natives.Switch);
  assert.equal(toolSwitches.length, 8);
  for (const toggle of toolSwitches) assert.equal(toggle.props.checked, true);

  const tab = findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0];
  assert.ok(tab);
  (tab.props.onChange as (value: string) => void)('gates');
  tree = client.render({ state, mutate });
  const gateSwitches = findAll(tree, (node) => node.type === client.natives.Switch);
  assert.equal(gateSwitches.length, 15);
  for (const toggle of gateSwitches) {
    if (
      toggle.props.label === 'Clean HTTP fetch provider' ||
      toggle.props.label === 'Tavily web search provider' ||
      toggle.props.label === 'Exa web search provider'
    ) {
      assert.equal(toggle.props.checked, false, `${String(toggle.props.label)} defaults off when the snapshot omits it`);
      continue;
    }
    assert.equal(toggle.props.checked, true);
  }

  const save = findAll(tree, (node) => node.type === client.natives.Button).find(
    (button) => button.props.children === 'Save',
  );
  assert.ok(save);
  assert.equal(save.props.disabled, true, 'defaults do not produce pending changes');

  const reset = findAll(tree, (node) => node.type === client.natives.Button).find(
    (button) => button.props.children === 'Restore defaults',
  );
  assert.ok(reset);
  (reset.props.onClick as () => void)();
  await settle();
  assert.equal(calls.length, 1);
  const firstCall = calls[0];
  assert.ok(firstCall);
  const ops = firstCall.ops as Array<{ op: string; path: string[] }>;
  const paths = ops.map((op) => op.path.join('.'));
  for (const path of [
    'gates.enabled',
    'gates.runInSubagents',
    'conclusion.enabled',
    'conclusion.runInSubagents',
    'bashRisk.enabled',
    'bashRisk.runInSubagents',
    'injection.enabled',
    'injection.runInSubagents',
    'toolFit.enabled',
    'toolFit.runInSubagents',
    'skillFit.enabled',
    'skillFit.runInSubagents',
    'tools.enabled',
    'tools.commandRisk',
    'tools.conclusionCheck',
    'tools.injectionScan',
    'tools.decide',
    'tools.toolFit',
    'tools.skillFit',
    'tools.pluginAudit',
    'tools.webSearchConfig',
    'cleanFetch.enabled',
    'webSearch.providers.systemone-tavily.enabled',
    'webSearch.providers.systemone-exa.enabled',
  ]) {
    assert.ok(paths.includes(path), `restore unsets ${path}`);
  }
  for (const op of ops) assert.equal(op.op, 'unset');
});

test('a rejected save keeps the failure detail in the status line', async (t) => {
  /** Reject the form mutation to exercise the failure path. */
  const mutate = (): Promise<boolean> => Promise.reject(new Error('revision conflict'));
  const client = setup({
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ models: ['typesafe/jev'] }) }),
    mutate,
  });
  t.after(() => client.restore());
  let tree = client.render({ state: baseState(), mutate });
  await settle();
  tree = client.render({ state: baseState(), mutate });
  const toggle = findAll(tree, (node) => node.type === client.natives.Switch)[0];
  assert.ok(toggle);
  (toggle.props.onChange as (next: boolean) => void)(false);
  tree = client.render({ state: baseState(), mutate });
  const save = findAll(tree, (node) => node.type === client.natives.Button).find(
    (button) => button.props.children === 'Save',
  );
  assert.ok(save);
  (save.props.onClick as () => void)();
  await settle();
  tree = client.render({ state: baseState(), mutate });
  const status = findAll(tree, (node) => node.props?.role === 'status')[0];
  assert.ok(status);
  assert.equal(status.props.children, 'Could not save: revision conflict');
});
