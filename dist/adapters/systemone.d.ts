import type { ListModelsOptions, ProviderResponse } from '../types.js';
export declare const id = "systemone";
/** Where this adapter posts when the configuration leaves `baseURL` empty. */
export declare const defaultBaseURL = "https://api.commandcode.ai/provider/v1/systemone";
/** The model this adapter is calibrated for. */
export declare const defaultModel = "typesafe/jev";
/**
 * Decision models this endpoint serves, for the selector.
 *
 * `GET /models` on the reference provider answers with the chat catalogue and
 * never lists a decision model (measured 17/11/2026 and again 07/12/2026: 112
 * ids, no `jev`), so the route cannot discover them. This short list is what
 * the endpoint is known to serve; it is a claim about the adapter, not a fact
 * read from the wire.
 */
export declare const knownModels: string[];
/**
 * Ask one state a set of typed questions.
 *
 * @param options - endpoint, key, model, deadline, state, questions and signal.
 * @returns normalized provider response.
 */
export declare function ask(options: {
    baseURL?: string;
    apiKey: string;
    model: string;
    timeoutMs: number;
    state: string;
    questions: object;
    signal?: AbortSignal;
}): Promise<ProviderResponse>;
/**
 * Models the endpoint lists. Decision models may be absent from it: the
 * reference provider answers with its chat catalogue, so an empty or chat-only
 * list is not an error.
 *
 * @param options - endpoint, key and optional timeout.
 * @returns model ids with their raw rows.
 */
export declare function listModels(options: ListModelsOptions): Promise<{
    id: string;
    raw: unknown;
}[]>;
/** Clear the single-flight table (tests only). */
export declare function resetInFlight(): void;
