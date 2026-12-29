/**
 * Typed questions and answers exchanged with the decision provider.
 *
 * Kept apart from the host structural contracts in `types.ts` so that file
 * stays within the source length ceiling; `types.ts` re-exports these names.
 *
 * @module @kara/dsh-systemone-tools/judge-types
 */
/** One typed answer returned by the decision model. */
export interface ProviderAnswer {
    type?: string;
    noul?: number;
    score?: number;
    confidence?: number;
    probabilities?: Record<string, number>;
    choice?: string;
    [key: string]: unknown;
}
/** Answers keyed by question name. */
export type AnswerMap = Record<string, ProviderAnswer | undefined>;
/** Typed question sent to the decision endpoint. */
export interface Question {
    type: 'score' | 'noul' | 'choice';
    instructions: string;
    criteria?: string[] | Record<string, string>;
}
/** Question set keyed by question name. */
export type Questions = Record<string, Question>;
/** Provider response normalized across both adapters. */
export interface ProviderResponse {
    model?: string;
    answers: AnswerMap;
    usage?: unknown;
}
/** Outcome of one judge call: answers, or the reason it produced none. */
export interface JudgeOutcome {
    answers?: AnswerMap;
    model?: string;
    failed?: string;
    skipped?: string;
    marker?: string;
}
/** One adapter module under adapters/. */
export interface ProviderAdapter {
    id: string;
    defaultBaseURL: string;
    defaultModel: string;
    knownModels?: string[];
    ask(options: AskOptions): Promise<ProviderResponse>;
    listModels(options: ListModelsOptions): Promise<{
        id: string;
        raw: unknown;
    }[]>;
}
/** Options shared by both provider adapters. */
export interface AskOptions {
    baseURL?: string;
    apiKey: string;
    model: string;
    timeoutMs: number;
    state: string;
    questions: Questions;
    jsonMode?: boolean;
    signal?: AbortSignal;
}
/** Options for listing the provider models. */
export interface ListModelsOptions {
    baseURL?: string;
    apiKey: string;
    timeoutMs?: number;
}
