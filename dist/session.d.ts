import type { AgentLike, Logger, SessionEvent } from './types.js';
/**
 * Session events, bounded to the recent tail.
 *
 * @param agent - claimed agent, when present.
 * @param logger - optional logger for a failing session accessor.
 * @returns recent events in order.
 */
export declare function eventsOf(agent: AgentLike | undefined, logger?: Logger): SessionEvent[];
/**
 * The last assistant text of one turn, raw.
 *
 * @param events - session events.
 * @param turn - turn number to keep.
 * @returns last assistant text of that turn.
 */
export declare function finalAssistantText(events: readonly SessionEvent[], turn: number): string;
/**
 * Working directory of an agent session.
 *
 * @param agent - claimed agent.
 * @param logger - optional logger for a failing session accessor.
 * @returns working directory or the process directory.
 */
export declare function cwdOf(agent: AgentLike | undefined, logger?: Logger): string;
/**
 * Whether an agent drives a subagent session.
 *
 * DSH marks a subagent session in its durable header with `origin: "subagent"`
 * and a delegation depth of at least one. The runtime option is a fallback for
 * a test double or a partially restored session. A missing agent is never
 * treated as a subagent, so an unidentifiable call keeps its gate.
 *
 * @param agent - claimed agent.
 * @param logger - optional logger for a failing session accessor.
 * @returns true when the session is a subagent.
 */
export declare function isSubagent(agent: AgentLike | undefined, logger?: Logger): boolean;
