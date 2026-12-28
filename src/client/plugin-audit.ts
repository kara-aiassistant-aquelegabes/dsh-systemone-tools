/**
 * Plugin audit panel of the settings page.
 *
 * Reads the read-only audit route and shows one card per installed plugin:
 * verdict, red lines, capabilities, injections, provenance and the bounded
 * file:line evidence behind them. The panel never writes and never installs;
 * `clear` is labelled as nothing detected in this static pass.
 */
import * as React from 'react';
import { Button, IconRefreshOutlineRegular, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives/client';
import { styles } from './styles';
import type { Translate } from './types';

/** Audit route served by the host. */
export const PLUGIN_AUDIT_URL = '/systemone-tools/plugin-audit';

/** Verdict grades shown on each plugin card. */
export type AuditVerdict = 'red' | 'review' | 'clear' | 'unknown';

/** One evidence row of an audit report. */
export interface PluginAuditEvidenceRow {
  readonly capability: string;
  readonly file: string;
  readonly line: number;
  readonly snippet: string;
  readonly rule: string;
}

/** One red line of an audit report. */
export interface PluginAuditRedLine {
  readonly code: string;
  readonly message: string;
}

/** One injection finding of an audit report. */
export interface PluginAuditInjection {
  readonly kind: string;
  readonly detail: string;
  readonly path?: string;
}

/** Audit report of one plugin as the panel consumes it. */
export interface PluginAuditPlugin {
  readonly name: string;
  readonly version: string;
  readonly spec: string;
  readonly verdict: AuditVerdict;
  readonly redLines: readonly PluginAuditRedLine[];
  readonly capabilities: readonly string[];
  readonly injections: readonly PluginAuditInjection[];
  readonly scripts: { readonly install: readonly string[]; readonly prepare: readonly string[] };
  readonly provenance: { readonly repository: string | null; readonly spec: string; readonly pinned: boolean };
  readonly evidence: readonly PluginAuditEvidenceRow[];
  readonly notes: readonly string[];
}

/** One plugin that could not be audited. */
export interface PluginAuditError {
  readonly name: string;
  readonly message: string;
}

/** Profile audit payload returned by the route. */
export interface PluginAuditPayload {
  readonly profile: string;
  readonly dir: string;
  readonly plugins: readonly PluginAuditPlugin[];
  readonly errors: readonly PluginAuditError[];
  readonly truncated: boolean;
}

/** Props of the plugin audit panel. */
export interface PluginAuditProps {
  t: Translate;
}

/**
 * Narrow an unknown value to a record, or undefined.
 *
 * @param value - untrusted payload fragment.
 * @returns the record, or undefined.
 */
function recordAt(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

/**
 * Read a string field from an untrusted record.
 *
 * @param record - the record to read.
 * @param key - field name.
 * @returns the string value, or an empty string.
 */
function stringAt(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === 'string' ? value : '';
}

/**
 * Read a list of strings from an untrusted record field.
 *
 * @param record - the record to read.
 * @param key - field name.
 * @returns the string items only.
 */
function stringsAt(record: Record<string, unknown>, key: string): string[] {
  const value = record[key];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

/**
 * Validate one verdict value from the payload.
 *
 * @param value - untrusted verdict.
 * @returns the typed verdict, or `unknown`.
 */
function verdictAt(value: unknown): AuditVerdict {
  return value === 'red' || value === 'review' || value === 'clear' ? value : 'unknown';
}

/**
 * Validate one plugin report from the payload.
 *
 * @param value - untrusted report.
 * @returns the typed report, or undefined when unusable.
 */
function pluginAt(value: unknown): PluginAuditPlugin | undefined {
  const record = recordAt(value);
  if (record === undefined || typeof record.name !== 'string' || record.name === '') return undefined;
  const redLinesRaw = Array.isArray(record.redLines) ? record.redLines : [];
  const injectionsRaw = Array.isArray(record.injections) ? record.injections : [];
  const evidenceRaw = Array.isArray(record.evidence) ? record.evidence : [];
  const scripts = recordAt(record.scripts) ?? {};
  const provenance = recordAt(record.provenance) ?? {};
  return {
    name: record.name,
    version: stringAt(record, 'version'),
    spec: stringAt(record, 'spec'),
    verdict: verdictAt(record.verdict),
    redLines: redLinesRaw.flatMap((item) => {
      const row = recordAt(item);
      return row === undefined ? [] : [{ code: stringAt(row, 'code'), message: stringAt(row, 'message') }];
    }),
    capabilities: stringsAt(record, 'capabilities'),
    injections: injectionsRaw.flatMap((item) => {
      const row = recordAt(item);
      if (row === undefined) return [];
      const pathValue = typeof row.path === 'string' ? row.path : undefined;
      return [{ kind: stringAt(row, 'kind'), detail: stringAt(row, 'detail'), ...(pathValue === undefined ? {} : { path: pathValue }) }];
    }),
    scripts: { install: stringsAt(scripts, 'install'), prepare: stringsAt(scripts, 'prepare') },
    provenance: {
      repository: typeof provenance.repository === 'string' ? provenance.repository : null,
      spec: stringAt(provenance, 'spec'),
      pinned: provenance.pinned === true,
    },
    evidence: evidenceRaw.flatMap((item) => {
      const row = recordAt(item);
      return row === undefined
        ? []
        : [{
            capability: stringAt(row, 'capability'),
            file: stringAt(row, 'file'),
            line: typeof row.line === 'number' && Number.isFinite(row.line) ? row.line : 0,
            snippet: stringAt(row, 'snippet'),
            rule: stringAt(row, 'rule'),
          }];
    }),
    notes: stringsAt(record, 'notes'),
  };
}

/**
 * Validate the audit route payload.
 *
 * @param raw - untrusted route JSON.
 * @returns the typed payload, or undefined when unusable.
 */
export function parsePluginAuditPayload(raw: unknown): PluginAuditPayload | undefined {
  const record = recordAt(raw);
  if (record === undefined) return undefined;
  const pluginsRaw = Array.isArray(record.plugins) ? record.plugins : [];
  const errorsRaw = Array.isArray(record.errors) ? record.errors : [];
  return {
    profile: stringAt(record, 'profile'),
    dir: stringAt(record, 'dir'),
    plugins: pluginsRaw.flatMap((item) => {
      const plugin = pluginAt(item);
      return plugin === undefined ? [] : [plugin];
    }),
    errors: errorsRaw.flatMap((item) => {
      const row = recordAt(item);
      return row === undefined ? [] : [{ name: stringAt(row, 'name'), message: stringAt(row, 'message') }];
    }),
    truncated: record.truncated === true,
  };
}

/**
 * Localized label of one verdict grade.
 *
 * @param verdict - the grade to label.
 * @param t - translation function.
 * @returns the localized verdict label.
 */
function verdictLabel(verdict: AuditVerdict, t: Translate): string {
  if (verdict === 'red') return t('auditVerdictRed');
  if (verdict === 'review') return t('auditVerdictReview');
  if (verdict === 'clear') return t('auditVerdictClear');
  return t('auditVerdictUnknown');
}

/**
 * Render one labeled detail line of an expanded plugin card.
 *
 * @param label - localized line label.
 * @param value - joined detail text, empty for none.
 * @param t - translation function.
 * @returns the detail block.
 */
function detailLine(label: string, value: string, t: Translate): React.ReactElement {
  return React.createElement(
    'div',
    { style: styles.auditDetail },
    React.createElement('span', { style: styles.label }, label),
    React.createElement('p', { style: styles.auditValue }, value === '' ? t('auditNone') : value),
  );
}

/**
 * Render the expanded detail of one plugin card.
 *
 * @param plugin - the audited plugin.
 * @param t - translation function.
 * @returns the detail block with every finding group.
 */
function pluginDetail(plugin: PluginAuditPlugin, t: Translate): React.ReactElement {
  const redLines = plugin.redLines.map((row) => `${row.code}: ${row.message}`).join('\n');
  const injections = plugin.injections.map((row) => row.detail).join('\n');
  const scripts = [...plugin.scripts.install, ...plugin.scripts.prepare].join(', ');
  const provenance = [
    plugin.provenance.repository ?? '',
    plugin.provenance.pinned ? t('auditPinned') : t('auditUnpinned'),
  ].filter((part) => part !== '').join(' · ');
  const evidence = plugin.evidence
    .map((row) => `${row.file}:${row.line} (${row.capability}) ${row.snippet}`)
    .join('\n');
  const notes = plugin.notes.join('\n');
  return React.createElement(
    'div',
    { style: styles.auditDetail, 'data-audit-detail': plugin.name },
    detailLine(t('auditRedLines'), redLines, t),
    detailLine(t('auditCapabilities'), plugin.capabilities.join(', '), t),
    detailLine(t('auditInjections'), injections, t),
    detailLine(t('auditProvenance'), provenance, t),
    detailLine(t('auditScripts'), scripts, t),
    detailLine(t('auditEvidence'), evidence, t),
    detailLine(t('auditNotes'), notes, t),
  );
}

/**
 * Render the plugin audit section shown in the Plugins tab.
 *
 * @param props - translation function.
 * @returns the audit section.
 */
export function PluginAudit({ t }: PluginAuditProps): React.ReactElement {
  const [status, setStatus] = React.useState<'loading' | 'ready' | 'error'>('loading');
  const [payload, setPayload] = React.useState<PluginAuditPayload | undefined>(undefined);
  const [error, setError] = React.useState('');
  const [reload, setReload] = React.useState(0);
  const [expanded, setExpanded] = React.useState('');

  React.useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setError('');
    Promise.resolve()
      .then(() => fetch(PLUGIN_AUDIT_URL, { headers: { accept: 'application/json' } }))
      .then(async (response) => {
        const answer = response as { ok?: boolean; status?: number; json?: () => Promise<unknown> };
        if (answer.ok !== true || typeof answer.json !== 'function') {
          throw new Error(`HTTP ${String(answer.status ?? 'error')}`);
        }
        const parsed = parsePluginAuditPayload(await answer.json());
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
    Tooltip,
    { label: t('auditRefresh'), side: 'bottom' },
    React.createElement(Button, {
      variant: 'ghost',
      'aria-label': t('auditRefresh'),
      disabled: status === 'loading',
      onClick: () => setReload((current) => current + 1),
      icon: React.createElement(IconRefreshOutlineRegular, { size: 18 }),
    }),
  );
  const header = React.createElement(
    'div',
    { style: styles.activityHeader },
    React.createElement('h3', { style: styles.sectionTitle }, t('auditTitle')),
    React.createElement('div', { style: styles.activityHeaderActions }, refresh),
  );
  const hint = React.createElement('p', { style: styles.helper }, t('auditHint'));

  let body: React.ReactNode;
  if (status === 'loading') {
    body = React.createElement('p', { style: styles.note, role: 'status' }, t('auditLoading'));
  } else if (status === 'error') {
    body = React.createElement(
      'p',
      { style: styles.error, role: 'alert' },
      error === '' ? t('auditError') : `${t('auditError')}: ${error}`,
    );
  } else if (payload === undefined || (payload.plugins.length === 0 && payload.errors.length === 0)) {
    body = React.createElement('p', { style: styles.note }, t('auditEmpty'));
  } else {
    const counts: Array<{ key: string; label: string; value: number }> = [
      { key: 'red', label: verdictLabel('red', t), value: payload.plugins.filter((plugin) => plugin.verdict === 'red').length },
      { key: 'review', label: verdictLabel('review', t), value: payload.plugins.filter((plugin) => plugin.verdict === 'review').length },
      { key: 'clear', label: verdictLabel('clear', t), value: payload.plugins.filter((plugin) => plugin.verdict === 'clear').length },
      { key: 'unknown', label: verdictLabel('unknown', t), value: payload.plugins.filter((plugin) => plugin.verdict === 'unknown').length },
    ];
    const metricRow = React.createElement(
      'div',
      { style: styles.activityMetrics },
      counts.map((metric) => React.createElement(
        'div',
        { key: metric.key, style: styles.activityMetric, 'data-metric': metric.key },
        React.createElement('span', { style: styles.label }, metric.label),
        React.createElement('strong', null, String(metric.value)),
      )),
    );
    const errorLines = payload.errors.map((entry) =>
      React.createElement('p', { key: entry.name, style: styles.error }, `${t('auditErrors')}: ${entry.name}: ${entry.message}`),
    );
    const cards = payload.plugins.map((plugin) => {
      const cardKey = `${plugin.name}@${plugin.spec}`;
      const isOpen = expanded === cardKey;
      return React.createElement(
        'div',
        { key: cardKey, style: styles.activityEvent, 'data-audit-plugin': plugin.name, 'data-audit-verdict': plugin.verdict },
        React.createElement(
          'div',
          { style: styles.activityEventHeader },
          React.createElement(
            'span',
            { style: styles.activityRules },
            plugin.version === '' ? plugin.name : `${plugin.name} ${plugin.version}`,
          ),
          React.createElement('span', { style: styles.activityMeta }, verdictLabel(plugin.verdict, t)),
        ),
        React.createElement('p', { style: styles.activityMeta }, plugin.spec),
        React.createElement(
          'div',
          { style: styles.activityExcerptToggle },
          React.createElement(Button, {
            variant: 'ghost',
            'aria-label': isOpen ? t('auditHide') : t('auditDetails'),
            onClick: () => setExpanded((current) => (current === cardKey ? '' : cardKey)),
          }, isOpen ? t('auditHide') : t('auditDetails')),
        ),
        isOpen ? pluginDetail(plugin, t) : null,
      );
    });
    body = React.createElement(
      'div',
      { style: styles.activityBody },
      metricRow,
      errorLines,
      React.createElement('div', { style: styles.activityEvents }, cards),
    );
  }

  return React.createElement(
    'section',
    { style: styles.activitySection, 'data-plugin-audit': true },
    header,
    hint,
    body,
  );
}
