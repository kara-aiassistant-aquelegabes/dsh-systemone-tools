import type { ListModelsOptions, ProviderAdapter, ProviderResponse, Questions } from './types.js';
/** Provider ids this build ships. */
export declare const PROVIDERS: string[];
/**
 * Resolve the adapter for a provider id.
 *
 * @param provider - provider id from the configuration.
 * @returns the adapter, defaulting to the calibrated decision endpoint.
 */
export declare function adapterFor(provider?: string): ProviderAdapter;
/**
 * Endpoint the adapter uses when the configuration leaves `baseURL` empty.
 *
 * @param provider - provider id.
 * @returns default base URL.
 */
export declare function defaultBaseURL(provider?: string): string;
/**
 * Model the adapter uses when the configuration leaves `model` empty.
 *
 * @param provider - provider id.
 * @returns default model id.
 */
export declare function defaultModel(provider?: string): string;
/**
 * Ask one state a set of typed questions through the configured provider.
 *
 * @param options - adapter options plus `provider`.
 * @returns normalized provider response.
 */
export declare function ask(options: {
    provider?: string;
    baseURL?: string;
    apiKey: string;
    model: string;
    timeoutMs: number;
    state: string;
    questions: Questions;
    jsonMode?: boolean;
    signal?: AbortSignal;
}): Promise<ProviderResponse>;
/**
 * List the models the configured provider exposes.
 *
 * @param options - provider, base URL, key and timeout.
 * @returns model ids with their raw rows.
 */
export declare function listModels(options: ListModelsOptions & {
    provider?: string;
}): Promise<{
    id: string;
    raw: unknown;
}[]>;
