export * from './client-runtime.ts';
import { loadClient, type FetchStub, type NativeStubs, type RenderOptions, type TestForm, type TestNode, type TestSetup } from './client-runtime.ts';
import { applyClient } from './client-runtime.ts';

/**
 * Base config snapshot used by the page tests.
 *
 * @returns snapshot value with schema defaults.
 */
export function baseState(): Record<string, unknown> {
  return {
    model: 'typesafe/jev',
    gates: { enabled: true, runInSubagents: true },
    conclusion: { enabled: true, runInSubagents: true, blockBelow: 0.5 },
    bashRisk: { enabled: true, runInSubagents: true, blockAtRisk: 2, scopeBelow: 0.75 },
    injection: { enabled: true, runInSubagents: true, blockAbove: 0.6, noteAbove: 0.4 },
    toolFit: { enabled: true, runInSubagents: true, fitAbove: 0.65, maxTools: 3 },
    skillFit: { enabled: true, runInSubagents: true, fitAbove: 0.65, maxSkills: 3 },
    cleanFetch: { enabled: false },
    webSearch: { providers: { 'systemone-tavily': { enabled: false }, 'systemone-exa': { enabled: false } } },
    tools: { enabled: true, commandRisk: true, conclusionCheck: true, injectionScan: true, decide: true, toolFit: true, skillFit: true, pluginAudit: true, webSearchConfig: true },
    askBelow: 0.65,
    free: { model: '', confirmBelow: 0.65, maxOptions: 6, maxPerMinute: 20, maxStateChars: 8000 },
  };
}

/**
 * Wire the loaded client with appliers and a render helper.
 *
 * @param options - fetch stub, optional bound t and optional translator.
 * @returns full test setup.
 */
export function setup(
  options: {
    fetchImpl?: FetchStub;
    bindT?: (key: string) => string;
    t?: (key: string) => string;
    mutate?: (ops: unknown[], revision: number | undefined) => unknown;
  } = {},
): TestSetup {
  const client = loadClient(options);
  const applied = applyClient(client.module, options.bindT);
  const dicts = applied.dictionaries[0]?.dicts ?? { en: {}, pt: {}, es: {}, zh: {} };
  const dictionary = dicts.en;
  const t = options.t ?? ((key: string) => (key in dictionary ? (dictionary[key] ?? key) : key));
  const registeredComponent = applied.registrations[0]?.component;
  if (registeredComponent === undefined) throw new Error('client registered no row config component');
  const component = registeredComponent;
  /** Render the page with the given form options. */
  function render(props: RenderOptions = {}): TestNode {
    const form: TestForm | undefined =
      props.noForm === true
        ? undefined
        : {
            state: {
              value: props.state ?? baseState(),
              writable: props.writable ?? true,
              revision: props.revision ?? 1,
            },
            mutate: props.mutate ?? options.mutate ?? (() => Promise.resolve(true)),
          };
    return client.harness.render(component, {
      view: props.view ?? 'page',
      t,
      form,
    });
  }
  return { ...client, ...applied, dicts, t, component, render };
}

/**
 * Visit every rendered node depth-first.
 *
 * @param node - node, array or primitive child.
 * @param visit - callback for each object node.
 */
export function walk(node: unknown, visit: (node: TestNode) => void): void {
  if (node === null || node === undefined || typeof node === 'boolean') return;
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit);
    return;
  }
  if (typeof node !== 'object') return;
  const typed = node as TestNode;
  visit(typed);
  if (typed.props !== undefined && Object.prototype.hasOwnProperty.call(typed.props, 'children')) {
    walk(typed.props.children, visit);
  }
}

/**
 * Find every rendered node matching a predicate.
 *
 * @param root - root node.
 * @param predicate - node matcher.
 * @returns matching nodes in walk order.
 */
export function findAll(root: unknown, predicate: (node: TestNode) => boolean): TestNode[] {
  const matches: TestNode[] = [];
  walk(root, (node) => {
    if (predicate(node)) matches.push(node);
  });
  return matches;
}

/** Wait one turn of the event loop so fetch promises settle. */
export function settle(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

/**
 * Read the `data-field` keys of the rendered tree in order.
 *
 * @param root - rendered tree.
 * @returns field keys.
 */
export function fieldKeys(root: unknown): string[] {
  return findAll(root, (node) => typeof node.props?.['data-field'] === 'string').map(
    (node) => node.props['data-field'] as string,
  );
}

/**
 * Find one native Input stub by id.
 *
 * @param root - rendered tree.
 * @param natives - native primitive stubs.
 * @param id - input id.
 * @returns the node or undefined.
 */
export function nativeInput(root: unknown, natives: NativeStubs, id: string): TestNode | undefined {
  return findAll(root, (node) => node.type === natives.Input && node.props?.id === id)[0];
}

/** Tool field keys of the Tools tab. */
export const TOOLS_FIELDS = [
  'toolsEnabled',
  'toolCommandRisk',
  'toolConclusionCheck',
  'toolInjectionScan',
  'toolDecide',
  'toolToolFit',
  'toolSkillFit',
  'toolWebSearchConfig',
];

/** Field keys of the Gates tab. */
export const GATE_FIELDS = [
  'gatesEnabled',
  'conclusionEnabled',
  'bashRiskEnabled',
  'injectionEnabled',
  'toolFitEnabled',
  'skillFitEnabled',
  'gatesSubagents',
  'conclusionSubagents',
  'bashRiskSubagents',
  'injectionSubagents',
  'toolFitSubagents',
  'skillFitSubagents',
  'cleanFetchEnabled',
  'webSearchTavilyEnabled',
  'webSearchExaEnabled',
];

/** Field keys of the Thresholds tab. */
export const THRESHOLD_FIELDS = [
  'model',
  'conclusionBlock',
  'riskScore',
  'bashScope',
  'injectionBlock',
  'injectionNote',
  'askBelow',
  'toolFitAbove',
  'toolFitMaxTools',
  'skillFitAbove',
  'skillFitMaxSkills',
];

/** Field keys of the Free consultation tab. */
export const FREE_FIELDS = ['freeModel', 'freeConfirm', 'freeOptions', 'freePerMinute', 'freeStateChars'];
