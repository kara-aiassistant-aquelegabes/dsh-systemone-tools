/**
 * Client tab, draft and summary rendering checks.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FREE_FIELDS,
  THRESHOLD_FIELDS,
  TOOLS_FIELDS,
  fieldKeys,
  findAll,
  nativeInput,
  settle,
  setup,
} from './client-harness.ts';

test('the page uses SegmentedTabs with tabpanels and preserves the draft across tabs', async (t) => {
  const client = setup({
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ models: ['typesafe/jev', 'chat/model'] }),
    }),
  });
  t.after(() => client.restore());

  let tree = client.render();
  await settle();
  tree = client.render();

  const segmented = findAll(tree, (node) => node.type === client.natives.SegmentedTabs);
  assert.equal(segmented.length, 1);
  const firstTab = segmented[0];
  assert.ok(firstTab);
  const tabProps = firstTab.props;
  assert.equal(tabProps.label, 'Settings categories');
  assert.equal(tabProps.value, 'tools');
  assert.equal(typeof tabProps.onChange, 'function');
  assert.deepEqual(tabProps.items, [
    { value: 'tools', label: 'Tools', id: 'systemone-tab-tools', panelId: 'systemone-panel-tools' },
    { value: 'thresholds', label: 'Thresholds', id: 'systemone-tab-thresholds', panelId: 'systemone-panel-thresholds' },
    { value: 'free', label: 'Free consultation', id: 'systemone-tab-free', panelId: 'systemone-panel-free' },
  ]);

  let panels = findAll(tree, (node) => node.props?.role === 'tabpanel');
  assert.equal(panels.length, 1);
  const toolPanel = panels[0];
  assert.ok(toolPanel);
  assert.equal(toolPanel.props.id, 'systemone-panel-tools');
  assert.equal(toolPanel.props['aria-labelledby'], 'systemone-tab-tools');
  assert.deepEqual(fieldKeys(tree), TOOLS_FIELDS);
  assert.equal(findAll(tree, (node) => node.type === 'select').length, 0);
  assert.equal(
    findAll(
      tree,
      (node) =>
        typeof node.type === 'string' && ['select', 'button', 'input'].includes(node.type),
    ).length,
    0,
  );
  const sectionHeadings = findAll(tree, (node) => node.type === 'h3');
  assert.deepEqual(
    sectionHeadings.map((node) => node.props.children),
    ['Automatic gates', 'Model-callable tools'],
  );
  const descriptions = findAll(tree, (node) => node.props?.['data-tool-description'] === true);
  assert.deepEqual(
    descriptions.map((node) => node.props.children),
    [
      'Scores a shell command for risk and scope before it runs, without executing it.',
      'Checks whether a final claim is supported by the evidence you pass.',
      'Scans an external text for hidden instructions aimed at the reader.',
      'Asks the decision model a free question and returns probabilities.',
      'Ranks the tools available in this context against a user request.',
    ],
  );
  const tools = findAll(tree, (node) => typeof node.props?.['data-tool'] === 'string');
  assert.deepEqual(
    tools.map((node) => node.props['data-tool']),
    [
      'systemone_command_risk',
      'systemone_conclusion_check',
      'systemone_injection_scan',
      'systemone_decide',
      'systemone_tool_fit',
    ],
  );

  const buttons = findAll(tree, (node) => node.type === client.natives.Button);
  const buttonTexts = buttons.map((button) => button.props.children);
  assert.ok(buttonTexts.includes('Save'), 'save uses a native Button');
  assert.ok(buttonTexts.includes('Restore defaults'), 'restore uses a native Button');
  assert.equal(buttonTexts.includes('Refresh'), false, 'the model field lives in the thresholds tab');

  const switchTab = findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0];
  assert.ok(switchTab);
  (switchTab.props.onChange as (value: string) => void)('thresholds');
  tree = client.render();
  panels = findAll(tree, (node) => node.props?.role === 'tabpanel');
  assert.equal(panels.length, 1);
  const thresholdPanel = panels[0];
  assert.ok(thresholdPanel);
  assert.equal(thresholdPanel.props.id, 'systemone-panel-thresholds');
  assert.equal(thresholdPanel.props['aria-labelledby'], 'systemone-tab-thresholds');
  assert.deepEqual(fieldKeys(tree), THRESHOLD_FIELDS);
  const thresholdButtonTexts = findAll(tree, (node) => node.type === client.natives.Button).map(
    (button) => button.props.children,
  );
  assert.ok(thresholdButtonTexts.includes('Refresh'), 'refresh uses a native Button');
  const conclusion = nativeInput(tree, client.natives, 'systemone-conclusionBlock');
  assert.ok(conclusion, 'numeric field uses a native Input');
  assert.equal(conclusion.props.type, 'number');
  assert.equal(conclusion.props.value, '50');
  (conclusion.props.onChange as (event: { target: { value: string } }) => void)({ target: { value: '42' } });
  tree = client.render();
  const conclusionAfterEdit = nativeInput(tree, client.natives, 'systemone-conclusionBlock');
  assert.ok(conclusionAfterEdit);
  assert.equal(conclusionAfterEdit.props.value, '42', 'the edit lands in the parent draft');
  const toolFitAbove = nativeInput(tree, client.natives, 'systemone-toolFitAbove');
  assert.ok(toolFitAbove, 'tool fit threshold uses a native Input');
  assert.equal(toolFitAbove.props.value, '65');
  const toolFitMax = nativeInput(tree, client.natives, 'systemone-toolFitMaxTools');
  assert.ok(toolFitMax, 'tool fit max tools uses a native Input');
  assert.equal(toolFitMax.props.value, '3');

  const freeTab = findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0];
  assert.ok(freeTab);
  (freeTab.props.onChange as (value: string) => void)('free');
  tree = client.render();
  panels = findAll(tree, (node) => node.props?.role === 'tabpanel');
  assert.equal(panels.length, 1);
  const freePanel = panels[0];
  assert.ok(freePanel);
  assert.equal(freePanel.props.id, 'systemone-panel-free');
  assert.equal(freePanel.props['aria-labelledby'], 'systemone-tab-free');
  assert.deepEqual(fieldKeys(tree), FREE_FIELDS);
  const freeConfirm = nativeInput(tree, client.natives, 'systemone-freeConfirm');
  assert.ok(freeConfirm);
  assert.equal(freeConfirm.props.value, '65');
  const status = findAll(tree, (node) => node.props?.role === 'status')[0];
  assert.ok(status);
  assert.equal(status.props.children, 'Unsaved changes');

  const backToTools = findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0];
  assert.ok(backToTools);
  (backToTools.props.onChange as (value: string) => void)('tools');
  tree = client.render();
  assert.deepEqual(fieldKeys(tree), TOOLS_FIELDS);
  const backToThresholds = findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0];
  assert.ok(backToThresholds);
  (backToThresholds.props.onChange as (value: string) => void)('thresholds');
  tree = client.render();
  assert.deepEqual(fieldKeys(tree), THRESHOLD_FIELDS);
  const conclusionAfterTabs = nativeInput(tree, client.natives, 'systemone-conclusionBlock');
  assert.ok(conclusionAfterTabs);
  assert.equal(conclusionAfterTabs.props.value, '42', 'switching tabs keeps the unsaved edit');
});

test('the summary still runs hooks and the form handles missing and read-only state', async (t) => {
  let fetched = 0;
  const client = setup({
    fetchImpl: async () => {
      fetched += 1;
      return { ok: true, status: 200, json: async () => ({ models: [] }) };
    },
  });
  t.after(() => client.restore());

  const summary = client.render({ view: 'summary' });
  assert.equal(summary.type, 'span');
  assert.equal(summary.props.children, client.dicts.en.summary);
  assert.equal(fetched, 1, 'useModels ran before the summary return');

  const missing = client.harness.render(client.component, { view: 'page', t: client.t, form: undefined });
  assert.match(JSON.stringify(missing), /Configuration is not available yet/);

  const readOnly = client.render({ writable: false });
  assert.match(JSON.stringify(readOnly), /This entry cannot be edited from here/);
  const buttons = findAll(readOnly, (node) => node.type === client.natives.Button);
  assert.ok(buttons.length > 0);
  for (const button of buttons) assert.equal(button.props.disabled, true);
  const switches = findAll(readOnly, (node) => node.type === client.natives.Switch);
  assert.equal(switches.length, 14);
  for (const toggle of switches) assert.equal(toggle.props.disabled, true);
});

test('model-callable tool switches follow the master switch', async (t) => {
  const client = setup({
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ models: ['typesafe/jev'] }) }),
  });
  t.after(() => client.restore());
  const state = {
    ...clientState(),
    tools: { ...(clientState().tools as Record<string, unknown>), enabled: false },
  };
  let tree = client.render({ state });
  await settle();
  tree = client.render({ state });
  const switches = findAll(tree, (node) => node.type === client.natives.Switch);
  const toolLabels = ['Command risk', 'Conclusion check', 'Injection scan', 'Free consultation', 'Tool fit'];
  for (const label of toolLabels) {
    const toggle = switches.find((node) => node.props.label === label);
    assert.ok(toggle, `missing switch ${label}`);
    assert.equal(toggle.props.disabled, true, `${label} must be disabled when the master is off`);
  }
  const gate = switches.find((node) => node.props.label === 'Enable the conclusion checker');
  assert.ok(gate);
  assert.equal(gate.props.disabled, false, 'gate switches stay independent of the tools master');
});

/** Reuse the harness base snapshot with a typed tools map. */
function clientState(): Record<string, unknown> & { tools: Record<string, unknown> } {
  const state = {
    model: 'typesafe/jev',
    conclusion: { enabled: true, runInSubagents: true, blockBelow: 0.5 },
    bashRisk: { enabled: true, runInSubagents: true, blockAtRisk: 2, scopeBelow: 0.75 },
    injection: { enabled: true, runInSubagents: true, blockAbove: 0.6, noteAbove: 0.4 },
    toolFit: { enabled: true, runInSubagents: true, fitAbove: 0.65, maxTools: 3 },
    tools: { enabled: true, commandRisk: true, conclusionCheck: true, injectionScan: true, decide: true, toolFit: true },
    askBelow: 0.65,
    free: { model: '', confirmBelow: 0.65, maxOptions: 6, maxPerMinute: 20, maxStateChars: 8000 },
  };
  return state;
}
