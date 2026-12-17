/**
 * Admit one call, or refuse it when the per-minute ceiling is reached.
 *
 * @param key - session id, or `global` when the call has no agent.
 * @param perMinute - ceiling from the configuration.
 * @returns whether this call may proceed.
 */
export declare function admit(key: string, perMinute: number): boolean;
/** Clear the window table (tests only). */
export declare function resetWindows(): void;
