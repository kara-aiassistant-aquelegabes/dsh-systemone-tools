/**
 * Client switch, save and restore behaviour checks.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { baseState, findAll, settle, setup } from './client-harness.ts';

test('gate and subagent switches are native Switches bound to the config booleans', async (t) => {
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
  assert.equal(switches.length, 14);
  const labels = switches.map((node) => node.props.label);
  assert.deepEqual(labels, [
    'Enable the conclusion checker',
    'Run the conclusion checker in subagents',
    'Enable the shell risk gate',
    'Run the shell risk gate in subagents',
    'Enable the injection filter',
    'Run the injection filter in subagents',
    'Enable the tool fit gate',
    'Run the tool fit gate in subagents',
    'Offer model-callable tools',
    'Command risk',
    'Conclusion check',
    'Injection scan',
    'Free consultation',
    'Tool fit',
  ]);
  for (const toggle of switches) {
    assert.equal(toggle.props.checked, true);
    assert.equal(toggle.props.disabled, false);
  }
  /** Find one switch by its accessible label. */
  const byLabel = (label: string) => switches.find((node) => node.props.label === label);
  for (const label of [
    'Enable the conclusion checker',
    'Run the shell risk gate in subagents',
    'Enable the tool fit gate',
    'Command risk',
    'Tool fit',
  ]) {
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
    { op: 'set', path: ['conclusion', 'enabled'], value: false },
    { op: 'set', path: ['bashRisk', 'runInSubagents'], value: false },
    { op: 'set', path: ['toolFit', 'enabled'], value: false },
    { op: 'set', path: ['tools', 'commandRisk'], value: false },
    { op: 'set', path: ['tools', 'toolFit'], value: false },
  ]);
});

test('boolean switches default to true when the snapshot omits them and restore unsets them', async (t) => {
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
    askBelow: 0.65,
    free: { model: '', confirmBelow: 0.65, maxOptions: 6, maxPerMinute: 20, maxStateChars: 8000 },
  };
  let tree = client.render({ state, mutate });
  await settle();
  tree = client.render({ state, mutate });
  const switches = findAll(tree, (node) => node.type === client.natives.Switch);
  assert.equal(switches.length, 14);
  for (const toggle of switches) assert.equal(toggle.props.checked, true);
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
    'conclusion.enabled',
    'conclusion.runInSubagents',
    'bashRisk.enabled',
    'bashRisk.runInSubagents',
    'injection.enabled',
    'injection.runInSubagents',
    'toolFit.enabled',
    'toolFit.runInSubagents',
    'tools.enabled',
    'tools.commandRisk',
    'tools.conclusionCheck',
    'tools.injectionScan',
    'tools.decide',
    'tools.toolFit',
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
