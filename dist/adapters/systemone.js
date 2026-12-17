/**
 * Adapter for the System One decision endpoint.
 *
 * `POST /systemone` takes a free-text `state` plus typed `questions` and
 * answers with calibrated probabilities only. It never streams and never
 * produces text, so every gate turns probabilities into a policy decision on
 * its own.
 *
 * Reference provider: Command Code, `POST https://api.commandcode.ai/provider/v1/systemone`
 * with `{ model, state, questions }` and `{ answers }` back.
 *
 * @module @kara/dsh-systemone-tools/adapters/systemone
 */
import crypto from 'node:crypto';
import { tunables } from '../config-loader.js';
export const id = 'systemone';
/** Where this adapter posts when the configuration leaves `baseURL` empty. */
export const defaultBaseURL = 'https://api.commandcode.ai/provider/v1/systemone';
/** The model this adapter is calibrated for. */
export const defaultModel = 'typesafe/jev';
/**
 * Decision models this endpoint serves, for the selector.
 *
 * `GET /models` on the reference provider answers with the chat catalogue and
 * never lists a decision model (measured 17/11/2026 and again 07/12/2026: 112
 * ids, no `jev`), so the route cannot discover them. This short list is what
 * the endpoint is known to serve; it is a claim about the adapter, not a fact
 * read from the wire.
 */
export const knownModels = ['typesafe/jev', 'typesafe/jev-1.14.0'];
const inFlight = new Map();
/** Short digest of the request body, used only as the single-flight key. */
function digest(value) {
    return crypto.createHash('sha256').update(value).digest('hex').slice(0, 32);
}
/** Narrow a JSON value to an object record before reading fields. */
function asRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? value
        : undefined;
}
/** Read a JSON array response with `data` or `models` wrappers. */
function modelListFrom(payload) {
    if (Array.isArray(payload))
        return payload;
    const record = asRecord(payload);
    if (record === undefined)
        return [];
    if (Array.isArray(record.data))
        return record.data;
    if (Array.isArray(record.models))
        return record.models;
    return [];
}
/**
 * Ask one state a set of typed questions.
 *
 * @param options - endpoint, key, model, deadline, state, questions and signal.
 * @returns normalized provider response.
 */
export async function ask(options) {
    const { baseURL, apiKey, model, timeoutMs, state, questions, signal } = options;
    const url = typeof baseURL === 'string' && baseURL.length > 0 ? baseURL : defaultBaseURL;
    const body = JSON.stringify({ model, state, questions });
    const key = digest(`${model}\u0000${body}`);
    const running = inFlight.get(key);
    if (running !== undefined)
        return running;
    const deadline = AbortSignal.timeout(timeoutMs);
    const composed = signal === undefined ? deadline : AbortSignal.any([signal, deadline]);
    const call = (async () => {
        const response = await fetch(url, {
            method: 'POST',
            headers: { Authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
            body,
            signal: composed,
        });
        const text = await response.text();
        if (!response.ok) {
            const error = new Error(`systemone ${response.status}: ${text.slice(0, 300)}`);
            throw Object.assign(error, { status: response.status });
        }
        let payload;
        try {
            payload = JSON.parse(text);
        }
        catch (error) {
            throw new Error(`systemone answered non-JSON: ${text.slice(0, 200)}`, { cause: error });
        }
        const record = asRecord(payload);
        if (record === undefined || asRecord(record.answers) === undefined) {
            throw new Error('systemone answered without an answers object');
        }
        return {
            model: typeof record.model === 'string' ? record.model : undefined,
            answers: record.answers,
            usage: record.usage,
        };
    })().finally(() => inFlight.delete(key));
    inFlight.set(key, call);
    return call;
}
/**
 * Models the endpoint lists. Decision models may be absent from it: the
 * reference provider answers with its chat catalogue, so an empty or chat-only
 * list is not an error.
 *
 * @param options - endpoint, key and optional timeout.
 * @returns model ids with their raw rows.
 */
export async function listModels(options) {
    const { baseURL, apiKey, timeoutMs } = options;
    const url = `${(baseURL || defaultBaseURL).replace(/\/systemone\/?$/, '')}/models`;
    const response = await fetch(url, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(timeoutMs ?? tunables.modelsRoute.providerTimeoutMs),
    });
    if (!response.ok)
        throw new Error(`models ${response.status}`);
    const payload = await response.json();
    return modelListFrom(payload).flatMap((model) => {
        const record = asRecord(model);
        return record !== undefined && typeof record.id === 'string'
            ? [{ id: record.id, raw: model }]
            : [];
    });
}
/** Clear the single-flight table (tests only). */
export function resetInFlight() {
    inFlight.clear();
}
