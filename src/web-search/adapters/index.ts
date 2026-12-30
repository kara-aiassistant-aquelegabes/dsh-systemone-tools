/**
 * Registry of the built-in web search adapters.
 *
 * @module @kara/dsh-systemone-tools/web-search/adapters/index
 */
import type { WebSearchAdapter } from '../types.js';
import { exaAdapter } from './exa.js';
import { tavilyAdapter } from './tavily.js';

/** Built-in adapters in display order. */
const WEB_SEARCH_ADAPTERS: readonly WebSearchAdapter[] = [tavilyAdapter, exaAdapter];

/**
 * Resolve one built-in search adapter by its kind.
 *
 * @param kind - adapter identifier from a provider entry.
 * @returns the adapter, or undefined when the kind is unknown.
 */
export function getWebSearchAdapter(kind: string): WebSearchAdapter | undefined {
  return WEB_SEARCH_ADAPTERS.find((adapter) => adapter.kind === kind);
}

/**
 * List every built-in search adapter.
 *
 * @returns the adapter list in display order.
 */
export function listWebSearchAdapters(): readonly WebSearchAdapter[] {
  return WEB_SEARCH_ADAPTERS;
}
