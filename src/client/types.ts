/**
 * Shared types of the plugin client half.
 *
 * The client is bundled into one lazy-CJS registration served by the DSH
 * module table. These interfaces model the row config slot props, the form
 * model and the native atom props the page touches.
 */
import type * as React from 'react';

/** Translation function bound to the plugin locale namespace. */
export type Translate = (key: string) => string;

/** Locale dictionaries keyed by the exact DSH locale ids. */
export interface LocaleDictionaries {
  en: Record<string, string>;
  pt: Record<string, string>;
  es: Record<string, string>;
  zh: Record<string, string>;
}

/** One operation written to the Host settings form. */
export interface FieldOperation {
  op: 'set' | 'unset';
  path: string[];
  value?: unknown;
}

/** Snapshot supplied by the Plugins page form owner. */
export interface FormState {
  value?: Record<string, unknown>;
  writable?: boolean;
  revision?: number;
}

/** Form model supplied to a `plugins.row.config` page. */
export interface ConfigPageForm {
  state?: FormState | undefined;
  mutate: (ops: FieldOperation[], revision: number | undefined) => unknown;
}

/** Props received by the row configuration page. */
export interface RowConfigProps {
  view?: 'summary' | 'page';
  form?: ConfigPageForm | undefined;
  t: Translate;
}

/** Draft values keyed by field key: booleans for switches, strings otherwise. */
export type Draft = Record<string, boolean | string>;

/** Selectable model option rendered by the searchable select. */
export interface ModelOption {
  value: string;
  label: string;
}

/** Error hint shown under the model selector. */
export type ModelError = string | { code: string | null; message: string | null };

/** Model list state owned by the `useModels` hook. */
export interface ModelsState {
  ids: string[];
  error: ModelError | null;
  loading: boolean;
  at: number;
}

/** Slot registration options used by the plugin client. */
export interface SlotRegistrationOptions {
  name: 'plugins.row.config';
  key: string;
  locale: string;
}

/** Slot registry surface the client injects into. */
export interface SlotService {
  inject(name: string, callback: () => unknown): unknown;
  register(options: SlotRegistrationOptions, component: (props: RowConfigProps) => React.ReactElement): () => void;
}

/** Locale service surface the client registers dictionaries with. */
export interface LocaleService {
  register(namespace: string, dictionaries: LocaleDictionaries): () => void;
}

/** Client context: the narrow subset of Cordis the page touches. */
export interface ClientContext {
  effect(callback: () => (() => void) | void, label: string): unknown;
  locale: LocaleService;
  slots: SlotService;
}
