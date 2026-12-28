/**
 * Normalized view of injection filter decisions for the settings activity
 * panel.
 *
 * The reader opens the daily JSONL audit files under the configured log
 * directory, keeps only `kind: 'decision'` records of the `injection` tool and
 * returns metadata. No page text, excerpt, path or query string is read into
 * the payload.
 */
import fs from 'node:fs';
import path from 'node:path';
import { tunables } from './config-loader.js';
import { ruleSeverity } from './tools/injection-rules.js';
import type { RuleSeverity } from './tools/injection-rules.js';

/** Risk grade shown in the panel. */
export type InjectionRisk = 'high' | 'medium' | 'low' | 'none';

/** One normalized injection decision. */
export interface InjectionLogEvent {
  at: string;
  tool: string;
  originHost: string | null;
  risk: InjectionRisk;
  action: string;
  rules: string[];
  removed: number;
  noted: number;
  judged: number;
  candidates: number;
  sanitized: boolean;
  fenced: boolean;
  truncated: boolean;
  model?: string;
}

/** Aggregate counts over the events loaded from the audit files. */
export interface InjectionLogSummary {
  events: number;
  high: number;
  medium: number;
  low: number;
  removed: number;
  noted: number;
  sanitized: number;
  lastAt: string | null;
}

/** Payload served by the activity route. */
export interface InjectionLogPayload {
  enabled: boolean;
  windowDays: number;
  generatedAt: string;
  summary: InjectionLogSummary;
  events: InjectionLogEvent[];
}

/** Empty aggregate used when logging is off or nothing was recorded. */
function emptySummary(): InjectionLogSummary {
  return { events: 0, high: 0, medium: 0, low: 0, removed: 0, noted: 0, sanitized: 0, lastAt: null };
}

/**
 * Read a bounded tail of one file.
 *
 * @param file - absolute log file path.
 * @param maxBytes - maximum tail size.
 * @returns tail text and whether its first line may be partial.
 */
function readTail(file: string, maxBytes: number): { text: string; droppedHead: boolean } {
  const stat = fs.statSync(file);
  const size = stat.size;
  if (size === 0) return { text: '', droppedHead: false };
  const start = Math.max(0, size - maxBytes);
  const fd = fs.openSync(file, 'r');
  try {
    const buffer = Buffer.alloc(size - start);
    fs.readSync(fd, buffer, 0, buffer.length, start);
    return { text: buffer.toString('utf8'), droppedHead: start > 0 };
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * Read a non-negative integer field with a default.
 *
 * @param value - raw field.
 * @returns safe count.
 */
function countOf(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0;
  return Math.min(1_000_000, Math.floor(value));
}

/**
 * Clip a string field without keeping control characters.
 *
 * @param value - raw field.
 * @param max - maximum length.
 * @returns clean string, or undefined when empty.
 */
function cleanString(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  if (cleaned.length === 0) return undefined;
  return cleaned.slice(0, max);
}

/**
 * Read the raw rule id list.
 *
 * @param value - raw field.
 * @returns unique clipped rule ids.
 */
function rulesOf(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    const id = cleanString(item, 64);
    if (id === undefined || seen.has(id)) continue;
    seen.add(id);
    result.push(id);
    if (result.length >= 20) break;
  }
  return result;
}

/**
 * Derive the risk grade when an older record lacks the explicit field.
 *
 * @param explicit - stored risk value.
 * @param removed - removed paragraph count.
 * @param noted - annotated paragraph count.
 * @param sanitized - whether invisible characters were cleaned.
 * @param rules - rule ids.
 * @returns high, medium, low or none.
 */
function riskOf(
  explicit: unknown,
  removed: number,
  noted: number,
  sanitized: boolean,
  rules: readonly string[],
): InjectionRisk {
  if (explicit === 'high' || explicit === 'medium' || explicit === 'low' || explicit === 'none') {
    return explicit;
  }
  if (removed > 0) return 'high';
  if (noted > 0) return 'medium';
  let severity: RuleSeverity | undefined;
  for (const ruleId of rules) {
    const current = ruleSeverity(ruleId);
    if (current === 'high') return 'high';
    if (current === 'medium') severity = 'medium';
    else if (current === 'low' && severity === undefined) severity = 'low';
  }
  if (severity === 'medium') return 'medium';
  if (severity === 'low' || sanitized) return 'low';
  return 'none';
}

/**
 * Convert one raw audit line into a panel event.
 *
 * @param record - parsed JSON record.
 * @returns normalized event, or undefined for a malformed record.
 */
function normalizeEvent(record: Record<string, unknown>): InjectionLogEvent | undefined {
  const rawAt = record.at;
  if (typeof rawAt !== 'string') return undefined;
  const date = new Date(rawAt);
  if (!Number.isFinite(date.getTime())) return undefined;
  const removed = countOf(record.removed);
  const noted = countOf(record.noted);
  const sanitized = record.sanitized === true;
  const rules = rulesOf(record.rules);
  const action = cleanString(record.action, 20) ?? (removed > 0 ? 'remove' : noted > 0 ? 'note' : 'clean');
  const originHost = cleanString(record.originHost, 120) ?? null;
  const rawModel = cleanString(record.model, 80);
  const event: InjectionLogEvent = {
    at: date.toISOString(),
    tool: cleanString(record.target, 60) ?? 'injection',
    originHost,
    risk: riskOf(record.risk, removed, noted, sanitized, rules),
    action,
    rules,
    removed,
    noted,
    judged: countOf(record.judged),
    candidates: countOf(record.candidates),
    sanitized,
    fenced: record.fenced === true,
    truncated: record.truncated === true,
  };
  if (rawModel !== undefined) event.model = rawModel;
  return event;
}

/**
 * Compute aggregate counts over the loaded events.
 *
 * @param events - normalized events, newest first.
 * @returns summary counts.
 */
function summarize(events: readonly InjectionLogEvent[]): InjectionLogSummary {
  const summary = emptySummary();
  summary.events = events.length;
  for (const event of events) {
    if (event.risk === 'high') summary.high += 1;
    else if (event.risk === 'medium') summary.medium += 1;
    else if (event.risk === 'low') summary.low += 1;
    summary.removed += event.removed;
    summary.noted += event.noted;
    if (event.sanitized) summary.sanitized += 1;
    if (summary.lastAt === null || event.at > summary.lastAt) summary.lastAt = event.at;
  }
  return summary;
}

/**
 * Build the UTC date stems of the last windowDays days, newest first.
 *
 * @param now - current timestamp in milliseconds.
 * @param windowDays - number of days to include.
 * @returns YYYY-MM-DD stems.
 */
function dayStems(now: number, windowDays: number): string[] {
  const stems: string[] = [];
  const base = new Date(now);
  base.setUTCHours(0, 0, 0, 0);
  for (let offset = 0; offset < windowDays; offset += 1) {
    stems.push(new Date(base.getTime() - offset * 86_400_000).toISOString().slice(0, 10));
  }
  return stems;
}

/**
 * Read and normalize recent injection decisions from the audit log directory.
 *
 * @param dir - log directory.
 * @param options - logging switch and clock override.
 * @returns payload with summary and recent events.
 */
export function readInjectionLog(
  dir: string,
  options: { enabled?: boolean; now?: number } = {},
): InjectionLogPayload {
  const now = options.now ?? Date.now();
  const limits = tunables.injectionLog;
  const generatedAt = new Date(now).toISOString();
  if (options.enabled === false) {
    return { enabled: false, windowDays: limits.windowDays, generatedAt, summary: emptySummary(), events: [] };
  }

  const collected: InjectionLogEvent[] = [];
  for (const stem of dayStems(now, limits.windowDays)) {
    if (collected.length >= limits.maxEvents) break;
    const file = path.join(dir, `${stem}.jsonl`);
    let tail: { text: string; droppedHead: boolean };
    try {
      tail = readTail(file, limits.maxBytesPerFile);
    } catch (error) {
      const code = error !== null && typeof error === 'object' ? (error as NodeJS.ErrnoException).code : undefined;
      if (code === 'ENOENT') continue;
      throw error;
    }
    const lines = tail.text.split('\n');
    if (tail.droppedHead) lines.shift();
    for (let index = lines.length - 1; index >= 0 && collected.length < limits.maxEvents; index -= 1) {
      const line = (lines[index] ?? '').trim();
      if (line.length === 0) continue;
      let parsed: unknown;
      try {
        parsed = JSON.parse(line) as unknown;
      } catch {
        continue;
      }
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
      const record = parsed as Record<string, unknown>;
      if (record.kind !== 'decision' || record.tool !== 'injection') continue;
      const event = normalizeEvent(record);
      if (event !== undefined) collected.push(event);
    }
  }

  collected.sort((left, right) => right.at.localeCompare(left.at));
  const summary = summarize(collected);
  return {
    enabled: true,
    windowDays: limits.windowDays,
    generatedAt,
    summary,
    events: collected.slice(0, limits.maxReturned),
  };
}
