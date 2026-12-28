/**
 * Offline harness for the bundled client half.
 *
 * Executes dist/client.js with a minimal React hook harness and stubs for the
 * native primitives, so slot registration, tabs, controls, locale parity and
 * the model selector are checked without a browser or a DSH process.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { LocaleDictionaries, ModelOption, RowConfigProps } from '../src/client/types.ts';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..');
export const CLIENT_BUNDLE = fs.readFileSync(path.join(ROOT, 'dist', 'client.js'), 'utf8');

/** Minimal fetch stub accepted by `loadClient`. */
export type FetchStub = (input: unknown, init?: unknown) => Promise<unknown>;

/** Rendered node produced by the React stub. */
export interface TestNode {
  type: unknown;
  props: Record<string, unknown>;
}

/** Native primitive stubs passed to the client bundle. */
export interface NativeStubs {
  SegmentedTabs: (props: Record<string, unknown>) => null;
  Menu: (props: Record<string, unknown>) => null;
  Input: (props: Record<string, unknown>) => null;
  Button: (props: Record<string, unknown>) => null;
  Tooltip: (props: Record<string, unknown>) => null;
  IconRefreshOutlineRegular: (props: Record<string, unknown>) => null;
  Switch: (props: Record<string, unknown>) => null;
  Tag: (props: Record<string, unknown>) => null;
}

/** Exports returned by the client module factory. */
export interface ClientModule {
  inject: string[];
  apply: (ctx: ClientContextStub) => void;
  helpers: {
    TABS: Array<{ value: string; labelKey: string; id: string; panelId: string }>;
    FIELDS: Array<{
      key: string;
      path: string[];
      kind: string;
      unit: string | null;
      min?: number;
      max?: number;
      step?: number;
      defaultValue?: boolean;
      category: string;
      section?: string;
      dependsOn?: string;
      inherit?: boolean;
    }>;
    buildModelOptions: (
      field: { inherit?: boolean },
      value: unknown,
      ids: readonly string[],
      t: (key: string) => string,
    ) => ModelOption[];
    modelErrorText: (error: unknown, t: (key: string) => string) => string;
    MODEL_ERROR_BY_CODE: Record<string, string>;
    InjectionActivity: (props: { t: (key: string) => string }) => TestNode;
  };
}

/** Client context recorded by `applyClient`. */
export interface ClientContextStub {
  locale: {
    bind: () => (key: string) => string;
    register: (ns: string, dicts: LocaleDictionaries) => () => void;
  };
  effect: (fn: () => (() => void) | void, label: string) => () => void;
  slots: {
    inject: (name: string, fn: () => unknown) => unknown;
    register: (
      options: { name: string; key: string; locale: string },
      component: (props: RowConfigProps) => TestNode,
    ) => () => void;
  };
}

/** Hooks and render API of the React stub. */
export interface HarnessApi {
  React: Record<string, unknown>;
  render: <P>(component: (props: P) => unknown, props: P) => TestNode;
  reset: () => void;
}

/** Loaded bundle, applied module and harness handles. */
export interface LoadedClient {
  registration: { id: string; factory: (requireFn: (specifier: string) => unknown) => ClientModule };
  module: ClientModule;
  harness: HarnessApi;
  natives: NativeStubs;
  requested: string[];
  restore: () => void;
}

/** Registration produced by `applyClient`. */
export interface SlotRegistration {
  options: { name: string; key: string; locale: string };
  component: (props: RowConfigProps) => TestNode;
}

/** One locale dictionary registration. */
export interface DictionaryRegistration {
  ns: string;
  dicts: LocaleDictionaries;
}

/** Form state used by the client page tests. */
export interface TestFormState {
  value: Record<string, unknown>;
  writable: boolean;
  revision: number;
}

/** Form model supplied to the rendered page. */
export interface TestForm {
  state: TestFormState;
  mutate: (ops: unknown[], revision: number | undefined) => unknown;
}

/** Props accepted by `setup().render`. */
export interface RenderOptions {
  state?: Record<string, unknown>;
  writable?: boolean;
  revision?: number;
  mutate?: (ops: unknown[], revision: number | undefined) => unknown;
  view?: 'summary' | 'page';
  noForm?: boolean;
}

/** Fully wired client test context. */
export interface TestSetup extends LoadedClient {
  ctx: ClientContextStub;
  registrations: SlotRegistration[];
  dictionaries: DictionaryRegistration[];
  slotInjectNames: string[];
  effects: string[];
  dicts: LocaleDictionaries;
  t: (key: string) => string;
  component: (props: RowConfigProps) => TestNode;
  render: (props?: RenderOptions) => TestNode;
}

/** Compare two dependency lists for hook caching. */
function sameDeps(a: unknown, b: unknown): boolean {
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  if (a.length !== b.length) return false;
  return a.every((value, index) => Object.is(value, b[index]));
}

/**
 * Build a React stub with hook state and a render entry.
 *
 * @returns React object plus render and reset controls.
 */
function createHarness(): HarnessApi {
  let hooks: Array<Record<string, unknown>> = [];
  let cursor = 0;

  const ReactStub = {
    createElement(type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): TestNode {
      const merged: Record<string, unknown> = { ...(props ?? {}) };
      if (children.length > 0) merged.children = children.length === 1 ? children[0] : children;
      return { type, props: merged };
    },
    useState<T>(initial: T | (() => T)): [T, (next: T | ((prev: T) => T)) => void] {
      const index = cursor++;
      if (!(index in hooks)) {
        hooks[index] = { value: typeof initial === 'function' ? (initial as () => T)() : initial };
      }
      /** Store the next state value or apply a functional update. */
      const set = (next: T | ((prev: T) => T)): void => {
        const current = hooks[index]?.value as T;
        hooks[index] = { value: typeof next === 'function' ? (next as (prev: T) => T)(current) : next };
      };
      return [hooks[index]?.value as T, set];
    },
    useEffect(effect: () => void, deps?: readonly unknown[]): void {
      const index = cursor++;
      const previous = hooks[index];
      if (previous === undefined || deps === undefined || !sameDeps(previous.deps, deps)) {
        hooks[index] = { deps: deps === undefined ? undefined : [...deps] };
        effect();
      }
    },
    useCallback<T>(fn: T, deps?: readonly unknown[]): T {
      const index = cursor++;
      const previous = hooks[index];
      if (previous !== undefined && previous.deps !== undefined && sameDeps(previous.deps, deps)) {
        return previous.fn as T;
      }
      hooks[index] = { fn, deps: deps === undefined ? undefined : [...deps] };
      return fn;
    },
    useMemo<T>(fn: () => T, deps?: readonly unknown[]): T {
      const index = cursor++;
      const previous = hooks[index];
      if (previous !== undefined && previous.deps !== undefined && sameDeps(previous.deps, deps)) {
        return previous.value as T;
      }
      const value = fn();
      hooks[index] = { value, deps: deps === undefined ? undefined : [...deps] };
      return value;
    },
    useRef<T>(initial: T): { current: T } {
      const index = cursor++;
      if (!(index in hooks)) hooks[index] = { current: initial };
      return hooks[index] as { current: T };
    },
  };

  /** Render a component with a fresh hook cursor. */
  function render<P>(component: (props: P) => unknown, props: P): TestNode {
    cursor = 0;
    return component(props) as TestNode;
  }

  /** Clear hook storage between renders of a component. */
  function reset(): void {
    hooks = [];
    cursor = 0;
  }

  return { React: ReactStub, render, reset };
}

/**
 * Build the native primitive stubs.
 *
 * @returns component stubs returned by the primitives module require.
 */
function createNativeStubs(): NativeStubs {
  return {
    /** Stub for the native SegmentedTabs atom. */
    SegmentedTabs: function SegmentedTabs() {
      return null;
    },
    /** Stub for the native Menu atom. */
    Menu: function Menu() {
      return null;
    },
    /** Stub for the native Input atom. */
    Input: function Input() {
      return null;
    },
    /** Stub for the native Button atom. */
    Button: function Button() {
      return null;
    },
    /** Stub for the native Tooltip atom. */
    Tooltip: function Tooltip() {
      return null;
    },
    /** Stub for the native refresh icon. */
    IconRefreshOutlineRegular: function IconRefreshOutlineRegular() {
      return null;
    },
    /** Stub for the native Switch atom. */
    Switch: function Switch() {
      return null;
    },
    /** Stub for the native Tag atom. */
    Tag: function Tag() {
      return null;
    },
  };
}

/**
 * Execute dist/client.js and return its registration and exports.
 *
 * @param options - optional fetch implementation for the test.
 * @returns loaded client and restore handle.
 */
export function loadClient(options: { fetchImpl?: FetchStub } = {}): LoadedClient {
  const harness = createHarness();
  const natives = createNativeStubs();
  let registration: { id: string; factory: (requireFn: (specifier: string) => unknown) => ClientModule } | null = null;
  const windowStub = {
    __ModuleLoader__: {
      load(definition: { id: string; factory: (requireFn: (specifier: string) => unknown) => ClientModule }) {
        registration = definition;
      },
    },
  };
  // eslint-disable-next-line no-new-func -- the bundle is an IIFE for the loader
  new Function('window', CLIENT_BUNDLE)(windowStub);
  assert.ok(registration, 'the client must register itself with the module loader');
  const loadedRegistration = registration as unknown as {
    id: string;
    factory: (requireFn: (specifier: string) => unknown) => ClientModule;
  };
  const requested: string[] = [];
  const module = loadedRegistration.factory((specifier: string) => {
    requested.push(specifier);
    if (specifier === 'react') return harness.React;
    if (specifier === '@deepseek-ai/dsh-client-ui-primitives/client') return natives;
    throw new Error(`unexpected require: ${specifier}`);
  });
  const previousFetch = globalThis.fetch;
  if (typeof options.fetchImpl === 'function') globalThis.fetch = options.fetchImpl as unknown as typeof fetch;
  /** Restore the global fetch after one test. */
  function restore(): void {
    globalThis.fetch = previousFetch;
  }
  return { registration: loadedRegistration, module, harness, natives, requested, restore };
}

/**
 * Apply the client module to a context double and record registrations.
 *
 * @param module - loaded client exports.
 * @param boundT - translation function returned by locale.bind.
 * @returns recorded registrations, dictionaries and context.
 */
export function applyClient(
  module: ClientModule,
  boundT: (key: string) => string = (key) => key,
): {
  ctx: ClientContextStub;
  registrations: SlotRegistration[];
  dictionaries: DictionaryRegistration[];
  slotInjectNames: string[];
  effects: string[];
} {
  const registrations: SlotRegistration[] = [];
  const dictionaries: DictionaryRegistration[] = [];
  const slotInjectNames: string[] = [];
  const effects: string[] = [];
  const ctx: ClientContextStub = {
    locale: {
      bind: () => boundT,
      register(ns, dicts) {
        dictionaries.push({ ns, dicts });
        return () => {};
      },
    },
    effect(fn, label) {
      effects.push(label);
      const dispose = fn();
      return () => {
        if (typeof dispose === 'function') dispose();
      };
    },
    slots: {
      inject(name, fn) {
        slotInjectNames.push(name);
        return fn();
      },
      register(opts, component) {
        registrations.push({ options: opts, component });
        return () => {};
      },
    },
  };
  module.apply(ctx);
  return { ctx, registrations, dictionaries, slotInjectNames, effects };
}
