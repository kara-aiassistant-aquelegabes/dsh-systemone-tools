/**
 * Provider boundary.
 *
 * Every gate asks the same question: given one state, what do the typed
 * questions score? How that travels is the adapter's business. A decision
 * endpoint answers with probabilities; a chat API answers with text that has to
 * be asked for JSON. The gates never see the difference.
 *
 * Adding a provider means adding one module under `adapters/` with `id`, `ask`
 * and `listModels`, then registering it here.
 *
 * @module @kara/dsh-systemone-tools/ask
 */
import * as systemone from './adapters/systemone.js';
import * as openai from './adapters/openai.js';
import type { ListModelsOptions, ProviderAdapter, ProviderResponse, Questions } from './types.js';

const ADAPTERS: Record<string, ProviderAdapter> = { systemone, openai };

/** Provider ids this build ships. */
export const PROVIDERS = Object.keys(ADAPTERS);

/**
 * Resolve the adapter for a provider id.
 *
 * @param provider - provider id from the configuration.
 * @returns the adapter, defaulting to the calibrated decision endpoint.
 */
export function adapterFor(provider?: string): ProviderAdapter {
  return (provider !== undefined ? ADAPTERS[provider] : undefined) ?? ADAPTERS.systemone!;
}

/**
 * Endpoint the adapter uses when the configuration leaves `baseURL` empty.
 *
 * @param provider - provider id.
 * @returns default base URL.
 */
export function defaultBaseURL(provider?: string): string {
  return adapterFor(provider).defaultBaseURL;
}

/**
 * Model the adapter uses when the configuration leaves `model` empty.
 *
 * @param provider - provider id.
 * @returns default model id.
 */
export function defaultModel(provider?: string): string {
  return adapterFor(provider).defaultModel;
}

/**
 * Ask one state a set of typed questions through the configured provider.
 *
 * @param options - adapter options plus `provider`.
 * @returns normalized provider response.
 */
export async function ask(
  options: {
    provider?: string;
    baseURL?: string;
    apiKey: string;
    model: string;
    timeoutMs: number;
    state: string;
    questions: Questions;
    jsonMode?: boolean;
    signal?: AbortSignal;
  },
): Promise<ProviderResponse> {
  return adapterFor(options.provider).ask(options);
}

/**
 * List the models the configured provider exposes.
 *
 * @param options - provider, base URL, key and timeout.
 * @returns model ids with their raw rows.
 */
export async function listModels(
  options: ListModelsOptions & { provider?: string },
): Promise<{ id: string; raw: unknown }[]> {
  return adapterFor(options.provider).listModels(options);
}
