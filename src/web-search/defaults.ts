/**
 * Built-in web search provider entries.
 *
 * Both providers ship disabled so a fresh profile never picks a second search
 * provider by accident; enabling one is an explicit configuration choice.
 *
 * @module @kara/dsh-systemone-tools/web-search/defaults
 */
import { exaAdapter } from './adapters/exa.js';
import { tavilyAdapter } from './adapters/tavily.js';
import type { WebSearchProviderEntryConfig } from './types.js';

/** Stable ids of the built-in search providers. */
export const WEB_SEARCH_BUILTIN_IDS = ['systemone-tavily', 'systemone-exa'] as const;

/** Default configuration entries of the built-in search providers. */
export const WEB_SEARCH_PROVIDER_DEFAULTS: Record<string, WebSearchProviderEntryConfig> = {
  'systemone-tavily': {
    adapter: tavilyAdapter.kind,
    enabled: false,
    title: tavilyAdapter.defaultTitle,
    apiKeyEnv: tavilyAdapter.defaults.apiKeyEnv,
    baseURL: tavilyAdapter.defaults.baseURL,
    options: { ...tavilyAdapter.defaults.options },
  },
  'systemone-exa': {
    adapter: exaAdapter.kind,
    enabled: false,
    title: exaAdapter.defaultTitle,
    apiKeyEnv: exaAdapter.defaults.apiKeyEnv,
    baseURL: exaAdapter.defaults.baseURL,
    options: { ...exaAdapter.defaults.options },
  },
};
