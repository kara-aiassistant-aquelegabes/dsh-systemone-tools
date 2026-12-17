/**
 * Field controls and model-list hook of the settings page.
 *
 * Renders the three field shapes directly into the page tree: model selector
 * with Input fallback, numeric Input with unit, and boolean row with native
 * Switch. Keeping them plain render functions preserves the tree shape the
 * page tests assert.
 */
import * as React from 'react';
import { Button, Input, Switch } from '@deepseek-ai/dsh-client-ui-primitives/client';
import { buildModelOptions, modelErrorText, MODELS_URL } from './schema';
import { SearchableSelect } from './ui';
import { styles } from './styles';
import type {
  BooleanFieldDefinition,
  ModelFieldDefinition,
  NumericFieldDefinition,
} from './schema';
import type { ModelError, ModelsState, Translate } from './types';

/**
 * Model list for the selector.
 *
 * The host owns the key, so the browser asks the plugin's route for the ids
 * the configured provider serves. When that answer is unusable (no key, no
 * network, a provider that lists nothing) the field degrades to a native text
 * input instead of hiding the option.
 *
 * @returns current model list state and a reload function.
 */
export function useModels(): { models: ModelsState; load: (refresh: boolean) => void } {
  const [models, setModels] = React.useState<ModelsState>({ ids: [], error: null, loading: true, at: 0 });

  /** Load the provider model list, optionally bypassing the route cache. */
  const load = React.useCallback((refresh: boolean): void => {
    setModels((current) => ({ ...current, loading: true }));
    fetch(MODELS_URL + (refresh === true ? '?refresh=1' : ''), { headers: { accept: 'application/json' } })
      .then((response) =>
        response.json().then(
          (payload: unknown) => ({ ok: response.ok, status: response.status, payload }),
          () => ({ ok: response.ok, status: response.status, payload: null as unknown }),
        ),
      )
      .then((answer) => {
        const payload = answer.payload;
        const payloadRecord =
          payload !== null && typeof payload === 'object' ? (payload as Record<string, unknown>) : undefined;
        const rawError = payloadRecord?.error;
        let error: ModelError | null = null;
        if (typeof rawError === 'string') {
          error = rawError;
        } else if (rawError !== null && rawError !== undefined && typeof rawError === 'object') {
          const record = rawError as { code?: unknown; message?: unknown };
          error = {
            code: typeof record.code === 'string' ? record.code : null,
            message: typeof record.message === 'string' ? record.message : null,
          };
        } else if (payloadRecord === undefined) {
          error = answer.ok === false ? `HTTP ${answer.status}` : 'invalid response';
        } else if (answer.ok === false) {
          error = `HTTP ${answer.status}`;
        }
        const rawModels = payloadRecord?.models;
        setModels({
          ids: Array.isArray(rawModels) ? rawModels.filter((id): id is string => typeof id === 'string') : [],
          error,
          loading: false,
          at: Date.now(),
        });
      })
      .catch((error: unknown) => {
        setModels({
          ids: [],
          error: String(error instanceof Error ? error.message : error),
          loading: false,
          at: Date.now(),
        });
      });
  }, []);

  React.useEffect(() => {
    load(false);
  }, [load]);

  return { models, load };
}

/**
 * Format the hint below the model selector: count while healthy, localized
 * error otherwise.
 *
 * @param models - current model list state.
 * @param t - translation function.
 * @returns hint text, or an empty string when there is nothing to show.
 */
export function modelHintText(models: ModelsState, t: Translate): string {
  if (models.error !== null) return modelErrorText(models.error, t);
  if (models.ids.length === 0) return '';
  return t('modelsHint').replace('{n}', String(models.ids.length));
}

/** Props of one model selector field. */
export interface ModelFieldProps {
  field: ModelFieldDefinition;
  id: string;
  current: string;
  editable: boolean;
  models: ModelsState;
  t: Translate;
  onFieldChange: (key: string, value: string) => void;
  onReload: () => void;
}

/**
 * Render the model selector with searchable select and Input fallback.
 *
 * @param props - field descriptor, draft value, list state and callbacks.
 * @returns the rendered field element.
 */
export function renderModelField(props: ModelFieldProps): React.ReactElement {
  const { field, id, current, editable, models, t, onFieldChange, onReload } = props;
  const fallback = models.ids.length === 0 && field.inherit !== true;
  const hint = modelHintText(models, t);
  const hintStyle = models.error === null ? styles.helper : styles.error;
  const options = fallback ? [] : buildModelOptions(field, current, models.ids, t);
  const useFallback = fallback || options.length === 0;

  const control = useFallback
    ? React.createElement(Input, {
        id,
        value: current,
        disabled: !editable,
        placeholder: t('modelPlaceholder'),
        onChange: (event: React.ChangeEvent<HTMLInputElement>) => onFieldChange(field.key, event.target.value),
      })
    : React.createElement(SearchableSelect, {
        label: t(field.key),
        value: current,
        options,
        onChange: (next: string) => onFieldChange(field.key, next),
        placeholder: t('modelPlaceholder'),
        searchLabel: t('modelSearchLabel'),
        emptyMessage: t('modelSearchEmpty'),
        clearLabel: t('modelSearchClear'),
        disabled: !editable,
      });

  return React.createElement(
    'div',
    { key: field.key, style: styles.field, 'data-field': field.key },
    useFallback ? React.createElement('label', { htmlFor: id, style: styles.label }, t(field.key)) : null,
    control,
    React.createElement(
      'div',
      { style: styles.modelMeta },
      hint === ''
        ? null
        : React.createElement(
            'span',
            {
              style: hintStyle,
              'data-model-hint': models.error === null ? 'info' : 'error',
              'aria-live': 'polite',
            },
            hint,
          ),
      React.createElement(
        Button,
        {
          variant: 'outline',
          size: 'sm',
          disabled: !editable || models.loading,
          onClick: onReload,
        },
        models.loading ? t('modelsLoading') : t('modelsRefresh'),
      ),
    ),
  );
}

/** Props of one numeric field. */
export interface NumberFieldProps {
  field: NumericFieldDefinition;
  id: string;
  value: string;
  editable: boolean;
  t: Translate;
  onValueChange: (key: string, value: string) => void;
}

/**
 * Render the numeric Input and the unit printed below it.
 *
 * @param props - field descriptor, draft value and change callback.
 * @returns the rendered field element.
 */
export function renderNumberField(props: NumberFieldProps): React.ReactElement {
  const { field, id, value, editable, t, onValueChange } = props;
  const unit = t(field.unit);
  return React.createElement(
    'div',
    { key: field.key, style: styles.field, 'data-field': field.key },
    React.createElement('label', { htmlFor: id, style: styles.label }, t(field.key)),
    React.createElement(Input, {
      id,
      type: 'number',
      inputMode: 'decimal',
      style: styles.numberInput,
      value,
      min: field.kind === 'percent' ? 0 : field.min,
      max: field.kind === 'percent' ? 100 : field.max,
      step: field.kind === 'percent' ? 1 : field.step,
      disabled: !editable,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => onValueChange(field.key, event.target.value),
    }),
    unit === '' ? null : React.createElement('span', { style: styles.helper }, unit),
  );
}

/** Props of one boolean switch field. */
export interface BooleanFieldProps {
  field: BooleanFieldDefinition;
  id: string;
  checked: boolean;
  editable: boolean;
  disabledByParent: boolean;
  t: Translate;
  onCheckedChange: (key: string, value: boolean) => void;
}

/**
 * Render the boolean switch row with its label and linked description.
 *
 * @param props - field descriptor, checked state and change callback.
 * @returns the rendered row element.
 */
export function renderBooleanField(props: BooleanFieldProps): React.ReactElement {
  const { field, id, checked, editable, disabledByParent, t, onCheckedChange } = props;
  const description = field.descriptionKey === undefined ? '' : t(field.descriptionKey);
  const disabled = !editable || disabledByParent;
  const descriptionId = `${id}-description`;
  return React.createElement(
    'div',
    {
      key: field.key,
      style: styles.switchRow,
      'data-field': field.key,
      ...(field.toolName === undefined ? {} : { 'data-tool': field.toolName }),
    },
    React.createElement(
      'div',
      { style: styles.switchText },
      React.createElement('span', { id: `${id}-label`, style: styles.label }, t(field.key)),
      description === ''
        ? null
        : React.createElement(
            'span',
            { id: descriptionId, style: styles.helper, 'data-tool-description': true },
            description,
          ),
    ),
    React.createElement(Switch, {
      checked,
      onChange: (next: boolean) => onCheckedChange(field.key, Boolean(next)),
      label: t(field.key),
      disabled,
      ...(description === '' ? {} : { describedBy: descriptionId }),
    }),
  );
}
