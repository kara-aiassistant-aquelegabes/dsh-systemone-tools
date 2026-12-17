/**
 * Model-callable System One tools.
 *
 * The gates run by themselves inside the agent loop, so the model never sees
 * them. These tools expose the same judgements on demand: the model hands in
 * the state and reads back the decision. Both paths share `judge()`, so the
 * privacy guard, the circuit breaker and the audit log apply here too.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import type { JudgeFn } from './judge.js';
import type { AgentLike, ConfigShape } from './types.js';
/** Dependencies shared by the five tool definitions. */
export interface ToolDependencies {
    configOf: () => ConfigShape;
    judge: JudgeFn;
    record: (entry: Record<string, unknown>) => void;
    listTools: (agent?: AgentLike) => unknown[];
}
/**
 * Build the five tool definitions.
 *
 * @param deps - config reader, judge, audit recorder and visible-tool lister.
 * @returns definitions keyed by tool switch name.
 */
export declare function buildToolDefinitions(deps: ToolDependencies): Record<string, ReturnType<typeof defineTool>>;
