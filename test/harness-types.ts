/**
 * Shared types of the Host selftest harness.
 */
import type http from 'node:http';

/** Marker the suite configures and the guard must never send. */
export const PRIVATE_MARKER = 'secrets.env';

/** Text that exists only inside a state handed to the provider. */
export const STATE_SENTINEL = 'state-that-must-not-leak';

/** Environment variable the suite uses for the provider key. */
export const KEY = 'DECISION_API_KEY';

/** One failing check reported at the end of the suite. */
export interface Failure {
  name: string;
  problems: string[];
  observed?: unknown;
}

/** Mutable counter of the fake decision endpoint. */
export interface FakeState {
  calls: number;
  lastState: string;
}

/** Running fake decision endpoint. */
export interface FakeServer {
  server: http.Server;
  state: FakeState;
  url: string;
}

/** One executed check result. */
export type Handler = (...args: unknown[]) => unknown;

/** Tool definition captured by the fake registry. */
export interface FakeTool {
  name?: string;
  description?: string;
  execute(
    args: Record<string, unknown>,
    exec: { signal?: AbortSignal; agent?: unknown },
  ): Promise<unknown>;
}

/** One skill exposed by the fake skill registry. */
export interface FakeSkill {
  name: string;
  description: string;
  whenToUse?: string;
  invocation?: { modelInvocable?: boolean; userInvocable?: boolean };
  [key: string]: unknown;
}

/** Fake DSH skill registry service. */
export interface FakeSkills {
  catalog: FakeSkill[];
  registered: Map<string, Record<string, unknown>>;
  registerCalls: number;
  fail: boolean;
  lastListOptions: { cwd?: string; scope?: unknown; signal?: AbortSignal } | undefined;
  list(options?: { cwd?: string; scope?: unknown; signal?: AbortSignal }): Promise<FakeSkill[]>;
  register(skill: Record<string, unknown> & { name?: string }): () => void;
}

/** One prompt section captured by the fake context. */
export interface FakePromptSection {
  name: string;
  order: number;
  text: string | ((context: unknown) => string);
  interpolate?: boolean;
  retirement?: string;
}

/** Fetch provider recorded by the fake web service. */
export interface FakeFetchProvider {
  readonly id: string;
  available(): boolean;
}

/** Fake search provider recorded by the fake web service. */
export interface FakeSearchProvider {
  readonly id: string;
  available(): boolean;
}

/** Fake web service recording registered fetch and search providers. */
export interface FakeWeb {
  providers: Map<string, FakeFetchProvider>;
  searchProviders: Map<string, FakeSearchProvider>;
  registerFetchProvider(provider: FakeFetchProvider): () => void;
  registerSearchProvider(provider: FakeSearchProvider): () => void;
}

/** Context double implementing the plugin context surface. */
export interface FakeContext {
  handlers: Map<string, Handler>;
  registered: Map<string, FakeTool>;
  routes: Map<string, { kind: string; path: string; handler: unknown }>;
  registerCalls: number;
  skills?: FakeSkills;
  promptSections: FakePromptSection[];
  disposers: Array<() => void>;
  tools: {
    register(definition: unknown): () => void;
    getAll(): unknown[];
  };
  webServer: {
    register(route: { kind: string; path: string; handler: unknown }): () => void;
  };
  web: FakeWeb;
  systemPrompt: {
    section(section: FakePromptSection): () => void;
    getSectionOrder(name: string): number;
  };
  on(event: string, handler: Handler): void;
  inject(deps: readonly string[], callback: (scope: FakeContext) => unknown): () => void;
  effect(callback: () => unknown): () => void;
  get: (name: string) => unknown;
  logger: { warn(message: string): void };
  dispose(): void;
}

/** Agent double with a scripted steered list and session events. */
export interface FakeAgent {
  steered: unknown[];
  session: { id: string; header: Record<string, unknown>; snapshotEvents: () => unknown[] };
  options: Record<string, unknown>;
  steer(message: unknown): void;
}

/** Decision returned by the pre-execute or post-execute hooks. */
export interface StepDecision {
  kind?: string;
  reason?: string;
  displayReason?: unknown;
  content?: unknown;
}

/** One message of the pre-step decision. */
export interface PreStepMessage {
  id?: string;
  role?: string;
  source?: { kind?: string; form?: string; summary?: string };
  content?: string | Array<{ type?: string; text?: string; [key: string]: unknown }>;
}

/** Decision returned by the pre-step hook. */
export interface PreStepResult {
  kind?: string;
  messages?: PreStepMessage[];
}

/** Result shape read by the selftest assertions. */
export interface ToolResult {
  action?: string;
  reason?: string;
  choice?: string;
  certainty?: number;
  threshold?: number;
  verdict?: string;
  unsupported?: number;
  candidates?: number;
  judged?: number;
  blocks?: Array<{ index: number; action?: string; label?: string; certainty?: number; excerpt?: string }>;
  resolved?: boolean;
  tools?: Array<{ name: string; probability: number; certainty: number }>;
  skills?: Array<{ name: string; probability: number; certainty: number }>;
  offered?: number;
  evaluated?: number;
  model?: string;
  answers?: Record<string, unknown>;
  notInspected?: boolean;
  note?: string;
  [key: string]: unknown;
}

/** One JSONL case and its expected observation. */
export interface TestCase {
  name?: string;
  tool: string;
  command?: string;
  events?: unknown[];
  content?: string;
  url?: string;
  turn?: number;
  args?: Record<string, unknown>;
  pick?: string[];
  expect?: Record<string, unknown>;
}

/** Response double of the route tests. */
export interface RouteTestResponse {
  statusCode: number;
  headers: Record<string, string>;
  setHeader(name: string, value: string): void;
  end(body: string): void;
}

/** Answer captured from the route handler. */
export interface RouteAnswer {
  status: number;
  body: Record<string, unknown> | undefined;
}
