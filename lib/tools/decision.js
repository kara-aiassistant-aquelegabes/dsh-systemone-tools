/**
 * Free consultation.
 *
 * The three gates ask fixed questions about state the plugin assembles itself.
 * This one is the opposite: the caller writes both the situation and the
 * question, and the plugin only checks the shape, sends it, and turns the
 * probabilities into one of two actions. No hook, no transcript, no policy over
 * anything the caller did not pass.
 *
 * Two shapes, inferred from the arguments instead of declared:
 * - with `options`, a `choice` question: the probability mass over the named
 *   alternatives;
 * - without, a `noul` question: the calibrated probability of yes.
 *
 * Certainty is the model's own `confidence` when it reports one. A `noul`
 * answer carries no confidence field on the reference provider (measured
 * 2026-12-04: `{"type":"noul","noul":0.3}`), so there the distance from a coin
 * flip, `|2p-1|`, stands in for it.
 */

import { clip } from '../state.js';
import { certaintyOf, pct } from '../policy.js';

export const id = 'decision';

/** Question name the plugin owns; the endpoint echoes it back as the answer key. */
export const QUESTION = 'decisao';

/** Default certainty floor when the configuration carries none. */
const DEFAULT_CONFIRM_BELOW = 0.65;

/** Three decimals keep the wire numbers readable without inventing precision. */
const round = (value) => (typeof value === 'number' ? Math.round(value * 1000) / 1000 : value);

const clamp01 = (value) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));

/**
 * Build the typed question set the endpoint expects.
 *
 * The caller's wording travels verbatim, so a question written in Portuguese
 * stays Portuguese. Only the `noul` shape gains one line, because the endpoint
 * has to be told that the probability it returns is the probability of yes.
 *
 * @param {object} options
 * @param {string} options.question
 * @param {{id: string, meaning: string}[]|undefined} options.options
 * @returns {object} `{ decisao: { type, instructions, criteria? } }`
 */
export function buildQuestions({ question, options }) {
  const instructions = String(question ?? '').trim();
  if (Array.isArray(options) && options.length > 0) {
    const criteria = {};
    for (const option of options) criteria[option.id] = option.meaning.length > 0 ? option.meaning : option.id;
    return { [QUESTION]: { type: 'choice', instructions, criteria } };
  }
  return {
    [QUESTION]: {
      type: 'noul',
      instructions: `${instructions}\nAnswer with the probability of yes.`,
      // Measured 2026-12-06: the same yes/no with a written pair moved from
      // 0.060 to 0.030 of probability of yes. The caller writes the question;
      // these two lines only pin what counts as either side of it.
      criteria: {
        true: 'the state supports a yes, on the plain reading of the question',
        false: 'the state supports a no, or does not support a yes at all',
      },
    },
  };
}

/**
 * The state is exactly what the caller passed, bounded.
 *
 * @param {object} options
 * @param {string} options.state
 * @param {number} options.maxChars
 * @returns {string}
 */
export function buildState({ state, maxChars }) {
  return `SITUATION:\n${clip(state, maxChars)}`;
}

/**
 * Shape check that runs before any provider call.
 *
 * A rejected call costs nothing and says what to fix, which is the whole point:
 * every bad argument here would otherwise be a paid round trip.
 *
 * @param {{state?: string, question?: string, options?: unknown}} args
 * @param {object} config - `free` section.
 * @returns {{ok: true, options: {id: string, meaning: string}[]|undefined}|{ok: false, reason: string}}
 */
export function validate(args, config) {
  const state = String(args?.state ?? '').trim();
  if (state.length === 0) return { ok: false, reason: 'empty state: describe the situation before consulting' };

  const question = String(args?.question ?? '').trim();
  if (question.length === 0) return { ok: false, reason: 'empty question: say what is to be decided' };

  const raw = args?.options;
  if (raw === undefined || raw === null) return { ok: true, options: undefined };
  if (!Array.isArray(raw)) return { ok: false, reason: 'options must be a list of { id, meaning }' };

  const max = typeof config?.maxOptions === 'number' ? config.maxOptions : 6;
  if (raw.length === 1) {
    return { ok: false, reason: 'options with a single item is not a decision: use two or more, or omit it for yes/no' };
  }
  if (raw.length > max) return { ok: false, reason: `options has ${raw.length} items and the ceiling is ${max}` };

  const seen = new Set();
  const options = [];
  for (const entry of raw) {
    const identifier = String(entry?.id ?? '').trim();
    if (identifier.length === 0) return { ok: false, reason: 'every option needs an id' };
    const key = identifier.toLowerCase();
    if (seen.has(key)) return { ok: false, reason: `repeated id in options: ${identifier}` };
    seen.add(key);
    options.push({ id: identifier, meaning: clip(String(entry?.meaning ?? '').trim(), 300) });
  }
  return { ok: true, options };
}

/**
 * Turn the typed answer into one decision.
 *
 * @param {object} answers - `answers` of the provider response.
 * @param {object} options
 * @param {string} options.question - the caller's question, quoted back in the reason.
 * @param {number} [options.confirmBelow]
 * @param {'confirm'|'return'} [options.onLowConfidence]
 * @returns {{action: string, choice?: string, probability?: number, probabilities?: object, certainty?: number, threshold: number, reason?: string}}
 */
export function decide(answers, { question, confirmBelow, onLowConfidence }) {
  const threshold = typeof confirmBelow === 'number' ? confirmBelow : DEFAULT_CONFIRM_BELOW;
  const typed = answers?.[QUESTION];
  if (typed === null || typeof typed !== 'object') {
    return { action: 'unavailable', threshold, reason: 'the provider answered without the decision question' };
  }

  const { probabilities, choice } = shape(typed);
  if (choice === null) {
    return { action: 'unavailable', threshold, reason: 'answer without usable probabilities' };
  }

  const certainty = round(certaintyOf(typed));
  const probability = probabilities[choice];
  if (onLowConfidence === 'return' || certainty >= threshold) {
    return { action: 'decided', choice, probability, probabilities, certainty, threshold };
  }

  const ranked = Object.entries(probabilities)
    .sort((left, right) => right[1] - left[1])
    .slice(0, 2)
    .map(([label, value]) => `${label} (${pct(value)})`)
    .join(' vs ');

  return {
    action: 'confirm',
    choice,
    probability,
    probabilities,
    certainty,
    threshold,
    reason:
      `Certainty ${pct(certainty)} below the threshold ${pct(threshold)}. The most likely answer was ${ranked}. ` +
      `Do not decide on your own: use ask_user_question to confirm "${clip(question, 240)}" before acting.`,
  };
}

/**
 * Read one typed answer as a label-probability map plus the winning label.
 *
 * @param {object} typed - one entry of `answers`.
 * @returns {{probabilities: object, choice: string|null}}
 */
function shape(typed) {
  if (typed.type === 'noul' || (typed.type !== 'choice' && typeof typed.noul === 'number')) {
    const yes = round(clamp01(typed.noul));
    return { probabilities: { sim: yes, nao: round(1 - yes) }, choice: yes >= 0.5 ? 'sim' : 'nao' };
  }

  const probabilities = {};
  for (const [label, value] of Object.entries(typed.probabilities ?? {})) {
    if (typeof value === 'number' && Number.isFinite(value)) probabilities[label] = round(clamp01(value));
  }
  if (Object.keys(probabilities).length === 0) return { probabilities, choice: null };

  if (typeof typed.choice === 'string' && probabilities[typed.choice] !== undefined) {
    return { probabilities, choice: typed.choice };
  }
  const [best] = Object.entries(probabilities).sort((left, right) => right[1] - left[1]);
  return { probabilities, choice: best?.[0] ?? null };
}
