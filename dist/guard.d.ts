/**
 * Privacy guard.
 *
 * The gates build their state from session content and the decision endpoint
 * is remote. Private stores never leave the container, so the state is scanned
 * for markers before any call. The check is lexical: a bare value with no
 * file name, path or store id around it does escape. That limit is documented
 * in the README instead of being papered over.
 */
/**
 * Find the first private marker present in a state text.
 *
 * @param state - text about to be sent to the provider.
 * @param markers - private file names, paths and store ids.
 * @returns the first marker found, if any.
 */
export declare function privateMarker(state: string, markers: readonly string[]): string | undefined;
