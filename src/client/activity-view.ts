/**
 * Rendered event rows, excerpt disclosures and pagination of the injection
 * activity panel. Kept as render helpers so the page tests can inspect the
 * complete tree without nested function components hiding their output.
 */
import * as React from 'react';
import { Button, Tag } from '@deepseek-ai/dsh-client-ui-primitives/client';
import { ResizableLog } from './resizable-log';
import { styles } from './styles';
import {
  activityEventKey,
  excerptLogText,
  formatWhen,
  measureLabels,
  riskLabel,
  riskTone,
  ruleLabel,
} from './activity-data';
import type {
  InjectionActivityEvent,
  InjectionActivityPagination,
} from './activity-data';
import type { Translate } from './types';

/** Props of the event list renderer. */
export interface ActivityEventsProps {
  events: readonly InjectionActivityEvent[];
  page: number;
  expandedKey: string;
  onToggleExcerpt: (key: string) => void;
  t: Translate;
}

/**
 * Render one event row with optional excerpt disclosure.
 *
 * @param event - activity event.
 * @param index - row index on the page.
 * @param page - current page number.
 * @param expandedKey - key of the event whose excerpt is open.
 * @param onToggleExcerpt - toggles one excerpt.
 * @param t - translation function.
 * @returns the event row element.
 */
function eventRow(
  event: InjectionActivityEvent,
  index: number,
  page: number,
  expandedKey: string,
  onToggleExcerpt: (key: string) => void,
  t: Translate,
): React.ReactElement {
  const key = activityEventKey(event, index, page);
  const open = expandedKey === key;
  const excerptPanelId = `systemone-excerpt-${page}-${index}`;
  const rules =
    event.rules.length === 0
      ? t('activityNoRule')
      : event.rules.map((ruleId) => ruleLabel(ruleId, t)).join(', ');
  const meta = [formatWhen(event.at), event.tool, ...(event.originHost === null ? [] : [event.originHost])];
  const counts = t('activityCounts')
    .replace('{candidates}', String(event.candidates))
    .replace('{judged}', String(event.judged));

  const children: React.ReactNode[] = [
    React.createElement(
      'div',
      { key: 'header', style: styles.activityEventHeader },
      React.createElement('span', { style: styles.activityMeta }, meta.join(' / ')),
      React.createElement(Tag, { tone: riskTone(event.risk) }, riskLabel(event.risk, t)),
    ),
    React.createElement('div', { key: 'rules', style: styles.activityRules }, `${t('activityRules')}: ${rules}`),
    React.createElement('div', { key: 'measures', style: styles.activityMeasures }, measureLabels(event, t).join(' · ')),
    React.createElement('div', { key: 'counts', style: styles.helper }, counts),
  ];

  if (event.excerpts.length > 0) {
    children.push(
      React.createElement(
        'div',
        { key: 'excerpt-toggle', style: styles.activityExcerptToggle },
        React.createElement(
          Button,
          {
            variant: 'outline',
            size: 'sm',
            'aria-expanded': open,
            ...(open ? { 'aria-controls': excerptPanelId } : {}),
            onClick: () => onToggleExcerpt(key),
          },
          open ? t('activityHideExcerpt') : t('activityViewExcerpt'),
        ),
      ),
    );
  }

  if (open && event.excerpts.length > 0) {
    children.push(
      React.createElement(
        'div',
        {
          key: 'excerpt',
          id: excerptPanelId,
          style: styles.activityExcerpt,
          'data-activity-excerpt': true,
        },
        React.createElement(ResizableLog, {
          text: excerptLogText(event, t),
          label: t('activityExcerptLabel'),
          growLabel: t('activityExcerptGrow'),
          shrinkLabel: t('activityExcerptShrink'),
          initialHeight: 140,
          minHeight: 80,
          maxHeight: 420,
        }),
      ),
    );
  }

  return React.createElement(
    'div',
    { key, style: styles.activityEvent, 'data-activity-event': true },
    children,
  );
}

/**
 * Render the events of the current page.
 *
 * @param props - events, page, expanded key, toggle callback and translator.
 * @returns the event list element.
 */
export function renderActivityEvents(props: ActivityEventsProps): React.ReactElement {
  const { events, page, expandedKey, onToggleExcerpt, t } = props;
  return React.createElement(
    'div',
    { style: styles.activityEvents },
    events.map((event, index) => eventRow(event, index, page, expandedKey, onToggleExcerpt, t)),
  );
}

/** Props of the pagination controls. */
export interface ActivityPaginationProps {
  pagination: InjectionActivityPagination;
  onPage: (page: number) => void;
  t: Translate;
}

/**
 * Render previous and next page controls when more than one page exists.
 *
 * @param props - pagination metadata, page callback and translator.
 * @returns the pagination element, or null on a single page.
 */
export function renderActivityPagination(props: ActivityPaginationProps): React.ReactElement | null {
  const { pagination, onPage, t } = props;
  if (pagination.pages <= 1) return null;
  const pageLabel = t('activityPageOf')
    .replace('{page}', String(pagination.page))
    .replace('{pages}', String(pagination.pages));
  return React.createElement(
    'div',
    { style: styles.activityPagination, 'data-activity-pagination': true },
    React.createElement('span', { style: styles.helper }, pageLabel),
    React.createElement(
      'div',
      { style: styles.activityPaginationButtons },
      React.createElement(
        Button,
        {
          variant: 'outline',
          size: 'sm',
          disabled: pagination.page <= 1,
          onClick: () => onPage(pagination.page - 1),
        },
        t('activityPrevious'),
      ),
      React.createElement(
        Button,
        {
          variant: 'outline',
          size: 'sm',
          disabled: pagination.page >= pagination.pages,
          onClick: () => onPage(pagination.page + 1),
        },
        t('activityNext'),
      ),
    ),
  );
}
