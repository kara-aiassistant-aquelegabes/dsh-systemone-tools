/**
 * Session event and agent helpers shared by the gates.
 *
 * Every helper tolerates a missing agent or a failing session accessor and
 * reports the failure to the logger it receives, so one malformed session
 * never disables a gate silently.
 */
import { tunables } from './config-loader.js';
import { textOf } from './state.js';
import type { AgentLike, Logger, SessionEvent } from './types.js';

/** Format an unknown thrown value as one message line. */
function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Session events, bounded to the recent tail.
 *
 * @param agent - claimed agent, when present.
 * @param logger - optional logger for a failing session accessor.
 * @returns recent events in order.
 */
export function eventsOf(agent: AgentLike | undefined, logger?: Logger): SessionEvent[] {
  try {
    const all = agent?.session?.snapshotEvents?.(0) ?? [];
    return Array.isArray(all) ? (all as SessionEvent[]).slice(-tunables.eventTail) : [];
  } catch (error) {
    logger?.warn?.(`session events unavailable: ${describeError(error)}`);
    return [];
  }
}

/**
 * The last assistant text of one turn, raw.
 *
 * @param events - session events.
 * @param turn - turn number to keep.
 * @returns last assistant text of that turn.
 */
export function finalAssistantText(events: readonly SessionEvent[], turn: number): string {
  let text = '';
  for (const event of events) {
    const data = event.data ?? {};
    if (event.type !== 'assistant/message') continue;
    const eventTurn = data.turn ?? event.turn;
    if (eventTurn !== undefined && eventTurn !== turn) continue;
    const value = textOf(data.message?.content);
    if (value.trim().length > 0) text = value;
  }
  return text;
}

/**
 * Working directory of an agent session.
 *
 * @param agent - claimed agent.
 * @param logger - optional logger for a failing session accessor.
 * @returns working directory or the process directory.
 */
export function cwdOf(agent: AgentLike | undefined, logger?: Logger): string {
  try {
    return agent?.options?.cwd ?? agent?.session?.header?.cwd ?? process.cwd();
  } catch (error) {
    logger?.warn?.(`session cwd unavailable: ${describeError(error)}`);
    return process.cwd();
  }
}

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
export function isSubagent(agent: AgentLike | undefined, logger?: Logger): boolean {
  try {
    const header = agent?.session?.header;
    if (header?.origin === 'subagent') return true;
    if (Number(header?.delegationDepth) > 0) return true;
    return Number(agent?.options?.subagentDepth) > 0;
  } catch (error) {
    logger?.warn?.(`session subagent check unavailable: ${describeError(error)}`);
    return false;
  }
}
