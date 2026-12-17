/**
 * Free consultation.
 *
 * The four automatic gates ask fixed questions about state the plugin
 * assembles itself. This one is the opposite: the caller writes both the
 * situation and the question, and the plugin only checks the shape, sends it,
 * and turns the probabilities into one of two actions. No hook, no transcript,
 * no policy over anything the caller did not pass.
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
import { DEFAULT_CONFIRM_BELOW } from '../config.js';
import { certaintyOf, pct } from '../policy.js';
import { clip } from '../state.js';
import type { AnswerMap, FreeConfig, ProviderAnswer, Questions } from '../types.js';

/** Tool identifier used in logs and audit records. */
export const id = 'decision';

/** Question name the plugin owns; the endpoint echoes it back as the answer key. */
export const QUESTION = 'decisao';

/** One named alternative of a choice consultation. */
export interface DecisionOption {
  id: string;
  meaning: string;
}

/** Decision returned by the free consultation. */
export interface DecisionResult {
  action: string;
  choice?: string;
  probability?: number;
  probabilities?: Record<string, number>;
  certainty?: number;
  threshold: number;
  reason?: string;
}

/** Round a number to three decimals for the wire. */
const round = (value: number): number => (typeof value === 'number' ? Math.round(value * 1000) / 1000 : value);

/** Clamp an unknown number into the 0..1 range. */
const clamp01 = (value: unknown): number =>
  Math.min(1, Math.max(0, typeof value === 'number' && Number.isFinite(value) ? value : 0));

/**
 * Build the typed question set the endpoint expects.
 *
 * The caller's wording travels verbatim, so a question written in Portuguese
 * stays Portuguese. Only the `noul` shape gains one line, because the endpoint
 * has to be told that the probability it returns is the probability of yes.
 *
 * @param options - caller question and optional named alternatives.
 * @returns the question set keyed by `decisao`.
 */
export function buildQuestions(options: {
  question?: string;
  options?: readonly DecisionOption[] | undefined;
}): Questions {
  const instructions = String(options.question ?? '').trim();
  if (Array.isArray(options.options) && options.options.length > 0) {
    const criteria: Record<string, string> = {};
    for (const option of options.options) {
      criteria[option.id] = option.meaning.length > 0 ? option.meaning : option.id;
    }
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
 * @param options - caller state and character ceiling.
 * @returns bounded state text.
 */
export function buildState(options: { state: string; maxChars: number }): string {
  return `SITUATION:\n${clip(options.state, options.maxChars)}`;
}

/**
 * Shape check that runs before any provider call.
 *
 * A rejected call costs nothing and says what to fix, which is the whole point:
 * every bad argument here would otherwise be a paid round trip.
 *
 * @param args - caller arguments to validate.
 * @param config - free section with the option ceiling.
 * @returns either the normalized options or the rejection reason.
 */
export function validate(
  args: { state?: unknown; question?: unknown; options?: unknown },
  config: Pick<FreeConfig, 'maxOptions'>,
):
  | { ok: true; options: DecisionOption[] | undefined }
  | { ok: false; reason: string } {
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

  const seen = new Set<string>();
  const options: DecisionOption[] = [];
  for (const entry of raw) {
    const record = entry !== null && typeof entry === 'object' ? (entry as Record<string, unknown>) : undefined;
    const identifier = String(record?.id ?? '').trim();
    if (identifier.length === 0) return { ok: false, reason: 'every option needs an id' };
    const key = identifier.toLowerCase();
    if (seen.has(key)) return { ok: false, reason: `repeated id in options: ${identifier}` };
    seen.add(key);
    options.push({ id: identifier, meaning: clip(String(record?.meaning ?? '').trim(), 300) });
  }
  return { ok: true, options };
}

/**
 * Turn the typed answer into one decision.
 *
 * @param answers - answers of the provider response.
 * @param options - caller question, certainty floor and low-confidence behavior.
 * @returns the decision with probabilities and threshold.
 */
export function decide(
  answers: AnswerMap,
  options: { question: string; confirmBelow?: number; onLowConfidence?: 'confirm' | 'return' },
): DecisionResult {
  const threshold = typeof options.confirmBelow === 'number' ? options.confirmBelow : DEFAULT_CONFIRM_BELOW;
  const typed = answers?.[QUESTION];
  if (typed === null || typed === undefined || typeof typed !== 'object') {
    return { action: 'unavailable', threshold, reason: 'the provider answered without the decision question' };
  }

  const { probabilities, choice } = readAnswerShape(typed);
  if (choice === null) {
    return { action: 'unavailable', threshold, reason: 'answer without usable probabilities' };
  }

  const certainty = round(certaintyOf(typed));
  const probability = probabilities[choice];
  if (options.onLowConfidence === 'return' || certainty >= threshold) {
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
      `Do not decide on your own: use ask_user_question to confirm "${clip(options.question, 240)}" before acting.`,
  };
}

/**
 * Read one typed answer as a label-probability map plus the winning label.
 *
 * @param typed - one entry of `answers`.
 * @returns probabilities and the chosen label.
 */
function readAnswerShape(typed: ProviderAnswer): { probabilities: Record<string, number>; choice: string | null } {
  if (typed.type === 'noul' || (typed.type !== 'choice' && typeof typed.noul === 'number')) {
    const yes = round(clamp01(typed.noul));
    return { probabilities: { sim: yes, nao: round(1 - yes) }, choice: yes >= 0.5 ? 'sim' : 'nao' };
  }

  const probabilities: Record<string, number> = {};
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
