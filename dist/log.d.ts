/**
 * Build a recorder that appends one entry to the daily JSONL file.
 *
 * @param dir - log directory, created on demand.
 * @param enabled - configuration switch.
 * @returns recorder that never throws into a turn.
 */
export declare function makeRecorder(dir: string, enabled: boolean): (entry: Record<string, unknown>) => void;
/**
 * Hash one state text for the audit log.
 *
 * @param state - state sent to the provider.
 * @returns short hex digest.
 */
export declare function stateHash(state: string): string;
/**
 * Where the audit log goes when the configuration leaves the directory empty.
 *
 * @param config - effective plugin configuration.
 * @returns configured directory or the temp default.
 */
export declare function logDirOf(config: {
    log?: {
        dir?: unknown;
    };
}): string;
