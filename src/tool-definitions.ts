/**
 * Model-callable System One tools.
 *
 * The gates run by themselves inside the agent loop, so the model never sees
 * them. These tools expose the same judgements on demand: the model hands in
 * the state and reads back the decision. Both paths share `judge()`, so the
 * privacy guard, the circuit breaker and the audit log apply here too.
 */
import type { defineTool } from '@deepseek-ai/dsh-tools';
import { buildAuditToolDefinition } from './tool-audit.js';
import { buildDecideToolDefinition } from './tool-decide.js';
import { buildFitToolDefinitions } from './tool-fit-tools.js';
import { buildGateToolDefinitions } from './tool-gates.js';
import { buildWebSearchConfigToolDefinition } from './tool-web-search.js';
import type { ToolDependencies } from './tool-support.js';

export type { ToolDependencies } from './tool-support.js';

/**
 * Build the eight tool definitions.
 *
 * @param deps - config reader, judge, audit recorder, visible-tool lister and skill registry getter.
 * @returns definitions keyed by tool switch name.
 */
export function buildToolDefinitions(deps: ToolDependencies): Record<string, ReturnType<typeof defineTool>> {
  return {
    ...buildGateToolDefinitions(deps),
    ...buildDecideToolDefinition(deps),
    ...buildFitToolDefinitions(deps),
    ...buildAuditToolDefinition(deps),
    ...buildWebSearchConfigToolDefinition(deps),
  };
}
