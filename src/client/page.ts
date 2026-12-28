/**
 * Row configuration page of the System One tools.
 *
 * Keeps the draft, status and active tab in one parent component so switching
 * tabs unmounts only the panel content and never discards unsaved edits.
 */
import * as React from 'react';
import { Button, SegmentedTabs } from '@deepseek-ai/dsh-client-ui-primitives/client';
import { InjectionActivity } from './activity';
import { PluginAudit } from './plugin-audit';
import { renderBooleanField, renderModelField, renderNumberField, useModels } from './fields';
import {
  CATEGORY_GATES,
  CATEGORY_PLUGINS,
  CATEGORY_TOOLS,
  FIELDS,
  SECTIONS,
  TABS,
  collectChanges,
  readDraft,
} from './schema';
import { PAGE_STYLES } from './page-styles';
import { styles } from './styles';
import type { FieldDefinition } from './schema';
import type { Draft, FieldOperation, RowConfigProps } from './types';

/** Status line state of the page. */
type SaveStatus = 'idle' | 'saving' | 'saved' | 'refused' | 'failed';

/**
 * Render the row configuration page.
 *
 * @param props - slot view, form model and translation function.
 * @returns summary text or the tabbed form.
 */
export function RowConfigPage(props: RowConfigProps): React.ReactElement {
  const { view, form, t } = props;
  const state = form?.state;
  const [draft, setDraft] = React.useState<Draft>(() => readDraft(state));
  const [status, setStatus] = React.useState<SaveStatus>('idle');
  const [failureDetail, setFailureDetail] = React.useState('');
  const [activeTab, setActiveTab] = React.useState(TABS[0]?.value ?? CATEGORY_TOOLS);
  const { models, load: loadModels } = useModels();

  const revision = state?.revision;
  React.useEffect(() => {
    setDraft(readDraft(state));
    setStatus('idle');
    setFailureDetail('');
  }, [revision]);

  if (view === 'summary') return React.createElement('span', null, t('summary'));
  if (form === undefined) return React.createElement('p', { style: styles.note }, t('unavailable'));
  const activeForm = form;

  const editable = state?.writable === true && status !== 'saving';
  const pending = collectChanges(draft, state);

  /** Update one draft field and clear the previous save status. */
  function setField(key: string, value: boolean | string): void {
    setDraft((current) => ({ ...current, [key]: value }));
    setStatus('idle');
    setFailureDetail('');
  }

  /** Submit one mutation and keep the failure detail when it rejects. */
  function runMutation(ops: FieldOperation[]): void {
    setStatus('saving');
    setFailureDetail('');
    Promise.resolve()
      .then(() => activeForm.mutate(ops, state?.revision))
      .then(
        (accepted) => {
          setStatus(accepted === false ? 'refused' : 'saved');
        },
        (error: unknown) => {
          setFailureDetail(error instanceof Error ? error.message : String(error));
          setStatus('failed');
        },
      );
  }

  /** Save every field whose draft differs from the Host snapshot. */
  function save(): void {
    const ops = collectChanges(draft, state);
    if (ops.length === 0) return;
    runMutation(ops);
  }

  /** Remove every override written by the form so schema defaults apply. */
  function reset(): void {
    runMutation(FIELDS.map((field) => ({ op: 'unset', path: field.path })));
  }

  /** Render one field descriptor through its matching control. */
  function renderField(field: FieldDefinition): React.ReactElement {
    const id = `systemone-${field.key}`;
    if (field.kind === 'model') {
      const current = draft[field.key];
      return renderModelField({
        field,
        id,
        current: typeof current === 'string' ? current : '',
        editable,
        models,
        t,
        onFieldChange: setField,
        onReload: () => loadModels(true),
      });
    }
    if (field.kind === 'boolean') {
      const checked = draft[field.key] === true;
      const parents =
        field.dependsOn === undefined
          ? []
          : typeof field.dependsOn === 'string'
            ? [field.dependsOn]
            : [...field.dependsOn];
      const disabledByParent = parents.some((key) => draft[key] === false);
      return renderBooleanField({
        field,
        id,
        checked,
        editable,
        disabledByParent,
        t,
        onCheckedChange: setField,
      });
    }
    const value = draft[field.key];
    return renderNumberField({
      field,
      id,
      value: typeof value === 'string' ? value : '',
      editable,
      t,
      onValueChange: setField,
    });
  }

  const tabItems = TABS.map((tab) => ({
    value: tab.value,
    label: t(tab.labelKey),
    id: tab.id,
    panelId: tab.panelId,
  }));
  const activeTabDef = TABS.find((tab) => tab.value === activeTab) ?? TABS[0];
  const currentTab = activeTabDef ?? {
    value: TABS[0]?.value ?? 'tools',
    labelKey: 'tabTools',
    id: 'systemone-tab-tools',
    panelId: 'systemone-panel-tools',
  };
  const tabFields = FIELDS.filter((field) => field.category === currentTab.value);
  const tabSections = SECTIONS.filter((sectionDef) => sectionDef.category === currentTab.value);
  const tabContent =
    tabSections.length > 0
      ? tabSections.map((sectionDef) => {
          const fields = tabFields.filter((field) => field.section === sectionDef.key);
          if (fields.length === 0) return null;
          return React.createElement(
            'div',
            { key: sectionDef.key, style: styles.section },
            React.createElement('h3', { style: styles.sectionTitle }, t(sectionDef.labelKey)),
            fields.map(renderField),
          );
        })
      : tabFields.map(renderField);

  const statusText =
    status === 'saved'
      ? t('saved')
      : status === 'saving'
        ? t('saving')
        : status === 'refused'
          ? t('refused')
          : status === 'failed'
            ? failureDetail === ''
              ? t('failed')
              : `${t('failed')}: ${failureDetail}`
            : pending.length > 0
              ? t('dirty')
              : '';

  return React.createElement(
    'div',
    {
      style: styles.panel,
      'data-systemone-config': true,
      'data-plugin-settings': true,
      'data-systemone-page': '',
    },
    React.createElement('style', { 'data-systemone-page-style': true }, PAGE_STYLES),
    React.createElement(
      'div',
      {
        'data-systemone-content': '',
        style: styles.content,
      },
      React.createElement('p', { style: styles.intro }, t('intro')),
      React.createElement(
        'div',
        { 'data-systemone-tabs': '', 'data-tab-count': String(TABS.length), style: styles.tabs },
        React.createElement(SegmentedTabs, {
          items: tabItems,
          value: activeTab,
          onChange: setActiveTab,
          label: t('tabsLabel'),
        }),
      ),
      React.createElement(
        'div',
        {
          role: 'tabpanel',
          id: currentTab.panelId,
          'aria-labelledby': currentTab.id,
          style: styles.tabpanel,
        },
        tabContent,
        currentTab.value === CATEGORY_GATES
          ? React.createElement(InjectionActivity, { key: 'injection-activity', t })
          : null,
        currentTab.value === CATEGORY_PLUGINS
          ? React.createElement(PluginAudit, { key: 'plugin-audit', t })
          : null,
      ),
      state?.writable === true
        ? null
        : React.createElement('p', { style: styles.note }, t('readOnly')),
      React.createElement(
        'div',
        { style: styles.actions },
        React.createElement(
          Button,
          {
            variant: 'primary',
            disabled: !editable || pending.length === 0,
            onClick: save,
          },
          t('save'),
        ),
        React.createElement(
          Button,
          {
            variant: 'outline',
            disabled: !editable,
            onClick: reset,
          },
          t('reset'),
        ),
        React.createElement('span', { style: styles.status, role: 'status' }, statusText),
      ),
    ),
  );
}
