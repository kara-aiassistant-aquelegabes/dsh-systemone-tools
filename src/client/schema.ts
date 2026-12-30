/**
 * Field descriptors and value helpers of the settings page.
 *
 * `FIELDS` describes every editable field (path, kind, bounds, unit and
 * category); the pure helpers convert between the Host snapshot and the draft
 * strings the controls display.
 */
import type { Draft, FieldOperation, FormState, ModelOption, ModelError, Translate } from './types';

/** Categories shown as native SegmentedTabs. */
export const CATEGORY_TOOLS = 'tools';
export const CATEGORY_GATES = 'gates';
export const CATEGORY_THRESHOLDS = 'thresholds';
export const CATEGORY_FREE = 'free';
export const CATEGORY_PLUGINS = 'plugins';

/** Tab descriptors in display order. */
export interface TabDefinition {
  value: string;
  labelKey: string;
  id: string;
  panelId: string;
}

/** Subsection descriptors inside the switches tab. */
export interface SectionDefinition {
  key: string;
  labelKey: string;
  category: string;
}

interface BaseFieldDefinition {
  key: string;
  path: string[];
  category: string;
  section?: string;
  toolName?: string;
  descriptionKey?: string;
  dependsOn?: string | readonly string[];
}

/** Boolean switch field driven by a native Switch. */
export interface BooleanFieldDefinition extends BaseFieldDefinition {
  kind: 'boolean';
  unit: null;
  defaultValue: boolean;
}

/** Numeric field driven by a native Input with a unit suffix. */
export interface NumericFieldDefinition extends BaseFieldDefinition {
  kind: 'percent' | 'score' | 'count';
  unit: string;
  min: number;
  max: number;
  step: number;
}

/** Model id field driven by the searchable select or an Input fallback. */
export interface ModelFieldDefinition extends BaseFieldDefinition {
  kind: 'model';
  unit: null;
  inherit?: boolean;
}

/** Any editable field of the settings page. */
export type FieldDefinition = BooleanFieldDefinition | NumericFieldDefinition | ModelFieldDefinition;

/** Tabs, in display order. */
export const TABS: TabDefinition[] = [
  { value: CATEGORY_TOOLS, labelKey: 'tabTools', id: 'systemone-tab-tools', panelId: 'systemone-panel-tools' },
  { value: CATEGORY_GATES, labelKey: 'tabGates', id: 'systemone-tab-gates', panelId: 'systemone-panel-gates' },
  {
    value: CATEGORY_THRESHOLDS,
    labelKey: 'tabThresholds',
    id: 'systemone-tab-thresholds',
    panelId: 'systemone-panel-thresholds',
  },
  { value: CATEGORY_FREE, labelKey: 'tabFree', id: 'systemone-tab-free', panelId: 'systemone-panel-free' },
  { value: CATEGORY_PLUGINS, labelKey: 'tabPlugins', id: 'systemone-tab-plugins', panelId: 'systemone-panel-plugins' },
];

/** Labeled subsections inside the switches tab, in display order. */
export const SECTIONS: SectionDefinition[] = [
  { key: 'modelTools', labelKey: 'sectionModelTools', category: CATEGORY_TOOLS },
  { key: 'gates', labelKey: 'sectionGates', category: CATEGORY_GATES },
  { key: 'subagents', labelKey: 'sectionSubagents', category: CATEGORY_GATES },
  { key: 'externalContent', labelKey: 'sectionExternalContent', category: CATEGORY_GATES },
  { key: 'pluginTools', labelKey: 'sectionPluginTools', category: CATEGORY_PLUGINS },
];

/**
 * The editable fields, in display order.
 *
 * `kind` decides the conversion and input attributes: `percent` shows 0-100
 * for a 0-1 value and divides on the way back, `score` shows the raw 0-3 risk
 * grade, `count` is a whole number, `model` is a provider id picked from a
 * list, and `boolean` drives a native Switch with a default applied when the
 * snapshot omits the field. `unit` names the dictionary entry printed below
 * the control.
 */
export const FIELDS: FieldDefinition[] = [
  { key: 'toolsEnabled', path: ['tools', 'enabled'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: 'modelTools' },
  {
    key: 'toolCommandRisk',
    path: ['tools', 'commandRisk'],
    kind: 'boolean',
    unit: null,
    defaultValue: true,
    category: CATEGORY_TOOLS,
    section: 'modelTools',
    toolName: 'systemone_command_risk',
    descriptionKey: 'toolCommandRiskDescription',
    dependsOn: 'toolsEnabled',
  },
  {
    key: 'toolConclusionCheck',
    path: ['tools', 'conclusionCheck'],
    kind: 'boolean',
    unit: null,
    defaultValue: true,
    category: CATEGORY_TOOLS,
    section: 'modelTools',
    toolName: 'systemone_conclusion_check',
    descriptionKey: 'toolConclusionCheckDescription',
    dependsOn: 'toolsEnabled',
  },
  {
    key: 'toolInjectionScan',
    path: ['tools', 'injectionScan'],
    kind: 'boolean',
    unit: null,
    defaultValue: true,
    category: CATEGORY_TOOLS,
    section: 'modelTools',
    toolName: 'systemone_injection_scan',
    descriptionKey: 'toolInjectionScanDescription',
    dependsOn: 'toolsEnabled',
  },
  {
    key: 'toolDecide',
    path: ['tools', 'decide'],
    kind: 'boolean',
    unit: null,
    defaultValue: true,
    category: CATEGORY_TOOLS,
    section: 'modelTools',
    toolName: 'systemone_decide',
    descriptionKey: 'toolDecideDescription',
    dependsOn: 'toolsEnabled',
  },
  {
    key: 'toolToolFit',
    path: ['tools', 'toolFit'],
    kind: 'boolean',
    unit: null,
    defaultValue: true,
    category: CATEGORY_TOOLS,
    section: 'modelTools',
    toolName: 'systemone_tool_fit',
    descriptionKey: 'toolToolFitDescription',
    dependsOn: 'toolsEnabled',
  },
  {
    key: 'toolSkillFit',
    path: ['tools', 'skillFit'],
    kind: 'boolean',
    unit: null,
    defaultValue: true,
    category: CATEGORY_TOOLS,
    section: 'modelTools',
    toolName: 'systemone_skill_fit',
    descriptionKey: 'toolSkillFitDescription',
    dependsOn: 'toolsEnabled',
  },
  { key: 'toolWebSearchConfig', path: ['tools', 'webSearchConfig'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_TOOLS, section: 'modelTools', toolName: 'systemone_web_search_config', descriptionKey: 'toolWebSearchConfigDescription', dependsOn: 'toolsEnabled' },
  { key: 'gatesEnabled', path: ['gates', 'enabled'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_GATES, section: 'gates' },
  { key: 'conclusionEnabled', path: ['conclusion', 'enabled'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_GATES, section: 'gates', dependsOn: 'gatesEnabled' },
  { key: 'bashRiskEnabled', path: ['bashRisk', 'enabled'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_GATES, section: 'gates', dependsOn: 'gatesEnabled' },
  { key: 'injectionEnabled', path: ['injection', 'enabled'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_GATES, section: 'gates', dependsOn: 'gatesEnabled' },
  { key: 'toolFitEnabled', path: ['toolFit', 'enabled'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_GATES, section: 'gates', dependsOn: 'gatesEnabled' },
  { key: 'skillFitEnabled', path: ['skillFit', 'enabled'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_GATES, section: 'gates', dependsOn: 'gatesEnabled' },
  { key: 'gatesSubagents', path: ['gates', 'runInSubagents'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_GATES, section: 'subagents', dependsOn: 'gatesEnabled' },
  { key: 'conclusionSubagents', path: ['conclusion', 'runInSubagents'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_GATES, section: 'subagents', dependsOn: ['gatesEnabled', 'gatesSubagents'] },
  { key: 'bashRiskSubagents', path: ['bashRisk', 'runInSubagents'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_GATES, section: 'subagents', dependsOn: ['gatesEnabled', 'gatesSubagents'] },
  { key: 'injectionSubagents', path: ['injection', 'runInSubagents'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_GATES, section: 'subagents', dependsOn: ['gatesEnabled', 'gatesSubagents'] },
  { key: 'toolFitSubagents', path: ['toolFit', 'runInSubagents'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_GATES, section: 'subagents', dependsOn: ['gatesEnabled', 'gatesSubagents'] },
  { key: 'skillFitSubagents', path: ['skillFit', 'runInSubagents'], kind: 'boolean', unit: null, defaultValue: true, category: CATEGORY_GATES, section: 'subagents', dependsOn: ['gatesEnabled', 'gatesSubagents'] },
  {
    key: 'cleanFetchEnabled',
    path: ['cleanFetch', 'enabled'],
    kind: 'boolean',
    unit: null,
    defaultValue: false,
    category: CATEGORY_GATES,
    section: 'externalContent',
    descriptionKey: 'cleanFetchEnabledDescription',
  },
  { key: 'webSearchTavilyEnabled', path: ['webSearch', 'providers', 'systemone-tavily', 'enabled'], kind: 'boolean', unit: null, defaultValue: false, category: CATEGORY_GATES, section: 'externalContent', descriptionKey: 'webSearchTavilyEnabledDescription' },
  { key: 'webSearchExaEnabled', path: ['webSearch', 'providers', 'systemone-exa', 'enabled'], kind: 'boolean', unit: null, defaultValue: false, category: CATEGORY_GATES, section: 'externalContent', descriptionKey: 'webSearchExaEnabledDescription' },
  { key: 'model', path: ['model'], kind: 'model', unit: null, category: CATEGORY_THRESHOLDS },
  { key: 'conclusionBlock', path: ['conclusion', 'blockBelow'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: 'riskScore', path: ['bashRisk', 'blockAtRisk'], kind: 'score', unit: 'score', min: 0, max: 3, step: 0.1, category: CATEGORY_THRESHOLDS },
  { key: 'bashScope', path: ['bashRisk', 'scopeBelow'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: 'injectionBlock', path: ['injection', 'blockAbove'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: 'injectionNote', path: ['injection', 'noteAbove'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: 'askBelow', path: ['askBelow'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: 'toolFitAbove', path: ['toolFit', 'fitAbove'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: 'toolFitMaxTools', path: ['toolFit', 'maxTools'], kind: 'count', unit: 'tools', min: 1, max: 10, step: 1, category: CATEGORY_THRESHOLDS },
  { key: 'skillFitAbove', path: ['skillFit', 'fitAbove'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_THRESHOLDS },
  { key: 'skillFitMaxSkills', path: ['skillFit', 'maxSkills'], kind: 'count', unit: 'skills', min: 1, max: 10, step: 1, category: CATEGORY_THRESHOLDS },
  { key: 'freeModel', path: ['free', 'model'], kind: 'model', unit: null, inherit: true, category: CATEGORY_FREE },
  { key: 'freeConfirm', path: ['free', 'confirmBelow'], kind: 'percent', unit: 'percent', min: 0, max: 1, step: 0.01, category: CATEGORY_FREE },
  { key: 'freeOptions', path: ['free', 'maxOptions'], kind: 'count', unit: 'options', min: 2, max: 10, step: 1, category: CATEGORY_FREE },
  { key: 'freePerMinute', path: ['free', 'maxPerMinute'], kind: 'count', unit: 'perMinute', min: 1, max: 200, step: 1, category: CATEGORY_FREE },
  { key: 'freeStateChars', path: ['free', 'maxStateChars'], kind: 'count', unit: 'chars', min: 500, max: 40000, step: 100, category: CATEGORY_FREE },
  {
    key: 'toolPluginAudit',
    path: ['tools', 'pluginAudit'],
    kind: 'boolean',
    unit: null,
    defaultValue: true,
    category: CATEGORY_PLUGINS,
    section: 'pluginTools',
    toolName: 'systemone_plugin_audit',
    descriptionKey: 'toolPluginAuditDescription',
    dependsOn: 'toolsEnabled',
  },
];

/** Where the model list comes from; the prefix is the plugin's own route. */
export const MODELS_URL = '/systemone-tools/models';

/** Route error codes mapped to localized dictionary keys. */
export const MODEL_ERROR_BY_CODE: Record<string, string> = {
  'bad-request': 'modelsErrorBadRequest',
  'not-found': 'modelsErrorNotFound',
  forbidden: 'modelsErrorForbidden',
  'method-not-allowed': 'modelsErrorMethod',
  'no-api-key': 'modelsErrorNoKey',
  'empty-models': 'modelsErrorEmpty',
  'provider-no-models': 'modelsErrorEmpty',
};

/**
 * Read a nested value without trusting intermediate objects.
 *
 * @param value - snapshot root.
 * @param path - path of keys to follow.
 * @returns the value at the path, or undefined.
 */
export function readPath(value: unknown, path: readonly string[]): unknown {
  let cursor: unknown = value;
  for (const key of path) {
    if (cursor === null || typeof cursor !== 'object') return undefined;
    cursor = (cursor as Record<string, unknown>)[key];
  }
  return cursor;
}

/**
 * Convert a snapshot into draft input values.
 *
 * @param state - form snapshot from the Host.
 * @returns draft values keyed by field key.
 */
export function readDraft(state: FormState | undefined): Draft {
  const draft: Draft = {};
  for (const field of FIELDS) {
    const value = readPath(state?.value, field.path);
    if (field.kind === 'model') {
      draft[field.key] = typeof value === 'string' ? value : '';
      continue;
    }
    if (field.kind === 'boolean') {
      draft[field.key] = typeof value === 'boolean' ? value : field.defaultValue !== false;
      continue;
    }
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      draft[field.key] = '';
      continue;
    }
    draft[field.key] = field.kind === 'percent' ? String(Math.round(value * 1000) / 10) : String(value);
  }
  return draft;
}

/**
 * Convert one draft input back to a config value, clamped to the bounds.
 *
 * @param field - field descriptor.
 * @param raw - draft input value.
 * @returns typed config value or undefined when unparsable.
 */
export function toConfigValue(field: FieldDefinition, raw: unknown): string | boolean | number | undefined {
  if (field.kind === 'model') return String(raw ?? '').trim();
  if (field.kind === 'boolean') return Boolean(raw);
  const parsed = Number(String(raw).replace(',', '.'));
  if (!Number.isFinite(parsed)) return undefined;
  if (field.kind === 'percent') {
    const value = Math.min(field.max, Math.max(field.min, parsed / 100));
    return Math.round(value * 1000) / 1000;
  }
  if (field.kind === 'count') return Math.min(field.max, Math.max(field.min, Math.round(parsed)));
  return Math.min(field.max, Math.max(field.min, Math.round(parsed * 1000) / 1000));
}

/**
 * Build the set operations for every field whose draft differs from the snapshot.
 *
 * @param draft - current draft values.
 * @param state - current Host snapshot.
 * @returns operations to submit to `form.mutate`.
 */
export function collectChanges(draft: Draft, state: FormState | undefined): FieldOperation[] {
  const ops: FieldOperation[] = [];
  for (const field of FIELDS) {
    const value = toConfigValue(field, draft[field.key]);
    if (value === undefined) continue;
    const current = readPath(state?.value, field.path);
    const effective =
      field.kind === 'boolean' && typeof current !== 'boolean' ? field.defaultValue : current;
    if (value === effective) continue;
    ops.push({ op: 'set', path: field.path, value });
  }
  return ops;
}

/**
 * Model options for one selector.
 *
 * The provider list comes first after the inherit option, unless the current
 * value is missing from it: then the current value is preserved at the top so
 * a config is never hidden by a stale list. `freeModel` carries the empty
 * inherit option, labelled with `modelSame`.
 *
 * @param field - model field descriptor.
 * @param value - current configured id.
 * @param ids - model ids listed by the provider.
 * @param t - translation function.
 * @returns selectable options.
 */
export function buildModelOptions(
  field: ModelFieldDefinition,
  value: unknown,
  ids: readonly string[],
  t: Translate,
): ModelOption[] {
  const current = typeof value === 'string' ? value : '';
  const options: ModelOption[] = [];
  const seen = new Set<string>();
  if (field.inherit === true) {
    options.push({ value: '', label: t('modelSame') });
    seen.add('');
  }
  if (current.length > 0 && !seen.has(current)) {
    options.push({ value: current, label: current });
    seen.add(current);
  }
  for (const id of ids) {
    if (!seen.has(id)) {
      options.push({ value: id, label: id });
      seen.add(id);
    }
  }
  return options;
}

/**
 * Localized text for a model-list error.
 *
 * Known route codes get their own dictionary entry. Anything else keeps the
 * localized generic message and appends the technical detail as a suffix, so
 * a provider failure still stays diagnosable.
 *
 * @param error - error returned by the model route or fetch.
 * @param t - translation function.
 * @returns localized message with optional technical suffix.
 */
export function modelErrorText(error: unknown, t: Translate): string {
  if (error === null || error === undefined) return '';
  let code: string | null = null;
  let message = '';
  if (typeof error === 'string') {
    message = error;
  } else if (typeof error === 'object') {
    const record = error as { code?: unknown; message?: unknown };
    code = typeof record.code === 'string' ? record.code : null;
    message = typeof record.message === 'string' ? record.message : '';
  } else {
    message = String(error);
  }
  const knownByCode = code !== null ? MODEL_ERROR_BY_CODE[code] : undefined;
  if (knownByCode !== undefined) {
    return t(knownByCode);
  }
  const base = t('modelsError');
  const detail = [code, message].filter((part): part is string => typeof part === 'string' && part.length > 0).join(': ');
  return detail === '' ? base : `${base}: ${detail}`;
}
