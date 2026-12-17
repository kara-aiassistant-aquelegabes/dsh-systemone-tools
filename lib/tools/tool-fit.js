/**
 * Tool fit.
 *
 * Scores the tools available in an agent context against a user request. The
 * decision endpoint returns one probability of "yes" per tool, so several
 * tools can fit the same request. The gate turns that into an advisory note
 * in the model context; the on-demand tool returns the same selection.
 */
import { clip } from '../state.js';
import { certaintyOf, yesOf } from '../policy.js';

export const id = 'toolFit';

/** Session-plan and clarification tools that never resolve a task request. */
export const DEFAULT_EXCLUDE = ['todo_write', 'ask_user_question'];

/** Ceiling of tools judged in one provider call. */
export const TOOLS_PER_CALL = 24;

const MAX_DESCRIPTION_CHARS = 160;
const DEFAULT_FIT_ABOVE = 0.65;
const DEFAULT_MAX_TOOLS = 3;
const DEFAULT_CATALOG_CHARS = 8000;

const round = (value) => (typeof value === 'number' ? Math.round(value * 1000) / 1000 : value);

/**
 * Normalize the tools the fitter may recommend.
 *
 * `systemone_decide` (the free consultation) stays in the catalog like every
 * other tool. Only the fitter itself, the program transport and the configured
 * exclusions are removed.
 *
 * @param {readonly object[]} tools - tool definitions from the registry.
 * @param {object} [config] - `toolFit` section.
 * @returns {{name: string, description: string}[]} sorted, deduplicated tools.
 */
export function catalog(tools, config = {}) {
  const excluded = new Set(
    Array.isArray(config?.excludeTools) ? config.excludeTools : DEFAULT_EXCLUDE,
  );
  excluded.add('systemone_tool_fit');
  excluded.add('run_code');

  const seen = new Set();
  const result = [];
  for (const tool of Array.isArray(tools) ? tools : []) {
    const name = typeof tool?.name === 'string' ? tool.name.trim() : '';
    if (name.length === 0 || seen.has(name) || excluded.has(name)) continue;
    seen.add(name);
    const description = String(tool?.description ?? '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_DESCRIPTION_CHARS);
    result.push({ name, description });
  }
  return result.sort((left, right) => left.name.localeCompare(right.name));
}

/**
 * Split a catalog into provider-call batches bounded by count and characters.
 *
 * @param {readonly {name: string, description?: string}[]} items
 * @param {object} [config] - `toolFit` section.
 * @returns {{tools: {name: string, description: string}[], index: number, total: number}[]}
 */
export function batches(items, config = {}) {
  const maxChars =
    typeof config?.maxCatalogChars === 'number' && config.maxCatalogChars >= 1000
      ? config.maxCatalogChars
      : DEFAULT_CATALOG_CHARS;
  const groups = [];
  let current = [];
  let chars = 0;

  for (const item of Array.isArray(items) ? items : []) {
    const lineLength = item.name.length + 2 + String(item.description ?? '').length;
    if (
      current.length > 0 &&
      (current.length >= TOOLS_PER_CALL || chars + lineLength + 1 > maxChars)
    ) {
      groups.push(current);
      current = [];
      chars = 0;
    }
    current.push(item);
    chars += lineLength + 1;
  }
  if (current.length > 0) groups.push(current);

  return groups.map((tools, position) => ({
    tools,
    index: position + 1,
    total: groups.length,
  }));
}

/**
 * @param {object} options
 * @param {string} options.request - user request text.
 * @param {readonly {name: string, description?: string}[]} options.tools - one batch.
 * @param {number} options.index - 1-based batch number.
 * @param {number} options.total - total batches.
 * @param {number} [options.maxRequestChars]
 * @returns {string}
 */
export function buildState({ request, tools, index, total, maxRequestChars = 2000 }) {
  const lines = (Array.isArray(tools) ? tools : []).map(
    (tool, position) =>
      `tool_${position + 1}: ${tool.name}${tool.description ? `: ${tool.description}` : ''}`,
  );
  return [
    'USER REQUEST:',
    clip(String(request ?? '').trim(), maxRequestChars),
    '',
    `AVAILABLE TOOLS (batch ${index} of ${total}):`,
    ...lines,
  ].join('\n');
}

/**
 * @param {readonly {name: string, description?: string}[]} tools
 * @returns {object} typed questions keyed `tool_1`..`tool_n`.
 */
export function buildQuestions(tools) {
  const questions = {};
  (Array.isArray(tools) ? tools : []).forEach((tool, position) => {
    questions[`tool_${position + 1}`] = {
      type: 'noul',
      instructions:
        `The user request in the state can be resolved, fully or in part, by calling tool_${position + 1} ` +
        `(${tool.name}). Answer the probability that this tool should be used for the request.`,
      criteria: {
        true: 'the tool directly helps resolve at least part of the user request',
        false: 'the tool does not help resolve the user request',
      },
    };
  });
  return questions;
}

/**
 * @param {object} answers - provider answers for one batch.
 * @param {readonly {name: string}[]} tools - batch in question order.
 * @param {object} [config] - `toolFit` section.
 * @returns {{name: string, probability: number, certainty: number}[]}
 */
export function pick(answers, tools, config = {}) {
  const threshold =
    typeof config?.fitAbove === 'number' ? config.fitAbove : DEFAULT_FIT_ABOVE;
  const selected = [];
  (Array.isArray(tools) ? tools : []).forEach((tool, position) => {
    const answer = answers?.[`tool_${position + 1}`];
    if (answer === null || typeof answer !== 'object') return;
    const probability = yesOf(answer);
    if (!Number.isFinite(probability) || probability < threshold) return;
    selected.push({
      name: tool.name,
      probability: round(probability),
      certainty: round(certaintyOf(answer)),
    });
  });
  return selected;
}

/**
 * @param {readonly {name: string, probability: number, certainty: number}[][]} lists
 * @param {number} [maxTools]
 * @returns {{name: string, probability: number, certainty: number}[]}
 */
export function mergeSelected(lists, maxTools = DEFAULT_MAX_TOOLS) {
  const best = new Map();
  for (const list of Array.isArray(lists) ? lists : []) {
    for (const entry of Array.isArray(list) ? list : []) {
      const current = best.get(entry.name);
      if (current === undefined || entry.probability > current.probability) {
        best.set(entry.name, entry);
      }
    }
  }
  const limit =
    typeof maxTools === 'number' && maxTools > 0 ? Math.floor(maxTools) : DEFAULT_MAX_TOOLS;
  return [...best.values()]
    .sort(
      (left, right) =>
        right.probability - left.probability || left.name.localeCompare(right.name),
    )
    .slice(0, limit);
}

/**
 * Score every available tool against a request, in bounded parallel batches.
 *
 * @param {object} options
 * @param {readonly object[]} options.tools - tool definitions.
 * @param {string} options.request - user request text.
 * @param {object} [options.config] - `toolFit` section.
 * @param {(tool: string, state: string, questions: object, signal?: AbortSignal) => Promise<object>} options.judge
 * @param {AbortSignal} [options.signal]
 * @param {string} [options.judgeTool]
 * @returns {Promise<{ok: boolean, offered: number, evaluated: number, batches: number, selected: object[], model?: string, reason?: string}>}
 */
export async function scoreTools({
  tools,
  request,
  config = {},
  judge,
  signal,
  judgeTool = 'toolFit',
}) {
  const items = catalog(tools, config);
  const requestText = String(request ?? '').trim();
  if (items.length === 0 || requestText.length === 0) {
    return { ok: true, offered: 0, evaluated: 0, batches: 0, selected: [] };
  }

  const groups = batches(items, config);
  const outcomes = await Promise.all(
    groups.map(async (group) => {
      const state = buildState({
        request: requestText,
        tools: group.tools,
        index: group.index,
        total: group.total,
      });
      const questions = buildQuestions(group.tools);
      try {
        return { group, outcome: await judge(judgeTool, state, questions, signal) };
      } catch (error) {
        return { group, outcome: { failed: String(error?.message ?? error) } };
      }
    }),
  );

  const selected = [];
  let evaluated = 0;
  let answered = 0;
  let model;
  let reason;
  for (const { group, outcome } of outcomes) {
    if (outcome?.answers === undefined) {
      reason = outcome?.skipped ?? outcome?.failed ?? reason;
      continue;
    }
    answered += 1;
    evaluated += group.tools.length;
    if (typeof outcome.model === 'string' && outcome.model.length > 0) model = outcome.model;
    selected.push(pick(outcome.answers, group.tools, config));
  }

  if (answered === 0) {
    return {
      ok: false,
      offered: items.length,
      evaluated: 0,
      batches: groups.length,
      selected: [],
      reason: String(reason ?? 'no answer'),
    };
  }

  return {
    ok: true,
    offered: items.length,
    evaluated,
    batches: groups.length,
    selected: mergeSelected(selected, config.maxTools),
    ...(model === undefined ? {} : { model }),
  };
}
