/**
 * Pagination checks for the Injection activity event list.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { findAll, settle, setup } from './client-harness.ts';
import { buttonByText, pagedPayload, refreshButton } from './client-activity-fixtures.ts';

test('the activity panel paginates risk events and keeps the page across refresh', async (t) => {
  const urls: string[] = [];
  const client = setup({
    fetchImpl: async (input) => {
      const url = String(input);
      urls.push(url);
      const match = /\?page=(\d+)$/.exec(url);
      const page = match === null ? 1 : Number(match[1]);
      return { ok: true, status: 200, json: async () => pagedPayload(page) };
    },
  });
  t.after(() => client.restore());
  const component = client.module.helpers.InjectionActivity;
  client.harness.render(component, { t: client.t });
  await settle();
  let tree = client.harness.render(component, { t: client.t });
  assert.deepEqual(urls, ['/systemone-tools/injection-log']);
  assert.equal(findAll(tree, (node) => node.props?.['data-activity-pagination'] === true).length, 1);
  assert.match(JSON.stringify(tree), /Page 1 of 3/);
  let previous = buttonByText(tree, client.natives.Button, 'Previous');
  let next = buttonByText(tree, client.natives.Button, 'Next');
  assert.equal(previous.props.disabled, true);
  assert.equal(next.props.disabled, false);

  (next.props.onClick as () => void)();
  tree = client.harness.render(component, { t: client.t });
  await settle();
  tree = client.harness.render(component, { t: client.t });
  assert.equal(urls[1], '/systemone-tools/injection-log?page=2');
  assert.match(JSON.stringify(tree), /Page 2 of 3/);
  previous = buttonByText(tree, client.natives.Button, 'Previous');
  next = buttonByText(tree, client.natives.Button, 'Next');
  assert.equal(previous.props.disabled, false);
  assert.equal(next.props.disabled, false);

  (next.props.onClick as () => void)();
  tree = client.harness.render(component, { t: client.t });
  await settle();
  tree = client.harness.render(component, { t: client.t });
  assert.equal(urls[2], '/systemone-tools/injection-log?page=3');
  assert.match(JSON.stringify(tree), /Page 3 of 3/);
  previous = buttonByText(tree, client.natives.Button, 'Previous');
  next = buttonByText(tree, client.natives.Button, 'Next');
  assert.equal(previous.props.disabled, false);
  assert.equal(next.props.disabled, true);

  (previous.props.onClick as () => void)();
  tree = client.harness.render(component, { t: client.t });
  await settle();
  tree = client.harness.render(component, { t: client.t });
  assert.equal(urls[3], '/systemone-tools/injection-log?page=2');
  (refreshButton(tree, client.natives.Button).props.onClick as () => void)();
  client.harness.render(component, { t: client.t });
  await settle();
  tree = client.harness.render(component, { t: client.t });
  assert.equal(urls[4], '/systemone-tools/injection-log?page=2');
  assert.match(JSON.stringify(tree), /Page 2 of 3/);
});
