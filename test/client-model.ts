/**
 * Client model selector, fallback and error mapping checks.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  baseState,
  findAll,
  loadClient,
  nativeInput,
  settle,
  setup,
  type TestNode,
} from './client-harness.ts';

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
  const firstTab = findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0];
  assert.ok(firstTab);
  (firstTab.props.onChange as (value: string) => void)('thresholds');
  tree = client.render({ state });

  const selects = findAll(
    tree,
    (node) => typeof node.type === 'function' && typeof node.props?.searchLabel === 'string',
  );
  assert.equal(selects.length, 1);
  const select = selects[0];
  assert.ok(select);
  assert.match((select.type as { name?: string }).name ?? '', /^SearchableSelect/);
  assert.equal(select.props.label, 'Decision model');
  assert.equal(select.props.value, 'custom/current');
  assert.equal(select.props.placeholder, 'model id');
  assert.equal(select.props.searchLabel, 'Search models');
  assert.equal(select.props.emptyMessage, 'No matching models');
  assert.equal(select.props.clearLabel, 'Clear search');
  assert.equal(select.props.disabled, false);
  const options = select.props.options as Array<{ value: string; label: string }>;
  assert.deepEqual(
    options.map((option) => option.value),
    ['custom/current', 'typesafe/jev', 'chat/model'],
    'the current value stays as an option ahead of the provider list',
  );
  const hint = findAll(tree, (node) => node.props?.['data-model-hint'] === 'info')[0];
  assert.ok(hint);
  assert.equal(hint.props.children, '2 models listed by the provider');

  // Render the select itself with fresh hooks to inspect the native atoms.
  client.harness.reset();
  const selectComponent = select.type as (props: Record<string, unknown>) => TestNode;
  const selectTree = client.harness.render(selectComponent, select.props);
  const menus = findAll(selectTree, (node) => node.type === client.natives.Menu);
  assert.equal(menus.length, 1);
  const menuNode = menus[0];
  assert.ok(menuNode);
  const menu = menuNode.props as Record<string, unknown>;
  assert.equal(menu.open, false);
  assert.equal(menu.selectedId, 'custom/current');
  const items = menu.items as Array<{ id: string }>;
  assert.deepEqual(
    items.map((item) => item.id),
    ['custom/current', 'typesafe/jev', 'chat/model'],
  );
  const search = menu.search as {
    label: string;
    clearLabel: string;
    emptyMessage: string;
    value: string;
    onChange: unknown;
  };
  assert.equal(search.label, 'Search models');
  assert.equal(search.clearLabel, 'Clear search');
  assert.equal(search.emptyMessage, 'No matching models');
  assert.equal(search.value, '');
  assert.equal(typeof search.onChange, 'function');
  const trigger = menu.anchor as TestNode;
  assert.equal(trigger.type, client.natives.Button);
  assert.equal(trigger.props['aria-label'], 'Decision model');
  assert.equal(trigger.props['aria-haspopup'], 'menu');
  assert.equal(trigger.props['aria-expanded'], false);
  assert.equal(trigger.props.children, 'custom/current');
  assert.equal(
    findAll(
      selectTree,
      (node) =>
        typeof node.type === 'string' && ['button', 'select', 'input'].includes(node.type),
    ).length,
    0,
  );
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
  const freeTab = findAll(tree, (node) => node.type === listed.natives.SegmentedTabs)[0];
  assert.ok(freeTab);
  (freeTab.props.onChange as (value: string) => void)('free');
  tree = listed.render({ state });
  const freeSelects = findAll(
    tree,
    (node) => typeof node.type === 'function' && typeof node.props?.searchLabel === 'string',
  );
  assert.equal(freeSelects.length, 1);
  const freeSelect = freeSelects[0];
  assert.ok(freeSelect);
  assert.equal(freeSelect.props.label, 'Consultation model');
  assert.equal(freeSelect.props.value, '');
  assert.deepEqual(freeSelect.props.options, [
    { value: '', label: 'same as the gates' },
    { value: 'typesafe/jev', label: 'typesafe/jev' },
  ]);

  const empty = setup({
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        models: [],
        error: { code: 'no-api-key', message: 'no API key: only the ids the adapter knows are listed' },
      }),
    }),
  });
  t.after(() => empty.restore());
  let emptyTree = empty.render({ state });
  await settle();
  emptyTree = empty.render({ state });
  const emptyTab = findAll(emptyTree, (node) => node.type === empty.natives.SegmentedTabs)[0];
  assert.ok(emptyTab);
  (emptyTab.props.onChange as (value: string) => void)('thresholds');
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

  const freeTabAgain = findAll(emptyTree, (node) => node.type === empty.natives.SegmentedTabs)[0];
  assert.ok(freeTabAgain);
  (freeTabAgain.props.onChange as (value: string) => void)('free');
  emptyTree = empty.render({ state });
  const emptyFreeSelects = findAll(
    emptyTree,
    (node) => typeof node.type === 'function' && typeof node.props?.searchLabel === 'string',
  );
  assert.equal(emptyFreeSelects.length, 1);
  const emptyFreeSelect = emptyFreeSelects[0];
  assert.ok(emptyFreeSelect);
  assert.deepEqual(emptyFreeSelect.props.options, [{ value: '', label: 'same as the gates' }]);
  assert.equal(
    findAll(
      emptyTree,
      (node) =>
        typeof node.type === 'string' && ['button', 'select', 'input'].includes(node.type),
    ).length,
    0,
  );
});

test('malformed model responses surface an error hint instead of a silent fallback', async (t) => {
  const client = setup({
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => {
        throw new Error('bad json');
      },
    }),
  });
  t.after(() => client.restore());
  let tree = client.render({ state: baseState() });
  await settle();
  tree = client.render({ state: baseState() });
  const tab = findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0];
  assert.ok(tab);
  (tab.props.onChange as (value: string) => void)('thresholds');
  tree = client.render({ state: baseState() });
  const hint = findAll(tree, (node) => node.props?.['data-model-hint'] === 'error')[0];
  assert.ok(hint);
  assert.equal(hint.props.children, 'The provider list is unavailable, type an id: invalid response');
});

test('known route model errors are localized and unknown details stay as a suffix', () => {
  const client = loadClient();
  const { modelErrorText } = client.module.helpers;
  /** Translate a key by echoing it with a test prefix-free form. */
  const t = (key: string): string => key;
  assert.equal(modelErrorText({ code: 'no-api-key', message: 'no API key: only the ids the adapter knows are listed' }, t), 'modelsErrorNoKey');
  assert.equal(modelErrorText({ code: 'empty-models', message: 'the provider listed no models; keep the current id or type one' }, t), 'modelsErrorEmpty');
  assert.equal(modelErrorText({ code: 'forbidden', message: 'untrusted origin' }, t), 'modelsErrorForbidden');
  assert.equal(modelErrorText({ code: 'bad-request', message: 'invalid URL' }, t), 'modelsErrorBadRequest');
  assert.equal(modelErrorText({ code: 'not-found', message: 'unknown route' }, t), 'modelsErrorNotFound');
  assert.equal(modelErrorText({ code: 'method-not-allowed', message: 'use GET' }, t), 'modelsErrorMethod');
  assert.equal(modelErrorText({ code: 'provider-no-models', message: 'empty' }, t), 'modelsErrorEmpty');
  assert.equal(modelErrorText('socket hang up', t), 'modelsError: socket hang up');
  assert.equal(modelErrorText({ code: 'provider-error', message: 'boom' }, t), 'modelsError: provider-error: boom');
  assert.equal(modelErrorText({ code: 'upstream', message: 'boom' }, t), 'modelsError: upstream: boom');
  assert.equal(modelErrorText(null, t), '');
});
