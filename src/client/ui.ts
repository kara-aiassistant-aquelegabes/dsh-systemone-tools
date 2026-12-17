/**
 * Adapted searchable single select of the settings page.
 *
 * The trigger is the native Button, the dropdown is the native Menu, and every
 * visible string comes from the caller's locale dictionary.
 */
import * as React from 'react';
import { Button, Menu } from '@deepseek-ai/dsh-client-ui-primitives/client';
import { styles } from './styles';
import type { ModelOption } from './types';

/** Props of the adapted searchable single select. */
export interface SearchableSelectProps {
  label: string;
  value: string;
  options: readonly ModelOption[];
  onChange: (value: string) => void;
  placeholder: string;
  searchLabel: string;
  emptyMessage: string;
  clearLabel: string;
  disabled?: boolean;
  portal?: boolean;
}

/**
 * Filter model options by a diacritic-insensitive substring match.
 *
 * @param options - selectable options.
 * @param query - typed search text.
 * @returns options matching the query.
 */
export function filterOptions(options: readonly ModelOption[], query: string): ModelOption[] {
  const needle = normalizeText(query);
  if (needle === '') return [...options];
  return options.filter((option) => normalizeText(option.label).includes(needle));
}

/**
 * Normalize text for search by stripping diacritics and lowercasing.
 *
 * @param value - raw search text.
 * @returns normalized text.
 */
function normalizeText(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase();
}

/**
 * Searchable single-select field, adapted from the plugin standards asset.
 *
 * @param deps - React runtime and native Menu and Button atoms.
 * @returns the SearchableSelect component.
 */
export function createSearchableSelect(deps: {
  React: typeof React;
  Menu: typeof Menu;
  Button: typeof Button;
}): (props: SearchableSelectProps) => React.ReactElement {
  const runtime = deps.React;
  const NativeMenu = deps.Menu;
  const NativeButton = deps.Button;
  const create = runtime.createElement;

  /** Searchable single-select component backed by the native Menu and Button. */
  function SearchableSelect(props: SearchableSelectProps): React.ReactElement {
    const {
      label,
      value,
      options,
      onChange,
      placeholder,
      searchLabel,
      emptyMessage,
      clearLabel,
      disabled = false,
      portal = false,
    } = props;
    const [open, setOpen] = runtime.useState(false);
    const [query, setQuery] = runtime.useState('');
    const selected = options.find((option) => option.value === value);
    const visible = filterOptions(options, query);
    const items = visible.map((option) => ({
      id: String(option.value),
      label: option.label,
      disabled: false,
    }));

    /** Close the menu and reset the filter text. */
    function close(): void {
      setOpen(false);
      setQuery('');
    }

    const anchor = create(
      NativeButton,
      {
        variant: 'outline',
        'aria-label': label,
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        disabled,
        onClick: () => {
          if (open) close();
          else {
            setQuery('');
            setOpen(true);
          }
        },
        style: styles.trigger,
      },
      selected === undefined ? placeholder : selected.label,
    );

    return create(
      'div',
      { style: styles.field, 'data-searchable-select': true },
      create('span', { style: styles.label }, label),
      create(NativeMenu, {
        open,
        anchor,
        items,
        selectedId: selected === undefined ? undefined : String(selected.value),
        onSelect: (id: string) => {
          const next = options.find((option) => String(option.value) === id);
          if (next !== undefined) onChange(next.value);
          close();
        },
        onClose: close,
        search: {
          label: searchLabel,
          value: query,
          onChange: setQuery,
          clearLabel,
          emptyMessage,
        },
        maxVisibleRows: 10,
        portal,
        align: 'start',
        side: 'bottom',
      }),
    );
  }

  return SearchableSelect;
}

/** Adapted searchable single select bound to the native atoms. */
export const SearchableSelect = createSearchableSelect({ React, Menu, Button });
