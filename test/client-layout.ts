/**
 * Settings page layout, narrow-panel CSS and root attribute checks.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { findAll, setup } from './client-harness.ts';

test('the settings page root is a container with scoped narrow tab styles', async (t) => {
  const client = setup({
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ models: [] }) }),
  });
  t.after(() => client.restore());
  const tree = client.render();

  assert.equal(tree.type, 'div');
  assert.equal(tree.props['data-systemone-config'], true);
  assert.equal(tree.props['data-plugin-settings'], true);
  assert.equal(tree.props['data-systemone-page'], '');

  const styleNode = findAll(tree, (node) => node.type === 'style')[0];
  assert.ok(styleNode, 'page injects its scoped stylesheet once');
  assert.equal(styleNode.props['data-systemone-page-style'], true);
  const css = String(styleNode.props.children);
  assert.match(css, /container:\s*systemone-page \/ inline-size/);
  assert.match(css, /@container systemone-page \(max-width: 640px\)/);
  assert.match(css, /:has\(> \[role="tab"\]:nth-of-type\(3\)\)/);
  assert.match(css, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\) !important/);
  assert.match(css, /:has\(> \[role="tab"\]:nth-of-type\(5\)\)/);
  assert.match(css, /grid-template-columns: repeat\(3, minmax\(0, 1fr\)\) !important/);
  assert.match(css, /span\[aria-hidden="true"\]/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /background:\s*var\(--dsw-alias-bg-layer-3\)/);
  assert.match(css, /border:\s*0\.5px solid var\(--dsw-alias-border-l3\)/);
  assert.match(css, /@media \(pointer: coarse\)/);
  assert.match(css, /padding:\s*14px 12px 32px/);

  const content = findAll(tree, (node) => node.props?.['data-systemone-content'] === '')[0];
  assert.ok(content, 'page has a content wrapper');
  const tabs = findAll(content, (node) => node.props?.['data-systemone-tabs'] === '')[0];
  assert.ok(tabs, 'tabs strip has its own data wrapper');
  assert.equal(tabs.props['data-tab-count'], '5');
  assert.equal(
    findAll(tabs, (node) => node.type === client.natives.SegmentedTabs).length,
    1,
  );
  const panel = findAll(tree, (node) => node.props?.role === 'tabpanel')[0];
  assert.ok(panel);
  assert.equal(panel.props.id, 'systemone-panel-tools');
  assert.equal(panel.props['aria-labelledby'], 'systemone-tab-tools');
});
