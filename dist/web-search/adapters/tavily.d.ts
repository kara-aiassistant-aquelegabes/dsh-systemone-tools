/**
 * Tavily search adapter.
 *
 * It builds the strict POST /search request and maps the response into the
 * web seam vocabulary: ranked HTTP(S) sources with snippets and summaries, an
 * optional synthesized answer and no content truncation flag.
 *
 * @module @kara/dsh-systemone-tools/web-search/adapters/tavily
 */
import type { WebSearchAdapter } from '../types.js';
/** Tavily adapter implementing the web search provider contract. */
export declare const tavilyAdapter: WebSearchAdapter;
