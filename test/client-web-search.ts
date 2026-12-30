/**
 * Web search provider switch checks.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { findAll, settle, setup } from './client-harness.ts';

/** Built-in provider switches and the config paths they write. */
const PROVIDERS = [
  { label: 'Tavily web search provider', path: ['webSearch', 'providers', 'systemone-tavily', 'enabled'] },
  { label: 'Exa web search provider', path: ['webSearch', 'providers', 'systemone-exa', 'enabled'] },
];

for (const provider of PROVIDERS) {
  test(`${provider.label} saves its exact provider path`, async (t) => {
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
    const tabs = findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0];
    assert.ok(tabs);
    (tabs.props.onChange as (value: string) => void)('gates');
    tree = client.render({ mutate });

    const switches = findAll(tree, (node) => node.type === client.natives.Switch);
    const toggle = switches.find((node) => node.props.label === provider.label);
    assert.ok(toggle, `missing switch ${provider.label}`);
    assert.equal(toggle.props.checked, false, `${provider.label} defaults off`);
    assert.equal(toggle.props.disabled, false);
    (toggle.props.onChange as (next: boolean) => void)(true);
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
    assert.deepEqual(calls[0].ops, [{ op: 'set', path: provider.path, value: true }]);
  });
}
