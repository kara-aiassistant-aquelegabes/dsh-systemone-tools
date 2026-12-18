/**
 * Effective gate switches.
 *
 * The master switches in `config.gates` narrow every automatic gate, while
 * each gate section keeps its own switch and its own subagent switch. These
 * helpers keep the combined rule identical across the five gates and tools.
 */
import { isSubagent } from '../session.js';
import type { AgentLike, ConfigShape, Logger } from '../types.js';

/** Names of the automatic gates. */
export type GateName = 'conclusion' | 'bashRisk' | 'injection' | 'toolFit' | 'skillFit';

/**
 * Whether a gate is enabled by the master switch and its own switch.
 *
 * @param config - effective plugin configuration.
 * @param name - gate section name.
 * @returns true when the gate may run.
 */
export function gateEnabled(config: ConfigShape, name: GateName): boolean {
  if (config.gates?.enabled === false) return false;
  return config[name]?.enabled === true;
}

/**
 * Whether a gate applies to one agent call.
 *
 * Root sessions run whenever the gate is enabled. A subagent runs only when
 * both the global subagent master and the gate's own subagent switch allow it.
 *
 * @param config - effective plugin configuration.
 * @param name - gate section name.
 * @param agent - claimed agent, when present.
 * @param logger - optional logger for a failing session accessor.
 * @returns true when the gate applies to this call.
 */
export function gateApplies(
  config: ConfigShape,
  name: GateName,
  agent: AgentLike | undefined,
  logger?: Logger,
): boolean {
  if (!gateEnabled(config, name)) return false;
  if (!isSubagent(agent, logger)) return true;
  return config.gates?.runInSubagents !== false && config[name]?.runInSubagents !== false;
}
