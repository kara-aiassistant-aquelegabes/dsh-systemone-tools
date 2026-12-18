/**
 * Human request extraction for pre-step gates.
 *
 * DSH notices can reuse `source.kind: "user"` without a human typing them.
 * The fit gates share this filter so only real user-authored text triggers
 * a scoring call.
 */
import type { PreStepMessage } from '../types.js';
/** DSH notices that reuse `source.kind: "user"` but were not typed by a human. */
export declare const SYNTHETIC_USER_NOTICES: RegExp[];
/**
 * Extract user-authored text from the claimed messages, ignoring notices.
 *
 * @param messages - messages of the pre-step payload.
 * @returns joined human request text.
 */
export declare function humanRequestOf(messages: readonly PreStepMessage[] | undefined): string;
