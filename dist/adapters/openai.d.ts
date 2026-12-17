import type { AnswerMap, ListModelsOptions, ProviderResponse, Questions } from '../types.js';
export declare const id = "openai";
/** Where this adapter posts when the configuration leaves `baseURL` empty. */
export declare const defaultBaseURL = "https://api.openai.com/v1";
/** The model this adapter asks for by default. */
export declare const defaultModel = "gpt-4o-mini";
/**
 * Render the typed questions as prompt text.
 *
 * @param questions - question specs sent to the endpoint.
 * @returns prompt block listing each question and its criteria.
 */
export declare function describeQuestions(questions: Questions): string;
/**
 * Turn a chat model's answer into the typed shape, dropping what it got wrong
 * so the calling gate can fall back honestly.
 *
 * @param questions - question specs sent to the endpoint.
 * @param answers - parsed JSON object returned by the chat model.
 * @returns normalized answers keyed by question name.
 */
export declare function normalize(questions: Questions, answers: unknown): AnswerMap;
/**
 * Ask one state the typed questions through chat completions.
 *
 * @param options - API root, key, model, deadline, state, questions, JSON mode and signal.
 * @returns normalized provider response.
 */
export declare function ask(options: {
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
 * List the models the chat API exposes.
 *
 * @param options - API root, key and optional timeout.
 * @returns model ids with their raw rows.
 */
export declare function listModels(options: ListModelsOptions): Promise<{
    id: string;
    raw: unknown;
}[]>;
