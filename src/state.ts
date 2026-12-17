/**
 * State builders.
 *
 * The state is the whole input of a decision, and the gates are only as honest
 * as the text assembled here. Rules that hold for all of them:
 *
 * - evidence comes from the raw record (tool arguments and outputs), never from
 *   the agent's own summary;
 * - the state is bounded by a character budget, and the cut never splits a
 *   command in half without saying so;
 * - no private marker reaches the provider (the guard runs after this).
 */
import { clip, clipAround, clipTail, textOf } from './clip.js';
import type { SessionEvent } from './types.js';

export { clip, clipAround, clipTail, textOf };

/** Character budget for the final claim inside the evidence state. */
const CLAIM_CHARS = 1500;

/** Character budget for one tool call argument line. */
const TOOL_CALL_CHARS = 1200;

/** Character budget for one tool result line. */
const TOOL_RESULT_CHARS = 1400;

/** Hard cap for the previous turn slice of the evidence budget. */
const PREVIOUS_TURN_CAP_CHARS = 2400;

/** Share of the evidence budget reserved for the previous turn. */
const PREVIOUS_TURN_SHARE = 0.4;

/** Default character budget for the request text. */
const REQUEST_CHARS = 2000;

/**
 * Whether a tool output counts as evidence under the include/exclude lists.
 *
 * @param name - tool name.
 * @param includeTools - allowlist, or `*` for every tool.
 * @param excludeTools - names never counted.
 * @returns true when the tool output belongs in the evidence.
 */
function isToolIncluded(
  name: string,
  includeTools: readonly string[] | undefined,
  excludeTools: readonly string[] | undefined,
): boolean {
  if (Array.isArray(excludeTools) && excludeTools.includes(name)) return false;
  if (!Array.isArray(includeTools) || includeTools.length === 0) return false;
  return includeTools.includes('*') || includeTools.includes(name);
}

/**
 * Collect the tool calls, results and final assistant text of one turn.
 *
 * @param events - session events.
 * @param turn - turn number to keep.
 * @param includeTools - tools counted as evidence.
 * @param excludeTools - tools never counted.
 * @returns evidence lines and the last assistant text.
 */
function collect(
  events: readonly SessionEvent[],
  turn: number,
  includeTools: readonly string[] | undefined,
  excludeTools: readonly string[] | undefined,
): { lines: string[]; assistant: string } {
  const calls = new Map<string, string>();
  const lines: string[] = [];
  let assistant = '';

  for (const event of events) {
    const data = event.data ?? {};
    const eventTurn = data.turn ?? event.turn;
    if (eventTurn !== undefined && eventTurn !== turn) continue;
    if (event.type === 'tool/call') {
      const args = safeJSON(data.arguments);
      if (data.callId !== undefined && data.name !== undefined) calls.set(data.callId, data.name);
      if (data.name !== undefined && isToolIncluded(data.name, includeTools, excludeTools)) {
        lines.push(`TOOL ${data.name} ${clip(args, TOOL_CALL_CHARS)}`);
      }
    } else if (event.type === 'tool/result') {
      const toolCallId = data.message?.toolCallId ?? data.toolCallId;
      const name = (toolCallId !== undefined ? calls.get(toolCallId) : undefined) ?? 'tool';
      if (!isToolIncluded(name, includeTools, excludeTools)) continue;
      const failed = data.message?.isError === true ? 'FAILED' : 'ok';
      const code = data.error?.code ? ` code=${data.error.code}` : '';
      // Output is read from the end: the result and the exit status live there.
      lines.push(
        `RESULT ${name} ${failed}${code}: ${clipTail(textOf(data.message?.content), TOOL_RESULT_CHARS)}`,
      );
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
 * @param options - session events, turn, budget and tool filters.
 * @returns structured evidence text.
 */
export function turnEvidence(options: {
  events: readonly SessionEvent[];
  turn: number;
  budget: number;
  includeTools: readonly string[];
  excludeTools?: readonly string[];
}): string {
  const { events, turn, budget, includeTools, excludeTools } = options;
  const current = collect(events, turn, includeTools, excludeTools);
  const previous =
    turn > 1 ? collect(events, turn - 1, includeTools, excludeTools) : { lines: [], assistant: '' };

  const claim =
    current.assistant.length > 0
      ? `FINAL CLAIM:\n${clip(current.assistant, CLAIM_CHARS)}`
      : 'FINAL CLAIM: (none)';
  const room = Math.max(0, budget - claim.length);
  const previousRoom = Math.min(Math.floor(room * PREVIOUS_TURN_SHARE), PREVIOUS_TURN_CAP_CHARS);
  const currentRoom = Math.max(0, room - previousRoom);

  // Both slices keep the end. The freshest output is the one a closing claim
  // cites, so saturation has to cost the beginning of the turn, never the tail.
  const previousText =
    previous.lines.length === 0
      ? '(no tool output in the previous turn)'
      : clipTail(previous.lines.join('\n'), previousRoom);
  const currentText =
    current.lines.length === 0
      ? '(no tool output in this turn)'
      : clipTail(current.lines.join('\n'), currentRoom);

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
 * Build the request text for an approved plan.
 *
 * @param argumentsValue - raw tool call arguments.
 * @param command - command being judged, to center the clip.
 * @param maxChars - request budget.
 * @returns request text, or undefined when the plan is empty.
 */
function approvedPlanRequest(
  argumentsValue: unknown,
  command: string | undefined,
  maxChars: number,
): string | undefined {
  let plan = '';
  try {
    const parsed: unknown = JSON.parse(String(argumentsValue ?? ''));
    const record =
      parsed !== null && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : undefined;
    plan = String(record?.plan ?? '');
  } catch {
    plan = String(argumentsValue ?? '');
  }
  if (plan.trim().length === 0) return undefined;
  return `USER-APPROVED PLAN:\n${clipAround(plan, Math.max(200, maxChars - 24), command)}`;
}

/**
 * Build the request text for an answer to `ask_user_question`.
 *
 * @param argumentsValue - raw tool call arguments with the questions.
 * @param resultText - raw tool result with the selected answers.
 * @param maxChars - request budget.
 * @returns request text.
 */
function answerRequest(argumentsValue: unknown, resultText: string, maxChars: number): string {
  try {
    const parsed: unknown = JSON.parse(String(argumentsValue ?? ''));
    const parsedRecord =
      parsed !== null && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : undefined;
    const questions = Array.isArray(parsedRecord?.questions) ? parsedRecord.questions : [];
    let answer = resultText;
    try {
      const parsedAnswer: unknown = JSON.parse(resultText);
      const answerRecord =
        parsedAnswer !== null && typeof parsedAnswer === 'object'
          ? (parsedAnswer as Record<string, unknown>)
          : undefined;
      const answers = Array.isArray(answerRecord?.answers) ? answerRecord.answers : [];
      const parts: string[] = [];
      for (const item of answers) {
        const itemRecord =
          item !== null && typeof item === 'object' ? (item as Record<string, unknown>) : undefined;
        const question = questions.find((candidate: unknown) => {
          const candidateRecord =
            candidate !== null && typeof candidate === 'object'
              ? (candidate as Record<string, unknown>)
              : undefined;
          return candidateRecord?.id === itemRecord?.id;
        });
        const questionRecord =
          question !== null && typeof question === 'object'
            ? (question as Record<string, unknown>)
            : undefined;
        const selected = Array.isArray(itemRecord?.selected)
          ? itemRecord.selected.join('; ')
          : String(itemRecord?.selected ?? itemRecord?.custom ?? '');
        const firstQuestion =
          questions[0] !== null && typeof questions[0] === 'object'
            ? (questions[0] as Record<string, unknown>)
            : undefined;
        const matched = questionRecord ?? firstQuestion;
        const prompt = String(matched?.question ?? itemRecord?.id ?? 'question');
        if (selected.length > 0) parts.push(`${prompt} -> ${selected}`);
      }
      if (parts.length > 0) answer = parts.join('\n');
    } catch {
      // Keep the raw tool result when the answer is not JSON.
    }
    const questionText = questions
      .map((candidate: unknown) => {
        const record =
          candidate !== null && typeof candidate === 'object'
            ? (candidate as Record<string, unknown>)
            : undefined;
        return String(record?.question ?? '');
      })
      .filter(Boolean)
      .join('; ');
    return `USER ANSWER${questionText.length > 0 ? ` (question: ${clip(questionText, 400)})` : ''}:\n${clip(answer, maxChars)}`;
  } catch {
    return `USER ANSWER:\n${clip(resultText, maxChars)}`;
  }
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
 * @param options - session events, command being judged and character budget.
 * @returns request text, or an empty string when no human input is present.
 */
export function requestContext(options: {
  events: readonly SessionEvent[];
  command?: string;
  maxChars?: number;
}): string {
  const list = Array.isArray(options.events) ? options.events : [];
  const maxChars = options.maxChars ?? REQUEST_CHARS;
  const calls = new Map<string, { name?: string; arguments?: unknown }>();
  for (const event of list) {
    if (event?.type !== 'tool/call') continue;
    const data = event.data ?? {};
    if (data.callId !== undefined) {
      calls.set(data.callId, { name: data.name, arguments: data.arguments });
    }
  }

  for (let index = list.length - 1; index >= 0; index -= 1) {
    const event = list[index];
    if (event === undefined) continue;
    if (event.type === 'user/message') {
      const text = textOf(event.data?.content ?? event.data?.message?.content);
      if (text.trim().length > 0) return `USER REQUEST:\n${clip(text, maxChars)}`;
      continue;
    }
    if (event.type !== 'tool/result') continue;
    const data = event.data ?? {};
    const message = data.message ?? data;
    const toolCallId = message?.toolCallId ?? data.toolCallId;
    const call = toolCallId !== undefined ? calls.get(toolCallId) : undefined;
    if (call === undefined) continue;
    const resultText = textOf(message?.content);

    if (call.name === 'exit_plan_mode') {
      if (message?.isError === true || !/Plan approved/i.test(resultText)) continue;
      const plan = approvedPlanRequest(call.arguments, options.command, maxChars);
      if (plan !== undefined) return plan;
      continue;
    }

    if (call.name === 'ask_user_question') {
      return answerRequest(call.arguments, resultText, maxChars);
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
 * @param options - session events and turn number.
 * @returns true when the latest plan review of the turn was dismissed.
 */
export function planReviewDismissed(options: { events: readonly SessionEvent[]; turn: number }): boolean {
  const list = Array.isArray(options.events) ? options.events : [];
  const calls = new Map<string, string | undefined>();
  for (const event of list) {
    if (event?.type !== 'tool/call') continue;
    const data = event.data ?? {};
    if (data.callId !== undefined) calls.set(data.callId, data.name);
  }

  let latest: 'dismissed' | 'other' | undefined;
  for (const event of list) {
    if (event?.type !== 'tool/result') continue;
    const data = event.data ?? {};
    const eventTurn = data.turn ?? event.turn;
    if (eventTurn !== undefined && eventTurn !== options.turn) continue;
    const message = data.message ?? data;
    const toolCallId = message?.toolCallId ?? data.toolCallId;
    if ((toolCallId !== undefined ? calls.get(toolCallId) : undefined) !== 'exit_plan_mode') continue;
    if (message?.isError === true) {
      latest = 'other';
      continue;
    }
    const text = textOf(message?.content);
    latest = /dismissed the plan review/i.test(text) ? 'dismissed' : 'other';
  }
  return latest === 'dismissed';
}

/**
 * Serialize tool arguments without throwing on circular values.
 *
 * @param value - raw tool arguments.
 * @returns JSON text or a placeholder.
 */
function safeJSON(value: unknown): string {
  try {
    return typeof value === 'string' ? value : JSON.stringify(value);
  } catch {
    return '<unserializable>';
  }
}
