/**
 * Adapter for any OpenAI-compatible chat API.
 *
 * The reference providers (Command Code's `/systemone`, and decision models in
 * general) answer with probabilities directly. Most APIs do not: they answer
 * with chat. This adapter asks a chat model for the same typed answer as JSON
 * and normalizes it back into the shape the gates consume.
 *
 * Honest limitation: a chat model's numbers are prompted, not calibrated. They
 * are useful for thresholds, not for measurements. Prefer a decision endpoint
 * when one exists.
 *
 * @module @kara/dsh-systemone-tools/adapters/openai
 */
import { tunables } from '../config-loader.js';
import type {
  AnswerMap,
  ListModelsOptions,
  ProviderAnswer,
  ProviderResponse,
  Question,
  Questions,
} from '../types.js';

export const id = 'openai';

/** Where this adapter posts when the configuration leaves `baseURL` empty. */
export const defaultBaseURL = 'https://api.openai.com/v1';

/** The model this adapter asks for by default. */
export const defaultModel = 'gpt-4o-mini';

const SYSTEM = [
  'You are a decision scorer inside an agent harness. You receive a STATE and typed QUESTIONS about it.',
  '',
  'Rules:',
  '- Answer with one JSON object. No prose, no code fences, no explanation.',
  '- Every probability is between 0 and 1. Choice probabilities sum to 1 across the named criteria.',
  '- confidence is your own certainty about that answer, 0 to 1.',
  '- Judge only what the state shows. If the state lacks what a question asks about, say so with low confidence instead of inventing evidence.',
  '',
  'Answer shape:',
  '{"answers": {"<question name>": <answer>}}',
  '',
  'Answer per question type:',
  '- score: {"type":"score","score":<number>,"confidence":<number>}, where the lowest criterion is 0 and the highest is 3.',
  '- noul: {"type":"noul","noul":<probability of yes>,"confidence":<number>}.',
  '- choice: {"type":"choice","probabilities":{"<criterion>":<number>},"confidence":<number>}.',
].join('\n');

/** Narrow a JSON value to an object record. */
function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

/** Clamp one numeric value into a 0..1 range. */
function clamp01(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

/**
 * Render the typed questions as prompt text.
 *
 * @param questions - question specs sent to the endpoint.
 * @returns prompt block listing each question and its criteria.
 */
export function describeQuestions(questions: Questions): string {
  const lines = ['QUESTIONS:'];
  for (const [name, spec] of Object.entries(questions)) {
    lines.push(`- ${name} (${spec.type}): ${spec.instructions}`);
    if (spec.criteria !== undefined && !Array.isArray(spec.criteria)) {
      for (const [criterion, meaning] of Object.entries(spec.criteria)) lines.push(`  - ${criterion}: ${meaning}`);
    } else if (Array.isArray(spec.criteria)) {
      spec.criteria.forEach((criterion, index) => lines.push(`  - ${index}: ${criterion}`));
    }
  }
  return lines.join('\n');
}

/** Message content may be a string or an array of text parts. */
function contentText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .map((part: unknown) => {
      if (typeof part === 'string') return part;
      const record = asRecord(part);
      return record !== undefined && record.type === 'text' && typeof record.text === 'string' ? record.text : '';
    })
    .filter(Boolean)
    .join('\n');
}

/** Strip a fenced block, which chat models add even when told not to. */
function unfence(text: unknown): string {
  const trimmed = String(text ?? '').trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return match === null ? trimmed : (match[1] ?? trimmed);
}

/** Read one numeric field normalized to 0..1. */
function unitNumber(value: unknown): number | undefined {
  const number = Number(value);
  if (!Number.isFinite(number)) return undefined;
  return clamp01(number);
}

/** Normalize one raw provider answer against its question spec. */
function normalizeAnswer(spec: Question, answerValue: unknown): ProviderAnswer | undefined {
  const answer = asRecord(answerValue);
  if (answer === undefined) return undefined;
  const confidence = Number(answer.confidence);
  const withConfidence = Number.isFinite(confidence) ? { confidence: clamp01(confidence) } : {};

  if (spec.type === 'score') {
    const score = Number(answer.score);
    if (!Number.isFinite(score)) return undefined;
    return { type: 'score', score: Math.min(3, Math.max(0, score)), ...withConfidence };
  }
  if (spec.type === 'noul') {
    const noul = Number(answer.noul);
    if (!Number.isFinite(noul)) return undefined;
    return { type: 'noul', noul: clamp01(noul), ...withConfidence };
  }

  const probabilities: Record<string, number> = {};
  const criteria = Array.isArray(spec.criteria)
    ? spec.criteria
    : Object.keys(spec.criteria ?? {});
  const rawProbabilities = asRecord(answer.probabilities);
  for (const criterion of criteria) {
    const value = Number(rawProbabilities?.[criterion] ?? answer[criterion]);
    if (Number.isFinite(value) && value > 0) probabilities[criterion] = clamp01(value);
  }
  const total = Object.values(probabilities).reduce((sum, value) => sum + value, 0);
  if (total <= 0) return undefined;
  for (const criterion of Object.keys(probabilities)) {
    const current = probabilities[criterion] ?? 0;
    probabilities[criterion] = Math.round((current / total) * 1000) / 1000;
  }
  return { type: 'choice', probabilities, ...withConfidence };
}

/**
 * Turn a chat model's answer into the typed shape, dropping what it got wrong
 * so the calling gate can fall back honestly.
 *
 * @param questions - question specs sent to the endpoint.
 * @param answers - parsed JSON object returned by the chat model.
 * @returns normalized answers keyed by question name.
 */
export function normalize(questions: Questions, answers: unknown): AnswerMap {
  const record = asRecord(answers);
  const result: AnswerMap = {};
  if (record === undefined) return result;
  for (const [name, spec] of Object.entries(questions)) {
    const normalized = normalizeAnswer(spec, record[name]);
    if (normalized !== undefined) result[name] = normalized;
  }
  return result;
}

/**
 * Ask one state the typed questions through chat completions.
 *
 * @param options - API root, key, model, deadline, state, questions, JSON mode and signal.
 * @returns normalized provider response.
 */
export async function ask(options: {
  baseURL?: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
  state: string;
  questions: Questions;
  jsonMode?: boolean;
  signal?: AbortSignal;
}): Promise<ProviderResponse> {
  const { baseURL, apiKey, model, timeoutMs, state, questions, jsonMode, signal } = options;
  const root = typeof baseURL === 'string' && baseURL.length > 0 ? baseURL.replace(/\/+$/, '') : defaultBaseURL;
  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: 'system', content: SYSTEM },
      { role: 'user', content: `${describeQuestions(questions)}\n\nSTATE:\n${state}` },
    ],
  };
  if (jsonMode !== false) body.response_format = { type: 'json_object' };

  const deadline = AbortSignal.timeout(timeoutMs);
  const composed = signal === undefined ? deadline : AbortSignal.any([signal, deadline]);

  const response = await fetch(`${root}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: composed,
  });
  const text = await response.text();
  if (!response.ok) {
    const error = new Error(`chat ${response.status}: ${text.slice(0, 300)}`);
    throw Object.assign(error, { status: response.status });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(text) as unknown;
  } catch (error) {
    throw new Error(`chat answered non-JSON: ${text.slice(0, 200)}`, { cause: error });
  }
  const payloadRecord = asRecord(payload);
  const choices = payloadRecord?.choices;
  const firstChoice = Array.isArray(choices) ? asRecord(choices[0]) : undefined;
  const message = asRecord(firstChoice?.message);
  const content = contentText(message?.content);
  let parsed: unknown;
  try {
    parsed = JSON.parse(unfence(content)) as unknown;
  } catch (error) {
    throw new Error(`chat answered without a JSON object: ${content.slice(0, 200)}`, { cause: error });
  }
  const parsedRecord = asRecord(parsed);
  const answers = normalize(questions, asRecord(parsedRecord?.answers) ?? parsed);
  if (Object.keys(answers).length === 0) {
    throw new Error('chat answered without any usable answer');
  }
  return {
    model: typeof payloadRecord?.model === 'string' ? payloadRecord.model : model,
    answers,
    usage: payloadRecord?.usage,
  };
}

/**
 * List the models the chat API exposes.
 *
 * @param options - API root, key and optional timeout.
 * @returns model ids with their raw rows.
 */
export async function listModels(
  options: ListModelsOptions,
): Promise<{ id: string; raw: unknown }[]> {
  const { baseURL, apiKey, timeoutMs } = options;
  const root = typeof baseURL === 'string' && baseURL.length > 0 ? baseURL.replace(/\/+$/, '') : defaultBaseURL;
  const response = await fetch(`${root}/models`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(timeoutMs ?? tunables.modelsRoute.providerTimeoutMs),
  });
  if (!response.ok) throw new Error(`models ${response.status}`);
  const payload: unknown = await response.json();
  const list = Array.isArray(payload)
    ? payload
    : asRecord(payload) !== undefined && Array.isArray(asRecord(payload)?.data)
      ? (asRecord(payload)?.data as unknown[])
      : [];
  return list.flatMap((model) => {
    const record = asRecord(model);
    return record !== undefined && typeof record.id === 'string'
      ? [{ id: record.id, raw: model }]
      : [];
  });
}
