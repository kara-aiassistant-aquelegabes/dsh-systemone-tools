/**
 * Injection activity panel of the settings page.
 *
 * Reads the read-only activity route page by page and shows recent filter
 * decisions: rule names, risk grade, measures, block counts and on-demand
 * clipped excerpts in a resizable log viewer. The full page is never stored.
 */
import * as React from 'react';
import { Button, IconRefreshOutlineRegular, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives/client';
import { parseActivityPayload } from './activity-data';
import { renderActivityEvents, renderActivityPagination } from './activity-view';
import { styles } from './styles';
import type { InjectionActivityPayload } from './activity-data';
import type { Translate } from './types';

/** Activity route served by the host. */
export const INJECTION_LOG_URL = '/systemone-tools/injection-log';

export {
  RULE_LABEL_KEYS,
  formatWhen,
  parseActivityPayload,
  ruleLabel,
} from './activity-data';
export type {
  InjectionActivityEvent,
  InjectionActivityExcerpt,
  InjectionActivityPagination,
  InjectionActivityPayload,
  InjectionActivitySummary,
  InjectionRisk,
} from './activity-data';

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
  const [page, setPage] = React.useState(1);
  const [expandedKey, setExpandedKey] = React.useState('');

  React.useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setError('');
    const url = page > 1 ? `${INJECTION_LOG_URL}?page=${page}` : INJECTION_LOG_URL;
    Promise.resolve()
      .then(() => fetch(url, { headers: { accept: 'application/json' } }))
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
  }, [reload, page]);

  /** Move to another page and close any open excerpt from the previous page. */
  function changePage(next: number): void {
    setExpandedKey('');
    setPage(next);
  }

  const refresh = React.createElement(
    Tooltip,
    { label: t('activityRefresh'), side: 'bottom' },
    React.createElement(Button, {
      variant: 'ghost',
      'aria-label': t('activityRefresh'),
      disabled: status === 'loading',
      onClick: () => setReload((current) => current + 1),
      icon: React.createElement(IconRefreshOutlineRegular, { size: 18 }),
    }),
  );
  const header = React.createElement(
    'div',
    { style: styles.activityHeader },
    React.createElement('h3', { style: styles.sectionTitle }, t('activityTitle')),
    React.createElement('div', { style: styles.activityHeaderActions }, refresh),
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
    const eventsView =
      payload.events.length === 0
        ? React.createElement('p', { style: styles.note }, t('activityEmpty'))
        : renderActivityEvents({
            events: payload.events,
            page: payload.pagination.page,
            expandedKey,
            onToggleExcerpt: (key) =>
              setExpandedKey((current) => (current === key ? '' : key)),
            t,
          });
    const pagination = renderActivityPagination({
      pagination: payload.pagination,
      onPage: changePage,
      t,
    });
    body = React.createElement('div', { style: styles.activityBody }, metricRow, eventsView, pagination);
  }

  return React.createElement(
    'section',
    { style: styles.activitySection, 'data-injection-activity': true },
    header,
    hint,
    body,
  );
}
