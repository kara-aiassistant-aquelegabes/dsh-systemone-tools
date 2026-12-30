/**
 * Shared helpers and dependency contract of the model-callable tools.
 */
import type { JudgeFn } from './judge.js';
import type { WebSearchStatus } from './web-search/types.js';
import type { AgentLike, ConfigShape, SkillRegistryService } from './types.js';

/** JSON value accepted by the tool output schema. */
export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

/** Live handle of the web search registry passed to the configuration tool. */
export interface WebSearchToolHandle {
  status(): WebSearchStatus;
  refresh(): void;
}

/** Dependencies shared by the eight tool definitions. */
export interface ToolDependencies {
  configOf: () => ConfigShape;
  judge: JudgeFn;
  record: (entry: Record<string, unknown>) => void;
  listTools: (agent?: AgentLike) => unknown[];
  skillsOf: () => SkillRegistryService | undefined;
  serviceOf?: (name: string) => unknown;
  webSearch?: WebSearchToolHandle;
  keyReady?: (envName: string) => Promise<boolean>;
}

/**
 * Recursively drop undefined fields so the result satisfies the JSON schema.
 *
 * @param value - freshly built tool result.
 * @returns JSON-safe value.
 */
export function jsonSafe(value: unknown): JsonValue {
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) return value.map(jsonSafe);
  if (typeof value === 'object') {
    const result: { [key: string]: JsonValue } = {};
    for (const [key, child] of Object.entries(value)) {
      if (child !== undefined) result[key] = jsonSafe(child);
    }
    return result;
  }
  return null;
}

/** Round a number to three decimals for the wire. */
export function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** Render a tool result value as pretty JSON text. */
export function renderJson(_args: unknown, value: JsonValue): { type: 'text'; text: string }[] {
  return [{ type: 'text', text: JSON.stringify(value, null, 2) }];
}

/** Cast the harness agent into the narrow structural view the tools use. */
export function agentOf(exec: { agent?: unknown }): AgentLike | undefined {
  return exec.agent as unknown as AgentLike | undefined;
}
