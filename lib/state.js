/**
 * State builders.
 *
 * The state is the whole input of a decision, and the gates are only as honest
 * as the text assembled here. Rules that hold for all three:
 *
 * - evidence comes from the raw record (tool arguments and outputs), never from
 *   the agent's own summary;
 * - the state is bounded by a character budget, and the cut never splits a
 *   command in half without saying so;
 * - no private marker reaches the provider (the guard runs after this).
 */

/** @param {string} text @param {number} max */
export function clip(text, max) {
  const value = String(text ?? '');
  if (value.length <= max) return value;
  return `${value.slice(0, max)}\n[...truncated ${value.length - max} chars]`;
}

/**
 * Keep the end of a text instead of the beginning.
 *
 * A command line is read from the start; a command's output is read from the
 * end, where the result and the exit status sit. Measured on 2026-12-07: with
 * the head-keeping clip, a turn with fifteen tool outputs kept 0 to 6 and lost
 * 7 to 14, so a closing claim that cited the last measurement reached the
 * conclusion checker with no evidence behind it at all.
 *
 * @param {string} text @param {number} max
 */
export function clipTail(text, max) {
  const value = String(text ?? '');
  if (value.length <= max) return value;
  return `[...truncated ${value.length - max} chars]\n${value.slice(value.length - max)}`;
}

/**
 * Keep the middle of a text around a needle when it fits nowhere else.
 *
 * A plan approved by the user can be longer than the risk gate's budget for
 * the request. The command that matters usually sits in one section of that
 * plan, so cutting around the command keeps the evidence the model needs.
 *
 * @param {string} text @param {number} max @param {string} [needle]
 */
export function clipAround(text, max, needle) {
  const value = String(text ?? '');
  if (value.length <= max) return value;
  let word = String(needle ?? '');
  let at = word.length > 0 ? value.indexOf(word) : -1;
  if (at < 0 && word.length > 0) {
    const tokens = word
      .split(/\s+/)
      .filter((token) => token.length >= 4)
      .sort((a, b) => b.length - a.length);
    for (const token of tokens) {
      const found = value.indexOf(token);
      if (found >= 0) {
        at = found;
        word = token;
        break;
      }
    }
  }
  if (at < 0) return clip(value, max);
  const half = Math.max(0, Math.floor((max - word.length) / 2));
  const start = Math.max(0, at - half);
  const end = Math.min(value.length, at + word.length + half);
  const prefix = start > 0 ? `[...truncated ${start} chars]\n` : '';
  const suffix = end < value.length ? `\n[...truncated ${value.length - end} chars]` : '';
  return `${prefix}${value.slice(start, end)}${suffix}`;
}

/** @param {unknown} content - message content blocks or plain string. */
export function textOf(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return [];
  return content
    .map((block) => (block?.type === 'text' ? block.text : block?.type === 'image' ? '[image]' : ''))
    .filter(Boolean)
    .join('\n');
}

/**
 * Tool evidence of one turn, in order, plus its final assistant text.
 *
 * @param {readonly object[]} events
 * @param {number} turn
 * @param {readonly string[]} includeTools
 * @returns {{lines: string[], assistant: string}}
 */
function toolCounts(name, includeTools, excludeTools) {
  if (Array.isArray(excludeTools) && excludeTools.includes(name)) return false;
  if (!Array.isArray(includeTools) || includeTools.length === 0) return false;
  return includeTools.includes('*') || includeTools.includes(name);
}

function collect(events, turn, includeTools, excludeTools) {
  const calls = new Map();
  const lines = [];
  let assistant = '';

  for (const event of events) {
    const data = event?.data ?? {};
    const eventTurn = data.turn ?? event.turn;
    if (eventTurn !== undefined && eventTurn !== turn) continue;
    if (event.type === 'tool/call') {
      const args = safeJSON(data.arguments);
      calls.set(data.callId, data.name);
      if (toolCounts(data.name, includeTools, excludeTools)) lines.push(`TOOL ${data.name} ${clip(args, 1200)}`);
    } else if (event.type === 'tool/result') {
      const name = calls.get(data.message?.toolCallId) ?? 'tool';
      if (!toolCounts(name, includeTools, excludeTools)) continue;
      const failed = data.message?.isError === true ? 'FAILED' : 'ok';
      const code = data.error?.code ? ` code=${data.error.code}` : '';
      // Output is read from the end: the result and the exit status live there.
      lines.push(`RESULT ${name} ${failed}${code}: ${clipTail(textOf(data.message?.content), 1400)}`);
    } else if (event.type === 'assistant/message') {
      const text = textOf(data.message?.content);
      if (text.trim().length > 0) assistant = text;
    }
  }

  return { lines, assistant };
}

/**
 * Evidence of the current turn together with the previous turn's tool output.
 *
 * A claim made at the end of turn N often rests on a measurement taken in turn
 * N-1, and the checker used to see only the current turn. Measured on
 * 2026-11-17: it returned `nao_sustentada` at 95% for a summary whose numbers
 * had been measured one turn earlier. The previous turn therefore travels with
 * the current one, in its own budget slice and without its assistant text, so
 * an old claim can never read as evidence.
 *
 * @param {object} options
 * @param {readonly object[]} options.events - session events.
 * @param {number} options.turn - turn number.
 * @param {number} options.budget - character budget.
 * @param {readonly string[]} options.includeTools - tool names that count as evidence.
 * @param {readonly string[]} [options.excludeTools] - tool names never counted, even under `*`.
 * @returns {string}
 */
export function turnEvidence({ events, turn, budget, includeTools, excludeTools }) {
  const current = collect(events, turn, includeTools, excludeTools);
  const previous = turn > 1 ? collect(events, turn - 1, includeTools, excludeTools) : { lines: [], assistant: '' };

  const claim = current.assistant.length > 0 ? `FINAL CLAIM:\n${clip(current.assistant, 1500)}` : 'FINAL CLAIM: (none)';
  const room = Math.max(0, budget - claim.length);
  const previousRoom = Math.min(Math.floor(room * 0.4), 2400);
  const currentRoom = Math.max(0, room - previousRoom);

  // Both slices keep the end. The freshest output is the one a closing claim
  // cites, so saturation has to cost the beginning of the turn, never the tail.
  const previousText =
    previous.lines.length === 0
      ? '(no tool output in the previous turn)'
      : clipTail(previous.lines.join('\n'), previousRoom);
  const currentText =
    current.lines.length === 0 ? '(no tool output in this turn)' : clipTail(current.lines.join('\n'), currentRoom);

  return [
    `TURN ${turn}`,
    `PREVIOUS TURN (${turn - 1}) EVIDENCE:`,
    previousText,
    'CURRENT TURN EVIDENCE:',
    currentText,
    claim,
  ].join('\n');
}

/**
 * The human input that gives a command its scope.
 *
 * The last `user/message` is the usual source, but a user/message event carries
 * the message itself in `data.content`; a plan approval and an answer to
 * `ask_user_question` arrive as `tool/result`, with their text in the matching
 * `tool/call` (the plan markdown, or the question and options). Reading only
 * `user/message` left the risk gate with an empty request for every command
 * the user had approved in a plan or answered through the question tool.
 *
 * @param {object} options
 * @param {readonly object[]} options.events - session events.
 * @param {string} [options.command] - the command being judged, to centre a long plan on it.
 * @param {number} [options.maxChars]
 * @returns {string}
 */
export function requestContext({ events, command, maxChars = 2000 }) {
  const list = Array.isArray(events) ? events : [];
  const calls = new Map();
  for (const event of list) {
    if (event?.type !== 'tool/call') continue;
    const data = event.data ?? {};
    calls.set(data.callId, { name: data.name, arguments: data.arguments });
  }

  for (let index = list.length - 1; index >= 0; index -= 1) {
    const event = list[index];
    if (event?.type === 'user/message') {
      const text = textOf(event.data?.content ?? event.data?.message?.content);
      if (text.trim().length > 0) return `USER REQUEST:\n${clip(text, maxChars)}`;
      continue;
    }
    if (event?.type !== 'tool/result') continue;
    const data = event.data ?? {};
    const message = data.message ?? data;
    const call = calls.get(message?.toolCallId ?? data.toolCallId);
    if (call === undefined) continue;
    const resultText = textOf(message?.content);

    if (call.name === 'exit_plan_mode') {
      if (message?.isError === true || !/Plan approved/i.test(resultText)) continue;
      let plan = '';
      try {
        const parsed = JSON.parse(String(call.arguments ?? ''));
        plan = String(parsed?.plan ?? '');
      } catch {
        plan = String(call.arguments ?? '');
      }
      if (plan.trim().length === 0) continue;
      return `USER-APPROVED PLAN:\n${clipAround(plan, Math.max(200, maxChars - 24), command)}`;
    }

    if (call.name === 'ask_user_question') {
      let questionText = '';
      try {
        const parsed = JSON.parse(String(call.arguments ?? ''));
        const questions = Array.isArray(parsed?.questions) ? parsed.questions : [];
        let answer = resultText;
        try {
          const parsedAnswer = JSON.parse(resultText);
          const answers = Array.isArray(parsedAnswer?.answers) ? parsedAnswer.answers : [];
          const parts = [];
          for (const item of answers) {
            const question = questions.find((candidate) => candidate?.id === item?.id) ?? questions[0];
            const selected = Array.isArray(item?.selected) ? item.selected.join('; ') : String(item?.selected ?? item?.custom ?? '');
            if (selected.length > 0) parts.push(`${question?.question ?? item?.id ?? 'question'} -> ${selected}`);
          }
          if (parts.length > 0) answer = parts.join('\n');
        } catch {
          /* keep the raw tool result */
        }
        questionText = questions.map((candidate) => String(candidate?.question ?? '')).filter(Boolean).join('; ');
        return `USER ANSWER${questionText.length > 0 ? ` (question: ${clip(questionText, 400)})` : ''}:\n${clip(answer, maxChars)}`;
      } catch {
        return `USER ANSWER:\n${clip(resultText, maxChars)}`;
      }
    }
  }
  return '';
}

/**
 * Whether the current turn ended with a dismissed plan review.
 *
 * The review panel's "Request changes" closes the `exit_plan_mode` question
 * and ends the turn so the user can type the feedback themselves. The tool
 * result says the review was dismissed; there is no completion claim to grade,
 * so the conclusion checker must not add a step before that reply. Only the
 * latest `exit_plan_mode` result of the current turn counts: an approval later
 * in the same turn re-enables the checker, and an error result is not a
 * dismissal.
 *
 * @param {object} options
 * @param {readonly object[]} options.events - session events.
 * @param {number} options.turn - turn number.
 * @returns {boolean}
 */
export function planReviewDismissed({ events, turn }) {
  const list = Array.isArray(events) ? events : [];
  const calls = new Map();
  for (const event of list) {
    if (event?.type !== 'tool/call') continue;
    const data = event.data ?? {};
    calls.set(data.callId, data.name);
  }

  let latest;
  for (const event of list) {
    if (event?.type !== 'tool/result') continue;
    const data = event.data ?? {};
    const eventTurn = data.turn ?? event.turn;
    if (eventTurn !== undefined && eventTurn !== turn) continue;
    const message = data.message ?? data;
    if (calls.get(message?.toolCallId ?? data.toolCallId) !== 'exit_plan_mode') continue;
    if (message?.isError === true) {
      latest = 'other';
      continue;
    }
    const text = textOf(message?.content);
    latest = /dismissed the plan review/i.test(text) ? 'dismissed' : 'other';
  }
  return latest === 'dismissed';
}

const safeJSON = (value) => {
  try {
    return typeof value === 'string' ? value : JSON.stringify(value);
  } catch {
    return '<unserializable>';
  }
};
