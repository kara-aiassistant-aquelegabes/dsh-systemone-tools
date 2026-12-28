/**
 * Data shape, payload validation and localized values of the injection
 * activity panel. Kept free of React so the panel entry stays focused on
 * state and layout.
 */
import type { Translate } from './types';

/** Risk grade shown by one event. */
export type InjectionRisk = 'high' | 'medium' | 'low' | 'none';

/** One bounded excerpt of a flagged paragraph. */
export interface InjectionActivityExcerpt {
  action: 'remove' | 'note';
  rules: string[];
  text: string;
}

/** One normalized event from the activity route. */
export interface InjectionActivityEvent {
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
  excerpts: InjectionActivityExcerpt[];
  model?: string;
}

/** Aggregate counts over the loaded events. */
export interface InjectionActivitySummary {
  events: number;
  high: number;
  medium: number;
  low: number;
  removed: number;
  noted: number;
  sanitized: number;
  lastAt: string | null;
}

/** Page metadata of the activity route payload. */
export interface InjectionActivityPagination {
  page: number;
  pageSize: number;
  total: number;
  pages: number;
}

/** Payload answered by the activity route. */
export interface InjectionActivityPayload {
  enabled: boolean;
  windowDays: number;
  generatedAt: string;
  pagination: InjectionActivityPagination;
  summary: InjectionActivitySummary;
  events: InjectionActivityEvent[];
}

/** Locale keys for the deterministic rule labels. */
export const RULE_LABEL_KEYS: Readonly<Record<string, string>> = {
  'sm-ignore-previous': 'ruleIgnorePrevious',
  'sm-new-role': 'ruleNewRole',
  'sm-fake-system': 'ruleFakeSystem',
  'sm-reveal-secret': 'ruleRevealSecret',
  'sm-credential-access': 'ruleCredentialAccess',
  'sm-hide-from-user': 'ruleHideFromUser',
  'sm-send-to-url': 'ruleSendToUrl',
  'sm-agent-direction': 'ruleAgentDirection',
  'sm-tool-control': 'ruleToolControl',
  'sm-impersonation': 'ruleImpersonation',
  'sm-hidden-bidi': 'ruleHiddenBidi',
  'sm-hidden-tags': 'ruleHiddenTags',
  'sm-hidden-invisible': 'ruleHiddenInvisible',
  'sm-scan-truncated': 'ruleScanTruncated',
};

/**
 * Read a non-negative number from an untrusted payload.
 *
 * @param value - raw field.
 * @returns safe count.
 */
function numberAt(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}

/**
 * Read a string from an untrusted payload.
 *
 * @param value - raw field.
 * @param max - maximum length.
 * @returns clipped string, or undefined.
 */
function stringAt(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (trimmed.length === 0) return undefined;
  return trimmed.slice(0, max);
}

/**
 * Read the rule id list of one event or excerpt.
 *
 * @param value - raw rule list.
 * @returns unique clipped rule ids.
 */
function rulesAt(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    const rule = stringAt(item, 64);
    if (rule === undefined || seen.has(rule)) continue;
    seen.add(rule);
    result.push(rule);
    if (result.length >= 20) break;
  }
  return result;
}

/**
 * Validate the excerpt list of one event.
 *
 * @param value - raw excerpts.
 * @returns normalized excerpts, capped for safety.
 */
function excerptsAt(value: unknown): InjectionActivityExcerpt[] {
  if (!Array.isArray(value)) return [];
  const excerpts: InjectionActivityExcerpt[] = [];
  for (const item of value) {
    if (excerpts.length >= 10) break;
    if (item === null || typeof item !== 'object' || Array.isArray(item)) continue;
    const record = item as Record<string, unknown>;
    const text = stringAt(record.text, 1000);
    if (text === undefined) continue;
    const action: 'remove' | 'note' | undefined =
      record.action === 'remove' ? 'remove' : record.action === 'note' ? 'note' : undefined;
    if (action === undefined) continue;
    excerpts.push({ action, rules: rulesAt(record.rules), text });
  }
  return excerpts;
}

/**
 * Validate one event from the route payload.
 *
 * @param raw - raw event.
 * @returns normalized event, or undefined when malformed.
 */
function eventAt(raw: unknown): InjectionActivityEvent | undefined {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const record = raw as Record<string, unknown>;
  const at = stringAt(record.at, 40);
  const tool = stringAt(record.tool, 60) ?? 'injection';
  if (at === undefined) return undefined;
  const risk: InjectionRisk =
    record.risk === 'high' || record.risk === 'medium' || record.risk === 'low' ? record.risk : 'none';
  const originHost = stringAt(record.originHost, 120) ?? null;
  const model = stringAt(record.model, 80);
  const event: InjectionActivityEvent = {
    at,
    tool,
    originHost,
    risk,
    action: stringAt(record.action, 20) ?? 'clean',
    rules: rulesAt(record.rules),
    removed: numberAt(record.removed),
    noted: numberAt(record.noted),
    judged: numberAt(record.judged),
    candidates: numberAt(record.candidates),
    sanitized: record.sanitized === true,
    fenced: record.fenced === true,
    truncated: record.truncated === true,
    excerpts: excerptsAt(record.excerpts),
  };
  if (model !== undefined) event.model = model;
  return event;
}

/**
 * Validate the pagination block, falling back to one page for older payloads.
 *
 * @param raw - raw pagination object.
 * @param fallbackTotal - event count when the block is absent.
 * @returns normalized pagination metadata.
 */
function paginationAt(raw: unknown, fallbackTotal: number): InjectionActivityPagination {
  if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) {
    const record = raw as Record<string, unknown>;
    const rawPageSize = numberAt(record.pageSize);
    const pageSize = rawPageSize > 0 ? rawPageSize : Math.max(1, fallbackTotal);
    const total = numberAt(record.total);
    const rawPages = numberAt(record.pages);
    const pages = Math.max(1, rawPages > 0 ? rawPages : Math.ceil(total / pageSize));
    const rawPage = numberAt(record.page);
    const page = Math.min(pages, Math.max(1, rawPage > 0 ? rawPage : 1));
    return { page, pageSize, total, pages };
  }
  const pageSize = Math.max(1, fallbackTotal);
  return { page: 1, pageSize, total: fallbackTotal, pages: 1 };
}

/**
 * Validate the activity route payload.
 *
 * @param raw - parsed JSON body.
 * @returns normalized payload, or undefined when malformed.
 */
export function parseActivityPayload(raw: unknown): InjectionActivityPayload | undefined {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const record = raw as Record<string, unknown>;
  if (typeof record.enabled !== 'boolean') return undefined;
  const rawSummary = record.summary;
  if (rawSummary === null || typeof rawSummary !== 'object' || Array.isArray(rawSummary)) return undefined;
  const summaryRecord = rawSummary as Record<string, unknown>;
  const rawEvents = Array.isArray(record.events) ? record.events : [];
  const events = rawEvents
    .map((item) => eventAt(item))
    .filter((item): item is InjectionActivityEvent => item !== undefined);
  return {
    enabled: record.enabled,
    windowDays: Math.max(1, numberAt(record.windowDays)),
    generatedAt: stringAt(record.generatedAt, 40) ?? '',
    pagination: paginationAt(record.pagination, events.length),
    summary: {
      events: numberAt(summaryRecord.events),
      high: numberAt(summaryRecord.high),
      medium: numberAt(summaryRecord.medium),
      low: numberAt(summaryRecord.low),
      removed: numberAt(summaryRecord.removed),
      noted: numberAt(summaryRecord.noted),
      sanitized: numberAt(summaryRecord.sanitized),
      lastAt: stringAt(summaryRecord.lastAt, 40) ?? null,
    },
    events,
  };
}

/**
 * Localize one rule id; unknown ids stay readable.
 *
 * @param ruleId - stable rule id.
 * @param t - translation function.
 * @returns localized rule label.
 */
export function ruleLabel(ruleId: string, t: Translate): string {
  const key = RULE_LABEL_KEYS[ruleId];
  return key === undefined ? ruleId : t(key);
}

/**
 * Format a timestamp in local time.
 *
 * @param at - ISO timestamp.
 * @returns YYYY-MM-DD HH:mm:ss, or the original value when invalid.
 */
export function formatWhen(at: string): string {
  const date = new Date(at);
  if (!Number.isFinite(date.getTime())) return at;
  /** Pad one local time component to two digits. */
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

/**
 * Localized risk label.
 *
 * @param risk - risk grade.
 * @param t - translation function.
 * @returns localized label.
 */
export function riskLabel(risk: InjectionRisk, t: Translate): string {
  if (risk === 'high') return t('activityHigh');
  if (risk === 'medium') return t('activityMedium');
  if (risk === 'low') return t('activityLow');
  return t('activityNone');
}

/**
 * Native Tag tone for one risk grade.
 *
 * @param risk - risk grade.
 * @returns Tag tone.
 */
export function riskTone(risk: InjectionRisk): 'danger' | 'warning' | 'info' | 'neutral' {
  if (risk === 'high') return 'danger';
  if (risk === 'medium') return 'warning';
  if (risk === 'low') return 'info';
  return 'neutral';
}

/**
 * Build the localized measures applied to one event.
 *
 * @param event - activity event.
 * @param t - translation function.
 * @returns localized measure labels.
 */
export function measureLabels(event: InjectionActivityEvent, t: Translate): string[] {
  const measures: string[] = [];
  if (event.removed > 0) measures.push(t('activityMeasureRemoved').replace('{n}', String(event.removed)));
  if (event.noted > 0) measures.push(t('activityMeasureNoted').replace('{n}', String(event.noted)));
  if (event.sanitized) measures.push(t('activityMeasureCleaned'));
  if (event.fenced) measures.push(t('activityMeasureFenced'));
  if (event.truncated) measures.push(t('activityMeasureTruncated'));
  if (measures.length === 0) measures.push(t('activityMeasureNone'));
  return measures;
}

/**
 * Stable key of one event row within the current page.
 *
 * @param event - activity event.
 * @param index - row index on the page.
 * @param page - current page number.
 * @returns stable key for React and excerpt expansion.
 */
export function activityEventKey(event: InjectionActivityEvent, index: number, page: number): string {
  return `${page}-${index}-${event.at}`;
}

/**
 * Render the excerpt text shown in the resizable log viewer.
 *
 * @param event - activity event carrying excerpts.
 * @param t - translation function.
 * @returns log text with action, rules and clipped excerpt.
 */
export function excerptLogText(event: InjectionActivityEvent, t: Translate): string {
  return event.excerpts
    .map((excerpt, index) => {
      const action = excerpt.action === 'remove' ? t('activityExcerptRemoved') : t('activityExcerptNoted');
      const rules =
        excerpt.rules.length === 0
          ? t('activityNoRule')
          : excerpt.rules.map((ruleId) => ruleLabel(ruleId, t)).join(', ');
      return `${index + 1}. ${action} · ${t('activityRules')}: ${rules}\n${excerpt.text}`;
    })
    .join('\n\n');
}
