/**
 * Audit log for decisions.
 *
 * One JSONL line per judgement: tool, action, certainty, thresholds and the
 * hash of the state. The state itself is never logged, because it is built
 * from session content.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** Current UTC date as YYYY-MM-DD, the log file name stem. */
function day(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Build a recorder that appends one entry to the daily JSONL file.
 *
 * @param dir - log directory, created on demand.
 * @param enabled - configuration switch.
 * @returns recorder that never throws into a turn.
 */
export function makeRecorder(dir: string, enabled: boolean): (entry: Record<string, unknown>) => void {
  /** Append one entry to the daily JSONL file, never throwing into the turn. */
  function record(entry: Record<string, unknown>): void {
    if (!enabled) return;
    try {
      fs.mkdirSync(dir, { recursive: true });
      const line = JSON.stringify({ at: new Date().toISOString(), ...entry });
      fs.appendFileSync(path.join(dir, `${day()}.jsonl`), `${line}\n`);
    } catch {
      // Logging must never break a turn, so the write failure is swallowed here.
    }
  }
  return record;
}

/**
 * Hash one state text for the audit log.
 *
 * @param state - state sent to the provider.
 * @returns short hex digest.
 */
export function stateHash(state: string): string {
  return crypto.createHash('sha256').update(state).digest('hex').slice(0, 16);
}

/**
 * Where the audit log goes when the configuration leaves the directory empty.
 *
 * @param config - effective plugin configuration.
 * @returns configured directory or the temp default.
 */
export function logDirOf(config: { log?: { dir?: unknown } }): string {
  const configured = config.log?.dir;
  return typeof configured === 'string' && configured.length > 0
    ? configured
    : path.join(os.tmpdir(), 'systemone-logs');
}
