/**
 * Sliding one-minute rate window per session.
 *
 * Shared by the free consultation tool and the on-demand tool fit tool so a
 * loop cannot turn into a bill. The timestamp is recorded before the provider
 * call, so parallel tool calls in one step cannot all slip under the ceiling.
 */
import { tunables } from './config-loader.js';

const windows = new Map<string, number[]>();

/**
 * Admit one call, or refuse it when the per-minute ceiling is reached.
 *
 * @param key - session id, or `global` when the call has no agent.
 * @param perMinute - ceiling from the configuration.
 * @returns whether this call may proceed.
 */
export function admit(key: string, perMinute: number): boolean {
  const limit =
    typeof perMinute === 'number' && perMinute > 0
      ? Math.floor(perMinute)
      : tunables.rateLimit.defaultPerMinute;
  const now = Date.now();
  const recent = (windows.get(key) ?? []).filter((at) => now - at < tunables.rateLimit.windowMs);
  if (recent.length >= limit) {
    windows.set(key, recent);
    return false;
  }
  recent.push(now);
  windows.set(key, recent);
  if (windows.size > tunables.rateLimit.maxSessions) {
    const first = windows.keys().next().value;
    if (first !== undefined) windows.delete(first);
  }
  return true;
}

/** Clear the window table (tests only). */
export function resetWindows(): void {
  windows.clear();
}
