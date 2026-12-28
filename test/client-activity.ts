/**
 * Injection activity panel checks: summary metrics, events, risk tags,
 * localized rules, measures, states and placement in the Gates tab.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { findAll, settle, setup } from './client-harness.ts';

/** Build one route payload with three events. */
function activityPayload() {
  return {
    enabled: true,
    windowDays: 7,
    generatedAt: '2026-12-28T12:00:00.000Z',
    summary: {
      events: 3,
      high: 1,
      medium: 1,
      low: 1,
      removed: 1,
      noted: 1,
      sanitized: 1,
      lastAt: '2026-12-28T11:30:00.000Z',
    },
    events: [
      {
        at: '2026-12-28T11:30:00.000Z',
        tool: 'web_fetch',
        originHost: 'example.test',
        risk: 'high',
        action: 'remove',
        rules: ['sm-ignore-previous'],
        removed: 1,
        noted: 0,
        judged: 1,
        candidates: 2,
        sanitized: false,
        fenced: true,
        truncated: false,
        excerpt: 'never-render-this',
      },
      {
        at: '2026-12-27T18:00:00.000Z',
        tool: 'web_search',
        originHost: 'news.example',
        risk: 'medium',
        action: 'note',
        rules: ['sm-agent-direction'],
        removed: 0,
        noted: 1,
        judged: 1,
        candidates: 1,
        sanitized: false,
        fenced: true,
        truncated: false,
      },
      {
        at: '2026-12-27T08:00:00.000Z',
        tool: 'web_fetch',
        originHost: null,
        risk: 'low',
        action: 'clean',
        rules: ['sm-hidden-invisible'],
        removed: 0,
        noted: 0,
        judged: 0,
        candidates: 0,
        sanitized: true,
        fenced: true,
        truncated: false,
      },
    ],
  };
}

test('the activity panel shows summary, risk tags, rules and measures', async (t) => {
  const urls: string[] = [];
  const client = setup({
    fetchImpl: async (input) => {
      urls.push(String(input));
      return { ok: true, status: 200, json: async () => activityPayload() };
    },
  });
  t.after(() => client.restore());

  const component = client.module.helpers.InjectionActivity;
  client.harness.render(component, { t: client.t });
  await settle();
  const tree = client.harness.render(component, { t: client.t });

  assert.deepEqual(urls, ['/systemone-tools/injection-log']);
  const heading = findAll(tree, (node) => node.type === 'h3');
  assert.equal(heading[0]?.props.children, 'Injection activity');
  const refresh = findAll(tree, (node) => node.type === client.natives.Button);
  assert.equal(refresh[0]?.props.children, 'Refresh');
  assert.equal(refresh[0]?.props.disabled, false);

  const metrics = findAll(tree, (node) => typeof node.props?.['data-metric'] === 'string');
  assert.deepEqual(
    metrics.map((node) => node.props['data-metric']),
    ['events', 'high', 'medium', 'low', 'removed', 'noted', 'cleaned'],
  );
  const metricText = JSON.stringify(metrics);
  assert.match(metricText, /"Recorded decisions"/);
  assert.match(metricText, /"3"/);
  assert.match(metricText, /"High risk"/);
  assert.match(metricText, /"Blocks removed"/);

  const events = findAll(tree, (node) => node.props?.['data-activity-event'] === true);
  assert.equal(events.length, 3);
  const serialized = JSON.stringify(tree);
  assert.match(serialized, /Ignore previous instructions/);
  assert.match(serialized, /Agent direction/);
  assert.match(serialized, /Hidden characters/);
  assert.match(serialized, /Removed blocks: 1/);
  assert.match(serialized, /Annotated blocks: 1/);
  assert.match(serialized, /Cleaned invisible characters/);
  assert.match(serialized, /Fenced as external content/);
  assert.match(serialized, /example\.test/);
  assert.match(serialized, /Examined blocks: 2; judged by model: 1/);
  assert.doesNotMatch(serialized, /never-render-this/);

  const tags = findAll(tree, (node) => node.type === client.natives.Tag);
  assert.deepEqual(
    tags.map((node) => [node.props.tone, node.props.children]),
    [
      ['danger', 'High risk'],
      ['warning', 'Medium risk'],
      ['info', 'Low risk'],
    ],
  );
});

test('the activity panel shows empty, disabled and error states and retries on refresh', async (t) => {
  let calls = 0;
  let mode: 'empty' | 'disabled' | 'error' | 'ready' = 'empty';
  const client = setup({
    fetchImpl: async () => {
      calls += 1;
      if (mode === 'error') return { ok: false, status: 503, json: async () => ({}) };
      if (mode === 'disabled') {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            enabled: false,
            windowDays: 7,
            generatedAt: '',
            summary: { events: 0, high: 0, medium: 0, low: 0, removed: 0, noted: 0, sanitized: 0, lastAt: null },
            events: [],
          }),
        };
      }
      if (mode === 'ready') return { ok: true, status: 200, json: async () => activityPayload() };
      return {
        ok: true,
        status: 200,
        json: async () => ({
          enabled: true,
          windowDays: 7,
          generatedAt: '',
          summary: { events: 0, high: 0, medium: 0, low: 0, removed: 0, noted: 0, sanitized: 0, lastAt: null },
          events: [],
        }),
      };
    },
  });
  t.after(() => client.restore());
  const component = client.module.helpers.InjectionActivity;

  client.harness.render(component, { t: client.t });
  await settle();
  let tree = client.harness.render(component, { t: client.t });
  assert.match(JSON.stringify(tree), /No injection decisions recorded yet/);

  mode = 'disabled';
  const disabledRefresh = findAll(tree, (node) => node.type === client.natives.Button)[0];
  assert.ok(disabledRefresh);
  (disabledRefresh.props.onClick as () => void)();
  client.harness.render(component, { t: client.t });
  await settle();
  tree = client.harness.render(component, { t: client.t });
  assert.match(JSON.stringify(tree), /Injection activity logging is disabled in the profile/);

  mode = 'error';
  const errorRefresh = findAll(tree, (node) => node.type === client.natives.Button)[0];
  assert.ok(errorRefresh);
  (errorRefresh.props.onClick as () => void)();
  client.harness.render(component, { t: client.t });
  await settle();
  tree = client.harness.render(component, { t: client.t });
  const alerts = findAll(tree, (node) => node.props?.role === 'alert');
  assert.equal(alerts.length, 1);
  assert.match(String(alerts[0]?.props.children), /Could not load injection activity: HTTP 503/);

  mode = 'ready';
  const retry = findAll(tree, (node) => node.type === client.natives.Button)[0];
  assert.ok(retry);
  (retry.props.onClick as () => void)();
  client.harness.render(component, { t: client.t });
  await settle();
  tree = client.harness.render(component, { t: client.t });
  assert.match(JSON.stringify(tree), /Ignore previous instructions/);
  assert.equal(calls, 4);
});

test('the Gates tab renders the activity panel and the summary view does not', async (t) => {
  const client = setup({
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ models: [] }) }),
  });
  t.after(() => client.restore());

  const activity = client.module.helpers.InjectionActivity;
  let tree = client.render();
  assert.equal(findAll(tree, (node) => node.type === activity).length, 0);
  const tabs = findAll(tree, (node) => node.type === client.natives.SegmentedTabs)[0];
  assert.ok(tabs);
  (tabs.props.onChange as (value: string) => void)('gates');
  tree = client.render();
  const panels = findAll(tree, (node) => node.type === activity);
  assert.equal(panels.length, 1);
  assert.equal(typeof panels[0]?.props.t, 'function');

  const summary = client.render({ view: 'summary' });
  assert.equal(findAll(summary, (node) => node.type === activity).length, 0);
});
