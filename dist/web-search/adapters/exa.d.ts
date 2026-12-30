/**
 * Exa search adapter.
 *
 * It builds the strict POST /search request and maps the response into the
 * web seam vocabulary: ranked HTTP(S) sources with joined highlights as
 * snippets, optional source text as summary and no content truncation flag.
 *
 * @module @kara/dsh-systemone-tools/web-search/adapters/exa
 */
import type { WebSearchAdapter } from '../types.js';
/** Exa adapter implementing the web search provider contract. */
export declare const exaAdapter: WebSearchAdapter;
