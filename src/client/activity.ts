/**
 * Injection activity panel of the settings page.
 *
 * Reads the read-only activity route and shows recent filter decisions: rule
 * names, risk grade, measures taken and block counts. Page content is never
 * stored or rendered by the host, and this component keeps the same rule.
 */
import * as React from 'react';
import { Button, Tag } from '@deepseek-ai/dsh-client-ui-primitives/client';
import { styles } from './styles';
import type { Translate } from './types';

/** Activity route served by the host. */
export const INJECTION_LOG_URL = '/systemone-tools/injection-log';

/** Risk grade shown by one event. */
export type InjectionRisk = 'high' | 'medium' | 'low' | 'none';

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

/** Payload answered by the activity route. */
export interface InjectionActivityPayload {
  enabled: boolean;
  windowDays: number;
  generatedAt: string;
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
  const rules = Array.isArray(record.rules)
    ? record.rules
        .map((item) => stringAt(item, 64))
        .filter((item): item is string => item !== undefined)
        .slice(0, 20)
    : [];
  const originHost = stringAt(record.originHost, 120) ?? null;
  const model = stringAt(record.model, 80);
  const event: InjectionActivityEvent = {
    at,
    tool,
    originHost,
    risk,
    action: stringAt(record.action, 20) ?? 'clean',
    rules,
    removed: numberAt(record.removed),
    noted: numberAt(record.noted),
    judged: numberAt(record.judged),
    candidates: numberAt(record.candidates),
    sanitized: record.sanitized === true,
    fenced: record.fenced === true,
    truncated: record.truncated === true,
  };
  if (model !== undefined) event.model = model;
  return event;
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
function riskLabel(risk: InjectionRisk, t: Translate): string {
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
function riskTone(risk: InjectionRisk): 'danger' | 'warning' | 'info' | 'neutral' {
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
function measureLabels(event: InjectionActivityEvent, t: Translate): string[] {
  const measures: string[] = [];
  if (event.removed > 0) measures.push(t('activityMeasureRemoved').replace('{n}', String(event.removed)));
  if (event.noted > 0) measures.push(t('activityMeasureNoted').replace('{n}', String(event.noted)));
  if (event.sanitized) measures.push(t('activityMeasureCleaned'));
  if (event.fenced) measures.push(t('activityMeasureFenced'));
  if (event.truncated) measures.push(t('activityMeasureTruncated'));
  if (measures.length === 0) measures.push(t('activityMeasureNone'));
  return measures;
}

/** Props of the injection activity panel. */
export interface InjectionActivityProps {
  t: Translate;
}

/**
 * Render the injection activity section shown in the Gates tab.
 *
 * @param props - translation function.
 * @returns the activity section.
 */
export function InjectionActivity({ t }: InjectionActivityProps): React.ReactElement {
  const [status, setStatus] = React.useState<'loading' | 'ready' | 'error'>('loading');
  const [payload, setPayload] = React.useState<InjectionActivityPayload | undefined>(undefined);
  const [error, setError] = React.useState('');
  const [reload, setReload] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setError('');
    Promise.resolve()
      .then(() => fetch(INJECTION_LOG_URL, { headers: { accept: 'application/json' } }))
      .then(async (response) => {
        const answer = response as { ok?: boolean; status?: number; json?: () => Promise<unknown> };
        if (answer.ok !== true || typeof answer.json !== 'function') {
          throw new Error(`HTTP ${String(answer.status ?? 'error')}`);
        }
        const parsed = parseActivityPayload(await answer.json());
        if (parsed === undefined) throw new Error('invalid response');
        if (!cancelled) {
          setPayload(parsed);
          setStatus('ready');
        }
      })
      .catch((failure: unknown) => {
        if (cancelled) return;
        setError(failure instanceof Error ? failure.message : String(failure));
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [reload]);

  const refresh = React.createElement(
    Button,
    {
      variant: 'outline',
      disabled: status === 'loading',
      onClick: () => setReload((current) => current + 1),
      'aria-label': t('activityRefresh'),
    },
    t('activityRefresh'),
  );
  const header = React.createElement(
    'div',
    { style: styles.activityHeader },
    React.createElement('h3', { style: styles.sectionTitle }, t('activityTitle')),
    refresh,
  );
  const hint = React.createElement('p', { style: styles.helper }, t('activityHint'));

  let body: React.ReactNode;
  if (status === 'loading') {
    body = React.createElement('p', { style: styles.note, role: 'status' }, t('activityLoading'));
  } else if (status === 'error') {
    body = React.createElement(
      'p',
      { style: styles.error, role: 'alert' },
      error === '' ? t('activityError') : `${t('activityError')}: ${error}`,
    );
  } else if (payload === undefined || payload.enabled === false) {
    body = React.createElement('p', { style: styles.note }, t('activityDisabled'));
  } else {
    const metrics = [
      { key: 'events', label: t('activityEvents'), value: payload.summary.events },
      { key: 'high', label: t('activityHigh'), value: payload.summary.high },
      { key: 'medium', label: t('activityMedium'), value: payload.summary.medium },
      { key: 'low', label: t('activityLow'), value: payload.summary.low },
      { key: 'removed', label: t('activityRemoved'), value: payload.summary.removed },
      { key: 'noted', label: t('activityNoted'), value: payload.summary.noted },
      { key: 'cleaned', label: t('activityCleaned'), value: payload.summary.sanitized },
    ];
    const metricRow = React.createElement(
      'div',
      { style: styles.activityMetrics },
      metrics.map((metric) =>
        React.createElement(
          'div',
          { key: metric.key, style: styles.activityMetric, 'data-metric': metric.key },
          React.createElement('span', { style: styles.label }, metric.label),
          React.createElement('strong', null, String(metric.value)),
        ),
      ),
    );
    let eventsView: React.ReactNode;
    if (payload.events.length === 0) {
      eventsView = React.createElement('p', { style: styles.note }, t('activityEmpty'));
    } else {
      eventsView = React.createElement(
        'div',
        { style: styles.activityEvents },
        payload.events.map((event, index) => {
          const rules =
            event.rules.length === 0
              ? t('activityNoRule')
              : event.rules.map((ruleId) => ruleLabel(ruleId, t)).join(', ');
          const meta = [formatWhen(event.at), event.tool, ...(event.originHost === null ? [] : [event.originHost])];
          const counts = t('activityCounts')
            .replace('{candidates}', String(event.candidates))
            .replace('{judged}', String(event.judged));
          return React.createElement(
            'div',
            { key: `${event.at}-${index}`, style: styles.activityEvent, 'data-activity-event': true },
            React.createElement(
              'div',
              { style: styles.activityEventHeader },
              React.createElement('span', { style: styles.activityMeta }, meta.join(' / ')),
              React.createElement(Tag, { tone: riskTone(event.risk) }, riskLabel(event.risk, t)),
            ),
            React.createElement('div', { style: styles.activityRules }, `${t('activityRules')}: ${rules}`),
            React.createElement('div', { style: styles.activityMeasures }, measureLabels(event, t).join(' · ')),
            React.createElement('div', { style: styles.helper }, counts),
          );
        }),
      );
    }
    body = React.createElement('div', { style: styles.activityBody }, metricRow, eventsView);
  }

  return React.createElement(
    'section',
    { style: styles.activitySection, 'data-injection-activity': true },
    header,
    hint,
    body,
  );
}
