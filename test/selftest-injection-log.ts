/**
 * Checks for the injection activity log reader and its read-only route.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Config } from '../dist/index.js';
import { readInjectionLog } from '../dist/injection-log.js';
import { plain } from '../dist/plain.js';
import { createRouteHandler } from '../dist/route.js';
import type { ConfigShape } from '../src/types.ts';
import type { SelftestEnv } from './selftest-conclusion.ts';
import { callRoute } from './harness.ts';

/**
 * Write one JSONL file in a temporary log directory.
 *
 * @param dir - log directory.
 * @param stem - YYYY-MM-DD file stem.
 * @param lines - raw lines.
 */
function writeLog(dir: string, stem: string, lines: string[]): void {
  fs.writeFileSync(path.join(dir, `${stem}.jsonl`), `${lines.join('\n')}\n`, 'utf8');
}

/**
 * Run the activity log reader and route checks.
 *
 * @param env - shared selftest environment.
 */
export async function runInjectionLogChecks(env: Pick<SelftestEnv, 'failures'>): Promise<void> {
  const { failures } = env;
  const problems: string[] = [];
  /** Record one failed assertion. */
  const check = (name: string, condition: boolean, detail: string): void => {
    if (!condition) problems.push(`${name}: ${detail}`);
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'systemone-injlog-'));
  const now = Date.UTC(2026, 11, 28, 12, 0, 0);
  try {
    const today = [
      JSON.stringify({
        at: '2026-12-28T11:30:00.000Z',
        kind: 'decision',
        tool: 'injection',
        source: 'gate',
        target: 'web_fetch',
        originHost: 'example.test',
        action: 'remove',
        risk: 'high',
        rules: ['sm-ignore-previous'],
        removed: 1,
        noted: 0,
        judged: 1,
        candidates: 2,
        sanitized: false,
        fenced: true,
        truncated: false,
        model: 'typesafe/jev',
        excerpt: 'secret-content-marker',
      }),
      JSON.stringify({
        at: '2026-12-28T10:00:00.000Z',
        kind: 'decision',
        tool: 'injection',
        action: 'remove',
        removed: 2,
        noted: 1,
        judged: 1,
        candidates: 2,
      }),
      JSON.stringify({ at: '2026-12-28T09:00:00.000Z', kind: 'decision', tool: 'toolFit', action: 'suggest' }),
      '{not json',
      '42',
    ];
    const yesterday = [
      JSON.stringify({
        at: '2026-12-27T18:00:00.000Z',
        kind: 'decision',
        tool: 'injection',
        target: 'web_search',
        originHost: 'news.example',
        action: 'note',
        risk: 'medium',
        rules: ['sm-agent-direction'],
        removed: 0,
        noted: 1,
        judged: 1,
        candidates: 1,
        sanitized: false,
        fenced: true,
        truncated: false,
      }),
      JSON.stringify({
        at: '2026-12-27T08:00:00.000Z',
        kind: 'decision',
        tool: 'injection',
        action: 'clean',
        sanitized: true,
        removed: 0,
        noted: 0,
        judged: 0,
        candidates: 0,
      }),
    ];
    writeLog(dir, '2026-12-28', today);
    writeLog(dir, '2026-12-27', yesterday);
    writeLog(dir, '2026-12-20', [
      JSON.stringify({ at: '2026-12-20T12:00:00.000Z', kind: 'decision', tool: 'injection', removed: 9 }),
    ]);

    const payload = readInjectionLog(dir, { now });
    check('payload-enabled', payload.enabled === true && payload.windowDays === 7, `enabled=${String(payload.enabled)} days=${payload.windowDays}`);
    check('payload-events', payload.events.length === 4, `events=${payload.events.length}`);
    check(
      'payload-summary',
      payload.summary.events === 4 &&
        payload.summary.high === 2 &&
        payload.summary.medium === 1 &&
        payload.summary.low === 1 &&
        payload.summary.removed === 3 &&
        payload.summary.noted === 2 &&
        payload.summary.sanitized === 1 &&
        payload.summary.lastAt === '2026-12-28T11:30:00.000Z',
      `summary=${JSON.stringify(payload.summary)}`,
    );
    check(
      'payload-first-event',
      payload.events[0]?.tool === 'web_fetch' &&
        payload.events[0]?.originHost === 'example.test' &&
        payload.events[0]?.risk === 'high' &&
        payload.events[0]?.fenced === true,
      `first=${JSON.stringify(payload.events[0])}`,
    );
    check(
      'payload-legacy-risk',
      payload.events.some(
        (event) => event.at === '2026-12-28T10:00:00.000Z' && event.risk === 'high' && event.tool === 'injection',
      ),
      `events=${JSON.stringify(payload.events)}`,
    );
    check(
      'payload-no-content',
      !JSON.stringify(payload).includes('secret-content-marker') && !JSON.stringify(payload).includes('excerpt'),
      'raw content leaked into the activity payload',
    );

    const disabled = readInjectionLog(dir, { now, enabled: false });
    check(
      'payload-disabled',
      disabled.enabled === false && disabled.events.length === 0 && disabled.summary.events === 0,
      `disabled=${JSON.stringify(disabled)}`,
    );
    const missing = readInjectionLog(path.join(dir, 'does-not-exist'), { now });
    check('payload-missing-dir', missing.events.length === 0 && missing.summary.events === 0, `missing=${JSON.stringify(missing)}`);

    const config = plain(
      Config({
        provider: 'systemone',
        baseURL: 'http://127.0.0.1:1/',
        log: { enabled: true, dir },
      }),
    ) as unknown as ConfigShape;
    const route = createRouteHandler({ configOf: () => config, apiKey: async () => undefined, version: 'selftest' });
    const answer = await callRoute(route, '/systemone-tools/injection-log');
    check(
      'route-answer',
      answer.status === 200 && Array.isArray(answer.body?.events) && (answer.body?.events as unknown[]).length === 4,
      `status=${answer.status} body=${JSON.stringify(answer.body).slice(0, 200)}`,
    );
    const postAnswer = await callRoute(route, '/systemone-tools/injection-log', 'POST');
    check('route-method', postAnswer.status === 405, `status=${postAnswer.status}`);

    const badFile = path.join(dir, 'not-a-directory');
    fs.writeFileSync(badFile, 'x', 'utf8');
    const badConfig = plain(
      Config({
        provider: 'systemone',
        baseURL: 'http://127.0.0.1:1/',
        log: { enabled: true, dir: badFile },
      }),
    ) as unknown as ConfigShape;
    const badRoute = createRouteHandler({ configOf: () => badConfig, apiKey: async () => undefined, version: 'selftest' });
    const badAnswer = await callRoute(badRoute, '/systemone-tools/injection-log');
    const badBody = badAnswer.body as { error?: { code?: unknown } } | undefined;
    check(
      'route-unreadable',
      badAnswer.status === 500 && badBody?.error?.code === 'log-unreadable',
      `status=${badAnswer.status} body=${JSON.stringify(badAnswer.body)}`,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  if (problems.length > 0) failures.push({ name: 'injection-log', problems });
}
