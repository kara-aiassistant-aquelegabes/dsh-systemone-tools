import { exaAdapter } from './exa.js';
import { tavilyAdapter } from './tavily.js';
/** Built-in adapters in display order. */
const WEB_SEARCH_ADAPTERS = [tavilyAdapter, exaAdapter];
/**
 * Resolve one built-in search adapter by its kind.
 *
 * @param kind - adapter identifier from a provider entry.
 * @returns the adapter, or undefined when the kind is unknown.
 */
export function getWebSearchAdapter(kind) {
    return WEB_SEARCH_ADAPTERS.find((adapter) => adapter.kind === kind);
}
/**
 * List every built-in search adapter.
 *
 * @returns the adapter list in display order.
 */
export function listWebSearchAdapters() {
    return WEB_SEARCH_ADAPTERS;
}
