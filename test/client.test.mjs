import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

/**
 * Offline tests for the browser half and its locale metadata.
 *
 * The client is a lazy-CJS bundle loaded through `window.__ModuleLoader__`.
 * Here it runs with a small React hook harness and stubs for the native
 * primitives, so slot registration, tabs, the adapted searchable select, the
 * native controls and the four dictionaries are checked without a browser, a
 * DSH process or the network.
 */
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const CLIENT_SOURCE = fs.readFileSync(path.join(ROOT, 'client.js'), 'utf8');

function sameDeps(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  if (a.length !== b.length) return false;
  return a.every((value, index) => Object.is(value, b[index]));
}

function createHarness() {
  let hooks = [];
  let cursor = 0;

  const React = {
    createElement(type, props, ...children) {
      const merged = { ...(props ?? {}) };
      if (children.length > 0) merged.children = children.length === 1 ? children[0] : children;
      return { type, props: merged };
    },
    useState(initial) {
      const index = cursor++;
      if (!(index in hooks)) hooks[index] = typeof initial === 'function' ? initial() : initial;
      const set = (next) => {
        hooks[index] = typeof next === 'function' ? next(hooks[index]) : next;
      };
      return [hooks[index], set];
    },
    useEffect(effect, deps) {
      const index = cursor++;
      const previous = hooks[index];
      if (previous === undefined || deps === undefined || !sameDeps(previous.deps, deps)) {
        hooks[index] = { deps };
        effect();
      }
    },
    useCallback(fn, deps) {
      const index = cursor++;
      const previous = hooks[index];
      if (previous !== undefined && sameDeps(previous.deps, deps)) return previous.fn;
      hooks[index] = { fn, deps };
      return fn;
    },
    useMemo(fn, deps) {
      const index = cursor++;
      const previous = hooks[index];
      if (previous !== undefined && sameDeps(previous.deps, deps)) return previous.value;
      const value = fn();
      hooks[index] = { value, deps };
      return value;
    },
    useRef(initial) {
      const index = cursor++;
      if (!(index in hooks)) hooks[index] = { current: initial };
      return hooks[index];
    },
  };

  function render(Component, props) {
    cursor = 0;
    return Component(props);
  }

  function reset() {
    hooks = [];
    cursor = 0;
  }

  return { React, render, reset };
}

function createNativeStubs() {
  return {
    SegmentedTabs: function SegmentedTabs() {
      return null;
    },
    Menu: function Menu() {
      return null;
    },
    Input: function Input() {
      return null;
    },
    Button: function Button() {
      return null;
    },
    Switch: function Switch() {
      return null;
    },
  };
}

function loadClient(options = {}) {
  const harness = createHarness();
  const natives = createNativeStubs();
  let registration = null;
  const windowStub = {
    __ModuleLoader__: {
      load(definition) {
        registration = definition;
      },
    },
  };
  // eslint-disable-next-line no-new-func -- the bundle is an IIFE for the loader
  new Function('window', CLIENT_SOURCE)(windowStub);
  assert.ok(registration, 'the client must register itself with the module loader');
  const requested = [];
  const module = registration.factory((specifier) => {
    requested.push(specifier);
    if (specifier === 'react') return harness.React;
    if (specifier === '@deepseek-ai/dsh-client-ui-primitives/client') return natives;
    throw new Error(`unexpected require: ${specifier}`);
  });
  const previousFetch = globalThis.fetch;
  if (typeof options.fetchImpl === 'function') globalThis.fetch = options.fetchImpl;
  function restore() {
    globalThis.fetch = previousFetch;
  }
  return { registration, module, harness, natives, requested, restore };
}

function applyClient(module, boundT = (key) => key) {
  const registrations = [];
  const dictionaries = [];
  const slotInjectNames = [];
  const effects = [];
  const ctx = {
    locale: {
      bind: () => boundT,
      register(ns, dicts) {
        dictionaries.push({ ns, dicts });
        return () => {};
      },
    },
    effect(fn, label) {
      effects.push(label);
      const dispose = fn();
      return () => {
        if (typeof dispose === 'function') dispose();
      };
    },
    slots: {
      inject(name, fn) {
        slotInjectNames.push(name);
        return fn();
      },
      register(opts, component) {
        registrations.push({ options: opts, component });
        return () => {};
      },
    },
  };
  module.apply(ctx);
  return { ctx, registrations, dictionaries, slotInjectNames, effects };
}

function baseState() {
  return {
    model: 'typesafe/jev',
    conclusion: { enabled: true, runInSubagents: true, blockBelow: 0.5 },
    bashRisk: { enabled: true, runInSubagents: true, blockAtRisk: 2, scopeBelow: 0.75 },
    injection: { enabled: true, runInSubagents: true, blockAbove: 0.6, noteAbove: 0.4 },
    toolFit: { enabled: true, runInSubagents: true, fitAbove: 0.65, maxTools: 3 },
    tools: { enabled: true, commandRisk: true, conclusionCheck: true, injectionScan: true, decide: true, toolFit: true },
    askBelow: 0.65,
    free: { model: '', confirmBelow: 0.65, maxOptions: 6, maxPerMinute: 20, maxStateChars: 8000 },
  };
}

function setup(options = {}) {
  const client = loadClient(options);
  const applied = applyClient(client.module, options.bindT);
  const dicts = applied.dictionaries[0]?.dicts ?? {};
  const dictionary = dicts.en ?? {};
  const t =
    options.t ??
    ((key) => (Object.prototype.hasOwnProperty.call(dictionary, key) ? dictionary[key] : key));
  const component = applied.registrations[0]?.component;
  function render(props = {}) {
    const form =
      props.noForm === true
        ? undefined
        : {
            state: {
              value: props.state ?? baseState(),
              writable: props.writable ?? true,
              revision: props.revision ?? 1,
            },
            mutate: props.mutate,
          };
    return client.harness.render(component, {
      view: props.view ?? 'page',
      t,
      form,
    });
  }
  return { ...client, ...applied, dicts, t, component, render };
}

function walk(node, visit) {
  if (node === null || node === undefined || typeof node === 'boolean') return;
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit);
    return;
  }
  if (typeof node !== 'object') return;
  visit(node);
  if (node.props && Object.prototype.hasOwnProperty.call(node.props, 'children')) {
    walk(node.props.children, visit);
  }
}

function findAll(root, predicate) {
  const matches = [];
  walk(root, (node) => {
    if (predicate(node)) matches.push(node);
  });
  return matches;
}

function settle() {
  return new Promise((resolve) => setImmediate(resolve));
}

function fieldKeys(root) {
  return findAll(root, (node) => typeof node.props?.['data-field'] === 'string').map(
    (node) => node.props['data-field'],
  );
}

function nativeInput(root, natives, id) {
  return findAll(root, (node) => node.type === natives.Input && node.props?.id === id)[0];
}

const TOOLS_FIELDS = [
  'conclusionEnabled',
  'conclusionSubagents',
  'bashRiskEnabled',
  'bashRiskSubagents',
  'injectionEnabled',
  'injectionSubagents',
  'toolFitEnabled',
  'toolFitSubagents',
  'toolsEnabled',
  'toolCommandRisk',
  'toolConclusionCheck',
  'toolInjectionScan',
  'toolDecide',
  'toolToolFit',
];
const THRESHOLD_FIELDS = [
  'model',
  'conclusionBlock',
  'riskScore',
  'bashScope',
  'injectionBlock',
  'injectionNote',
  'askBelow',
  'toolFitAbove',
  'toolFitMaxTools',
];
const FREE_FIELDS = ['freeModel', 'freeConfirm', 'freeOptions', 'freePerMinute', 'freeStateChars'];

test('the client registers the row config slot and the four locale dictionaries', () => {
  const client = loadClient();
  assert.equal(client.registration.id, '@kara/dsh-systemone-tools');
  assert.deepEqual(client.module.inject, ['slots', 'locale']);
  assert.ok(client.requested.includes('react'));
  assert.ok(client.requested.includes('@deepseek-ai/dsh-client-ui-primitives/client'));

  const applied = applyClient(client.module);
  assert.deepEqual(applied.slotInjectNames, ['plugins.row.config']);
  assert.equal(applied.registrations.length, 1);
  const { options, component } = applied.registrations[0];
  assert.equal(options.name, 'plugins.row.config');
  assert.equal(options.key, '@kara/dsh-systemone-tools#systemone-tools');
  assert.equal(options.locale, 'systemone-tools');
  assert.equal(typeof component, 'function');

  assert.equal(applied.dictionaries.length, 1);
  assert.equal(applied.dictionaries[0].ns, 'systemone-tools');
  const dictionaries = applied.dictionaries[0].dicts;
  assert.deepEqual(Object.keys(dictionaries).sort(), ['en', 'es', 'pt', 'zh']);
  assert.equal('pt-BR' in dictionaries, false);
  assert.equal(applied.effects.length, 1);
});

test('dictionaries keep key and placeholder parity across en, pt, es and zh', () => {
  const client = loadClient();
  const dictionaries = applyClient(client.module).dictionaries[0].dicts;
  const keys = Object.keys(dictionaries.en).sort();
  const required = [
    'tabsLabel',
    'tabTools',
    'tabThresholds',
    'tabFree',
    'sectionGates',
    'sectionModelTools',
    'toolsEnabled',
    'toolFitEnabled',
    'toolFitSubagents',
    'toolFitAbove',
    'toolFitMaxTools',
    'toolCommandRisk',
    'toolCommandRiskDescription',
    'toolConclusionCheck',
    'toolConclusionCheckDescription',
    'toolInjectionScan',
    'toolInjectionScanDescription',
    'toolDecide',
    'toolDecideDescription',
    'toolToolFit',
    'toolToolFitDescription',
    'modelSearchLabel',
    'modelSearchEmpty',
    'modelSearchClear',
    'modelsHint',
    'modelsError',
    'modelsErrorNoKey',
    'modelsErrorEmpty',
    'modelsErrorBadRequest',
    'modelsErrorForbidden',
    'modelsErrorNotFound',
    'modelsErrorMethod',
  ];
  for (const key of required) assert.ok(keys.includes(key), `missing key ${key}`);

  const placeholders = (value) => [...String(value).matchAll(/\{[^}]+\}/g)].map((match) => match[0]).sort();
  for (const locale of ['pt', 'es', 'zh']) {
    assert.deepEqual(Object.keys(dictionaries[locale]).sort(), keys, `${locale} key parity`);
  }
  for (const key of keys) {
    assert.equal(typeof dictionaries.en[key], 'string', `en.${key}`);
    assert.ok(dictionaries.en[key].length > 0, `en.${key} is empty`);
    const expected = placeholders(dictionaries.en[key]);
    for (const locale of ['pt', 'es', 'zh']) {
      const value = dictionaries[locale][key];
      assert.equal(typeof value, 'string', `${locale}.${key}`);
      assert.ok(value.length > 0, `${locale}.${key} is empty`);
      assert.deepEqual(placeholders(value), expected, `${locale}.${key} placeholders`);
    }
  }
  for (const locale of ['en', 'pt', 'es', 'zh']) {
    assert.match(dictionaries[locale].modelsHint, /\{n\}/, `${locale} keeps {n}`);
  }
  assert.match(dictionaries.pt.modelsError, /não está disponível/);
  assert.match(dictionaries.pt.summary, /portões/);
  assert.match(dictionaries.es.modelsError, /no está disponible/);
  assert.match(dictionaries.zh.summary, /[\u4e00-\u9fff]/);
  assert.equal(dictionaries.en.tabsLabel, 'Settings categories');
  assert.equal(dictionaries.en.tabTools, 'Tools');
  assert.equal(dictionaries.en.tabThresholds, 'Thresholds');
  assert.equal(dictionaries.en.tabFree, 'Free consultation');
  assert.equal(dictionaries.en.toolToolFitDescription.includes('user request'), true);
});

test('locale metadata files cover en, pt, es and zh and pt-BR is gone', () => {
  for (const locale of ['en', 'pt', 'es', 'zh']) {
    const file = path.join(ROOT, 'locale', `${locale}.json`);
    assert.ok(fs.existsSync(file), `${locale}.json must exist`);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(typeof data?.meta?.title, 'string', `${locale} title`);
    assert.ok(data.meta.title.length > 0, `${locale} title is empty`);
    assert.equal(typeof data?.meta?.description, 'string', `${locale} description`);
    assert.ok(data.meta.description.length > 20, `${locale} description is short`);
  }
  assert.equal(fs.existsSync(path.join(ROOT, 'locale', 'pt-BR.json')), false);
  assert.match(JSON.parse(fs.readFileSync(path.join(ROOT, 'locale', 'pt.json'), 'utf8')).meta.title, /Ferramentas de Decisão/);
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(manifest.version, '1.8.0');
  assert.equal(manifest.exports['./locale/*.json'], './locale/*.json');
});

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
  const tabProps = segmented[0].props;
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
  assert.equal(panels[0].props.id, 'systemone-panel-tools');
  assert.equal(panels[0].props['aria-labelledby'], 'systemone-tab-tools');
  assert.deepEqual(fieldKeys(tree), TOOLS_FIELDS);
  assert.equal(findAll(tree, (node) => node.type === 'select').length, 0);
  assert.equal(findAll(tree, (node) => ['select', 'button', 'input'].includes(node.type)).length, 0);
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

  findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0].props.onChange('thresholds');
  tree = client.render();
  panels = findAll(tree, (node) => node.props?.role === 'tabpanel');
  assert.equal(panels.length, 1);
  assert.equal(panels[0].props.id, 'systemone-panel-thresholds');
  assert.equal(panels[0].props['aria-labelledby'], 'systemone-tab-thresholds');
  assert.deepEqual(fieldKeys(tree), THRESHOLD_FIELDS);
  const thresholdButtonTexts = findAll(tree, (node) => node.type === client.natives.Button).map(
    (button) => button.props.children,
  );
  assert.ok(thresholdButtonTexts.includes('Refresh'), 'refresh uses a native Button');
  const conclusion = nativeInput(tree, client.natives, 'systemone-conclusionBlock');
  assert.ok(conclusion, 'numeric field uses a native Input');
  assert.equal(conclusion.props.type, 'number');
  assert.equal(conclusion.props.value, '50');
  conclusion.props.onChange({ target: { value: '42' } });
  tree = client.render();
  assert.equal(
    nativeInput(tree, client.natives, 'systemone-conclusionBlock').props.value,
    '42',
    'the edit lands in the parent draft',
  );
  const toolFitAbove = nativeInput(tree, client.natives, 'systemone-toolFitAbove');
  assert.ok(toolFitAbove, 'tool fit threshold uses a native Input');
  assert.equal(toolFitAbove.props.value, '65');
  const toolFitMax = nativeInput(tree, client.natives, 'systemone-toolFitMaxTools');
  assert.ok(toolFitMax, 'tool fit max tools uses a native Input');
  assert.equal(toolFitMax.props.value, '3');

  findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0].props.onChange('free');
  tree = client.render();
  panels = findAll(tree, (node) => node.props?.role === 'tabpanel');
  assert.equal(panels.length, 1);
  assert.equal(panels[0].props.id, 'systemone-panel-free');
  assert.equal(panels[0].props['aria-labelledby'], 'systemone-tab-free');
  assert.deepEqual(fieldKeys(tree), FREE_FIELDS);
  const freeConfirm = nativeInput(tree, client.natives, 'systemone-freeConfirm');
  assert.ok(freeConfirm);
  assert.equal(freeConfirm.props.value, '65');
  const status = findAll(tree, (node) => node.props?.role === 'status')[0];
  assert.equal(status.props.children, 'Unsaved changes');

  findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0].props.onChange('tools');
  tree = client.render();
  assert.deepEqual(fieldKeys(tree), TOOLS_FIELDS);
  findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0].props.onChange('thresholds');
  tree = client.render();
  assert.deepEqual(fieldKeys(tree), THRESHOLD_FIELDS);
  assert.equal(
    nativeInput(tree, client.natives, 'systemone-conclusionBlock').props.value,
    '42',
    'switching tabs keeps the unsaved edit',
  );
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
    ...baseState(),
    tools: { ...baseState().tools, enabled: false },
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
  assert.equal(gate.props.disabled, false, 'gate switches stay independent of the tools master');
});

test('gate and subagent switches are native Switches bound to the config booleans', async (t) => {
  const calls = [];
  const mutate = (ops, revision) => {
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
  const byLabel = (label) => switches.find((node) => node.props.label === label);
  byLabel('Enable the conclusion checker').props.onChange(false);
  byLabel('Run the shell risk gate in subagents').props.onChange(false);
  byLabel('Enable the tool fit gate').props.onChange(false);
  byLabel('Command risk').props.onChange(false);
  byLabel('Tool fit').props.onChange(false);
  tree = client.render({ mutate });
  const save = findAll(tree, (node) => node.type === client.natives.Button).find(
    (button) => button.props.children === 'Save',
  );
  assert.equal(save.props.disabled, false);
  save.props.onClick();
  await settle();
  assert.equal(calls.length, 1);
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
  const calls = [];
  const mutate = (ops, revision) => {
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
  assert.equal(save.props.disabled, true, 'defaults do not produce pending changes');

  const reset = findAll(tree, (node) => node.type === client.natives.Button).find(
    (button) => button.props.children === 'Restore defaults',
  );
  reset.props.onClick();
  await settle();
  assert.equal(calls.length, 1);
  const paths = calls[0].ops.map((op) => op.path.join('.'));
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
  for (const op of calls[0].ops) assert.equal(op.op, 'unset');
});

test('the model selector is the adapted SearchableSelect on native Menu and Button', async (t) => {
  const client = setup({
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ models: ['typesafe/jev', 'chat/model'] }),
    }),
  });
  t.after(() => client.restore());
  const state = { ...baseState(), model: 'custom/current' };

  let tree = client.render({ state });
  await settle();
  tree = client.render({ state });
  findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0].props.onChange('thresholds');
  tree = client.render({ state });

  const selects = findAll(
    tree,
    (node) => typeof node.type === 'function' && typeof node.props?.searchLabel === 'string',
  );
  assert.equal(selects.length, 1);
  const select = selects[0];
  assert.equal(select.type.name, 'SearchableSelect');
  assert.equal(select.props.label, 'Decision model');
  assert.equal(select.props.value, 'custom/current');
  assert.equal(select.props.placeholder, 'model id');
  assert.equal(select.props.searchLabel, 'Search models');
  assert.equal(select.props.emptyMessage, 'No matching models');
  assert.equal(select.props.clearLabel, 'Clear search');
  assert.equal(select.props.disabled, false);
  assert.deepEqual(
    select.props.options.map((option) => option.value),
    ['custom/current', 'typesafe/jev', 'chat/model'],
    'the current value stays as an option ahead of the provider list',
  );
  const hint = findAll(tree, (node) => node.props?.['data-model-hint'] === 'info')[0];
  assert.ok(hint);
  assert.equal(hint.props.children, '2 models listed by the provider');

  // Render the select itself with fresh hooks to inspect the native atoms.
  client.harness.reset();
  const selectTree = client.harness.render(select.type, select.props);
  const menus = findAll(selectTree, (node) => node.type === client.natives.Menu);
  assert.equal(menus.length, 1);
  const menu = menus[0].props;
  assert.equal(menu.open, false);
  assert.equal(menu.selectedId, 'custom/current');
  assert.deepEqual(
    menu.items.map((item) => item.id),
    ['custom/current', 'typesafe/jev', 'chat/model'],
  );
  assert.equal(menu.search.label, 'Search models');
  assert.equal(menu.search.clearLabel, 'Clear search');
  assert.equal(menu.search.emptyMessage, 'No matching models');
  assert.equal(menu.search.value, '');
  assert.equal(typeof menu.search.onChange, 'function');
  const trigger = menu.anchor;
  assert.equal(trigger.type, client.natives.Button);
  assert.equal(trigger.props['aria-label'], 'Decision model');
  assert.equal(trigger.props['aria-haspopup'], 'menu');
  assert.equal(trigger.props['aria-expanded'], false);
  assert.equal(trigger.props.children, 'custom/current');
  assert.equal(findAll(selectTree, (node) => ['button', 'select', 'input'].includes(node.type)).length, 0);
  assert.equal(findAll(tree, (node) => node.type === 'select').length, 0);
});

test('freeModel keeps the inherit option and an empty provider list falls back to native Input', async (t) => {
  const listed = setup({
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ models: ['typesafe/jev'] }),
    }),
  });
  t.after(() => listed.restore());
  const state = baseState();
  let tree = listed.render({ state });
  await settle();
  tree = listed.render({ state });
  findAll(tree, (node) => node.type === listed.natives.SegmentedTabs)[0].props.onChange('free');
  tree = listed.render({ state });
  const freeSelects = findAll(
    tree,
    (node) => typeof node.type === 'function' && typeof node.props?.searchLabel === 'string',
  );
  assert.equal(freeSelects.length, 1);
  assert.equal(freeSelects[0].props.label, 'Consultation model');
  assert.equal(freeSelects[0].props.value, '');
  assert.deepEqual(freeSelects[0].props.options, [
    { value: '', label: 'same as the gates' },
    { value: 'typesafe/jev', label: 'typesafe/jev' },
  ]);

  const empty = setup({
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ models: [], error: 'no API key: only the ids the adapter knows are listed' }),
    }),
  });
  t.after(() => empty.restore());
  let emptyTree = empty.render({ state });
  await settle();
  emptyTree = empty.render({ state });
  findAll(emptyTree, (node) => node.type === empty.natives.SegmentedTabs)[0].props.onChange('thresholds');
  emptyTree = empty.render({ state });
  const gateInput = nativeInput(emptyTree, empty.natives, 'systemone-model');
  assert.ok(gateInput, 'empty provider list uses the native Input fallback');
  assert.equal(gateInput.props.value, 'typesafe/jev');
  assert.equal(gateInput.props.placeholder, 'model id');
  assert.equal(
    findAll(
      emptyTree,
      (node) => typeof node.type === 'function' && typeof node.props?.searchLabel === 'string',
    ).length,
    0,
  );
  const errorHint = findAll(emptyTree, (node) => node.props?.['data-model-hint'] === 'error')[0];
  assert.ok(errorHint);
  assert.equal(errorHint.props.children, 'No API key: only the models the adapter knows are listed');
  assert.equal(
    JSON.stringify(emptyTree).includes('no API key: only the ids the adapter knows are listed'),
    false,
    'the raw route message is translated',
  );

  findAll(emptyTree, (node) => node.type === empty.natives.SegmentedTabs)[0].props.onChange('free');
  emptyTree = empty.render({ state });
  const emptyFreeSelects = findAll(
    emptyTree,
    (node) => typeof node.type === 'function' && typeof node.props?.searchLabel === 'string',
  );
  assert.equal(emptyFreeSelects.length, 1);
  assert.deepEqual(emptyFreeSelects[0].props.options, [{ value: '', label: 'same as the gates' }]);
  assert.equal(findAll(emptyTree, (node) => ['button', 'select', 'input'].includes(node.type)).length, 0);
});

test('known route model errors are localized and unknown details stay as a suffix', () => {
  const client = loadClient();
  const { modelErrorText } = client.module.helpers;
  const t = (key) => key;
  assert.equal(modelErrorText('no API key: only the ids the adapter knows are listed', t), 'modelsErrorNoKey');
  assert.equal(
    modelErrorText('the provider listed no models; keep the current id or type one', t),
    'modelsErrorEmpty',
  );
  assert.equal(modelErrorText({ code: 'forbidden', message: 'untrusted origin' }, t), 'modelsErrorForbidden');
  assert.equal(modelErrorText({ code: 'bad-request', message: 'invalid URL' }, t), 'modelsErrorBadRequest');
  assert.equal(modelErrorText({ code: 'not-found', message: 'unknown route' }, t), 'modelsErrorNotFound');
  assert.equal(modelErrorText({ code: 'method-not-allowed', message: 'use GET' }, t), 'modelsErrorMethod');
  assert.equal(modelErrorText({ code: 'provider-no-models', message: 'empty' }, t), 'modelsErrorEmpty');
  assert.equal(modelErrorText('socket hang up', t), 'modelsError: socket hang up');
  assert.equal(modelErrorText({ code: 'upstream', message: 'boom' }, t), 'modelsError: upstream: boom');
  assert.equal(modelErrorText(null, t), '');
});

test('client source uses native primitives and no raw select, button or input element', () => {
  assert.doesNotMatch(CLIENT_SOURCE, /<select\b/);
  assert.doesNotMatch(CLIENT_SOURCE, /h\(\s*['"](?:select|button|input)['"]/);
  assert.doesNotMatch(CLIENT_SOURCE, /create\(\s*['"](?:select|button|input)['"]/);
  assert.doesNotMatch(CLIENT_SOURCE, /pt-BR|ptBR/);
  assert.match(CLIENT_SOURCE, /require\('@deepseek-ai\/dsh-client-ui-primitives\/client'\)/);
  assert.match(CLIENT_SOURCE, /SegmentedTabs/);
  assert.match(CLIENT_SOURCE, /Switch/);
  assert.match(CLIENT_SOURCE, /createSearchableSelect/);
  assert.match(CLIENT_SOURCE, /NativeMenu/);
  assert.match(CLIENT_SOURCE, /NativeButton/);
  for (const token of [
    '--dsw-alias-label-primary',
    '--dsw-alias-label-secondary',
    '--dsw-alias-label-tertiary',
    '--dsw-alias-state-error-primary',
  ]) {
    assert.ok(CLIENT_SOURCE.includes(token), token);
  }
});
