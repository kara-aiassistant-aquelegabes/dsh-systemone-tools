/**
 * Inline styles of the settings page, built only from theme tokens.
 *
 * Every color goes through a `--dsw-alias-*` token so light and dark themes
 * follow the shell without hardcoded values.
 */
import type * as React from 'react';

/** Shared style map of the row configuration page and its fields. */
export const styles = {
  panel: { color: 'var(--dsw-alias-label-primary)', minWidth: 0 },
  content: { display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 },
  tabs: { minWidth: 0 },
  intro: { margin: '0', color: 'var(--dsw-alias-label-secondary)', fontSize: '13px', lineHeight: 1.5, maxWidth: '62ch' },
  tabpanel: { display: 'flex', flexDirection: 'column', gap: '12px' },
  section: { display: 'flex', flexDirection: 'column', gap: '10px' },
  sectionTitle: {
    margin: '4px 0 0',
    fontSize: '13px',
    fontWeight: 600,
    color: 'var(--dsw-alias-label-primary)',
  },
  field: { display: 'flex', flexDirection: 'column', gap: 4 },
  label: { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' },
  trigger: { width: '100%', justifyContent: 'flex-start', textAlign: 'left' },
  switchRow: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' },
  switchText: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 },
  numberInput: { width: '8em' },
  helper: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)', margin: '0' },
  error: { fontSize: '12px', color: 'var(--dsw-alias-state-error-primary)', margin: '0' },
  modelMeta: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' },
  actions: { display: 'flex', gap: '10px', alignItems: 'center', marginTop: '6px', flexWrap: 'wrap' },
  status: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)' },
  note: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)', margin: '0' },
  activitySection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    marginTop: '10px',
    paddingTop: '14px',
    borderTop: '1px solid var(--dsw-alias-border-l4)',
  },
  activityHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' },
  activityHeaderActions: { display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, flexWrap: 'nowrap' },
  activityBody: { display: 'flex', flexDirection: 'column', gap: '10px' },
  activityMetrics: { display: 'flex', flexWrap: 'wrap', gap: '8px' },
  activityMetric: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: '84px',
    padding: '8px 10px',
    border: '1px solid var(--dsw-alias-border-l4)',
    borderRadius: 'var(--dsw-radius-md)',
    background: 'var(--dsw-alias-bg-layer-1)',
  },
  activityEvents: { display: 'flex', flexDirection: 'column', gap: '8px' },
  activityEvent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    padding: '10px',
    border: '1px solid var(--dsw-alias-border-l4)',
    borderRadius: 'var(--dsw-radius-md)',
    background: 'var(--dsw-alias-bg-layer-1)',
  },
  activityEventHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' },
  activityMeta: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary)', minWidth: 0, wordBreak: 'break-word' },
  activityRules: { fontSize: '13px', color: 'var(--dsw-alias-label-primary)' },
  activityMeasures: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary)' },
  activityExcerptToggle: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' },
  activityExcerpt: { marginTop: '4px', minWidth: 0 },
  activityPagination: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' },
  activityPaginationButtons: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' },
  auditDetail: { display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px', minWidth: 0 },
  auditValue: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary)', margin: '0', whiteSpace: 'pre-line', wordBreak: 'break-word' },
} satisfies Record<string, React.CSSProperties>;
