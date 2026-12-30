/**
 * Registry of the built-in web search adapters.
 *
 * @module @kara/dsh-systemone-tools/web-search/adapters/index
 */
import type { WebSearchAdapter } from '../types.js';
/**
 * Resolve one built-in search adapter by its kind.
 *
 * @param kind - adapter identifier from a provider entry.
 * @returns the adapter, or undefined when the kind is unknown.
 */
export declare function getWebSearchAdapter(kind: string): WebSearchAdapter | undefined;
/**
 * List every built-in search adapter.
 *
 * @returns the adapter list in display order.
 */
export declare function listWebSearchAdapters(): readonly WebSearchAdapter[];
