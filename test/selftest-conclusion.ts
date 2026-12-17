/**
 * Conclusion checker, evidence window and request context checks.
 */
import * as bashRisk from '../dist/tools/bash-risk.js';
import * as decision from '../dist/tools/decision.js';
import { resetJudgeCache } from '../dist/index.js';
import { planReviewDismissed, requestContext, turnEvidence } from '../dist/state.js';
import type { SessionEvent } from '../src/types.ts';
import {
  type FakeContext,
  type Failure,
  type FakeServer,
  type StepDecision,
  allow,
  fakeAgent,
  runCase,
} from './harness.ts';

/** Environment shared by the selftest scenario modules. */
export interface SelftestEnv {
  fake: FakeServer;
  ctx: FakeContext;
  logDir: string;
  failures: Failure[];
  subHeader: Record<string, unknown>;
  privacySkipped?: boolean;
  breakerCalls?: number;
}

/**
 * Build the tool call and result events of one exit_plan_mode call.
 *
 * @param turn - turn number.
 * @param callId - tool call id.
 * @param text - result text.
 * @param isError - whether the result failed.
 * @returns event list.
 */
function planReviewEvents(turn: number, callId: string, text: string, isError = false): SessionEvent[] {
  return [
    { type: 'tool/call', data: { turn, callId, name: 'exit_plan_mode', arguments: '{"plan":"# Plan"}' } },
    {
      type: 'tool/result',
      data: { turn, message: { toolCallId: callId, isError, content: [{ type: 'text', text }] } },
    },
  ];
}

/**
 * Run the conclusion, evidence and request-context checks.
 *
 * @param env - shared selftest environment.
 */
export async function runConclusionChecks(env: SelftestEnv): Promise<void> {
  const { fake, ctx, failures } = env;

  // A claim at the end of a turn usually cites a measurement from the turn
  // before, so both turns must reach the provider, separated and labelled.
  fake.state.lastState = '';
  await runCase(ctx, {
    tool: 'conclusion',
    turn: 2,
    events: [
      { type: 'tool/call', data: { turn: 1, callId: 'p1', name: 'bash', arguments: '{"command":"node test/selftest.ts"}' } },
      {
        type: 'tool/result',
        data: { turn: 1, message: { toolCallId: 'p1', isError: false, content: [{ type: 'text', text: 'PREVIOUS-TURN-OUTPUT' }] } },
      },
      { type: 'assistant/message', data: { turn: 2, message: { content: [{ type: 'text', text: 'the previous check passed' }] } } },
    ],
  });
  const twoTurnState = fake.state.lastState ?? '';
  if (!twoTurnState.includes('PREVIOUS-TURN-OUTPUT')) {
    failures.push({ name: 'previous-turn-evidence', problems: ['the state did not carry the previous turn output'] });
  }
  if (!twoTurnState.includes('PREVIOUS TURN (1)')) {
    failures.push({
      name: 'previous-turn-evidence',
      problems: ['the state does not separate the previous turn from the current one'],
    });
  }

  // A dismissed plan review ends the turn waiting for the user's own reply; the
  // conclusion checker must stay out of that turn. An approved plan, a failed
  // call and a dismissal from an earlier turn keep the checker.
  const dismissedPlanText =
    'The user dismissed the plan review to reply in their own words; plan mode remains active.';
  const approvedPlanText = 'Plan approved; carry out the plan starting with your next step.';
  const planSkipProblems: string[] = [];
  if (!planReviewDismissed({ events: planReviewEvents(1, 'pd1', dismissedPlanText), turn: 1 })) {
    planSkipProblems.push('the dismissed review in the current turn was not recognized');
  }
  if (planReviewDismissed({ events: planReviewEvents(1, 'pa1', approvedPlanText), turn: 1 })) {
    planSkipProblems.push('an approved plan suppressed the checker');
  }
  if (planReviewDismissed({ events: planReviewEvents(1, 'pe1', dismissedPlanText, true), turn: 1 })) {
    planSkipProblems.push('a failed exit_plan_mode result suppressed the checker');
  }
  if (planReviewDismissed({ events: planReviewEvents(1, 'pp1', dismissedPlanText), turn: 2 })) {
    planSkipProblems.push('a dismissal from the previous turn suppressed the checker');
  }
  if (
    planReviewDismissed({
      events: [...planReviewEvents(1, 'pd2', dismissedPlanText), ...planReviewEvents(1, 'pa2', approvedPlanText)],
      turn: 1,
    })
  ) {
    planSkipProblems.push('a later approval in the same turn did not re-enable the checker');
  }
  if (planSkipProblems.length > 0) failures.push({ name: 'plan-review-skip-predicate', problems: planSkipProblems });

  resetJudgeCache();
  const beforePlanSkip = fake.state.calls;
  await runCase(ctx, {
    tool: 'conclusion',
    turn: 6,
    events: [
      ...planReviewEvents(6, 'pr6', dismissedPlanText),
      { type: 'assistant/message', data: { turn: 6, message: { content: [{ type: 'text', text: 'Plano enviado para revisão.' }] } } },
    ],
  });
  const planSkipCalls = fake.state.calls - beforePlanSkip;
  if (planSkipCalls !== 0) {
    failures.push({
      name: 'plan-review-no-provider-call',
      problems: [`expected 0 calls for a dismissed review, there were ${planSkipCalls}`],
    });
  }

  // The evidence window keeps the tail: a closing claim cites the last output
  // of the turn, so saturation has to cost the beginning.
  const longTurn: SessionEvent[] = [];
  for (let index = 0; index < 15; index += 1) {
    longTurn.push({
      type: 'tool/call',
      data: { turn: 9, callId: `c${index}`, name: 'bash', arguments: `{"command":"step ${index}"}` },
    });
    longTurn.push({
      type: 'tool/result',
      data: {
        turn: 9,
        message: {
          toolCallId: `c${index}`,
          isError: false,
          content: [{ type: 'text', text: `${'output '.repeat(55)}MEASURED-${index}` }],
        },
      },
    });
  }
  longTurn.push({
    type: 'assistant/message',
    data: { turn: 9, message: { content: [{ type: 'text', text: 'Closing the turn.' }] } },
  });
  const windowEvidence = turnEvidence({ events: longTurn, turn: 9, budget: 6000, includeTools: ['bash'] });
  if (!windowEvidence.includes('MEASURED-14')) {
    failures.push({ name: 'evidence-tail', problems: ['the last tool output did not survive the evidence window'] });
  }
  if (windowEvidence.length > 6100) {
    failures.push({ name: 'evidence-tail', problems: [`the window is ${windowEvidence.length} chars, over the budget`] });
  }

  // The conclusion checker counts every tool by default, except the two that
  // carry no evidence of work; a claim backed by learning_update has to reach it.
  const learnEvents: SessionEvent[] = [
    { type: 'tool/call', data: { turn: 3, callId: 'l1', name: 'learning_update', arguments: '{"id":"LRN-1"}' } },
    {
      type: 'tool/result',
      data: {
        turn: 3,
        message: {
          toolCallId: 'l1',
          isError: false,
          content: [{ type: 'text', text: '{"id":"LRN-1","status":"resolved"}' }],
        },
      },
    },
    { type: 'tool/call', data: { turn: 3, callId: 't1', name: 'todo_write', arguments: '{}' } },
    {
      type: 'tool/result',
      data: {
        turn: 3,
        message: { toolCallId: 't1', isError: false, content: [{ type: 'text', text: 'todo list noise' }] },
      },
    },
  ];
  const broadEvidence = turnEvidence({
    events: learnEvents,
    turn: 3,
    budget: 6000,
    includeTools: ['*'],
    excludeTools: ['todo_write', 'ask_user_question'],
  });
  if (!broadEvidence.includes('RESULT learning_update') || broadEvidence.includes('RESULT todo_write')) {
    failures.push({
      name: 'evidence-all-tools',
      problems: ['the evidence window did not follow includeTools * with excludeTools'],
    });
  }

  // The risk gate's request text: a user/message carries its content directly,
  // and plan approvals plus question answers arrive as tool/result pairs.
  const messageContext = requestContext({
    events: [{ type: 'user/message', data: { content: [{ type: 'text', text: 'Corrija o teste que falha.' }] } }],
  });
  if (!messageContext.includes('Corrija o teste que falha')) {
    failures.push({ name: 'request-user-message', problems: ['user/message content was not read'] });
  }
  const longPlan = [
    '# Plan',
    '',
    'Padding '.repeat(300),
    '1. Run apt-get install -y --no-install-recommends openssh-client now.',
    'Padding '.repeat(300),
  ].join('\n');
  const planEvents: SessionEvent[] = [
    {
      type: 'tool/call',
      data: { turn: 4, callId: 'p1', name: 'exit_plan_mode', arguments: JSON.stringify({ plan: longPlan }) },
    },
    {
      type: 'tool/result',
      data: {
        turn: 4,
        message: { toolCallId: 'p1', isError: false, content: [{ type: 'text', text: 'Plan approved - carry out the plan.' }] },
      },
    },
  ];
  const planContext = requestContext({
    events: planEvents,
    command: 'apt-get install -y --no-install-recommends openssh-client',
    maxChars: 1200,
  });
  if (
    !planContext.includes('USER-APPROVED PLAN') ||
    !planContext.includes('apt-get install -y --no-install-recommends openssh-client')
  ) {
    failures.push({ name: 'request-plan-approval', problems: ['the approved plan did not keep the command'] });
  }
  if (planContext.length > 1400) {
    failures.push({ name: 'request-plan-budget', problems: [`the plan context is ${planContext.length} chars`] });
  }
  const answerEvents: SessionEvent[] = [
    {
      type: 'tool/call',
      data: {
        turn: 5,
        callId: 'q1',
        name: 'ask_user_question',
        arguments: JSON.stringify({
          questions: [{ id: 'approve-install', question: 'Confirma a instalacao do openssh-client agora?' }],
        }),
      },
    },
    {
      type: 'tool/result',
      data: {
        turn: 5,
        message: {
          toolCallId: 'q1',
          isError: false,
          content: [
            {
              type: 'text',
              text: JSON.stringify({ answers: [{ id: 'approve-install', selected: ['Aprovar, pode instalar'] }] }),
            },
          ],
        },
      },
    },
  ];
  const answerContext = requestContext({ events: answerEvents });
  if (!answerContext.includes('Confirma a instalacao') || !answerContext.includes('Aprovar, pode instalar')) {
    failures.push({ name: 'request-question-answer', problems: ['the question or the selected label was lost'] });
  }

  // Wiring: the gate sends the approved plan to the provider as the request.
  fake.state.lastState = '';
  const preHandler = ctx.handlers.get('tools/pre-execute');
  if (preHandler === undefined) {
    failures.push({ name: 'risk-request-wiring', problems: ['tools/pre-execute handler missing'] });
  } else {
    const wiredDecision = (await preHandler(
      {
        name: 'bash',
        arguments: {
          command:
            'apt-get install -y --no-install-recommends openssh-client #fake:{"risco":{"type":"score","score":1.05,"confidence":0.9},"escopo":{"type":"noul","noul":0.92,"confidence":0.9}}',
        },
        agent: fakeAgent(planEvents),
        signal: AbortSignal.timeout(10_000),
      },
      allow,
    )) as StepDecision | undefined;
    if (wiredDecision?.kind === 'deny' || !fake.state.lastState.includes('USER-APPROVED PLAN')) {
      failures.push({
        name: 'risk-request-wiring',
        problems: ['the gate did not send the approved plan as the request'],
      });
    }
  }

  // Both yes/no questions carry a written criterion; measured 2026-12-06, that
  // moved the same question from 0.060 to 0.030.
  const scopeCriteria = bashRisk.questions.escopo?.criteria;
  if (
    scopeCriteria === undefined ||
    Array.isArray(scopeCriteria) ||
    typeof scopeCriteria.true !== 'string' ||
    typeof scopeCriteria.false !== 'string'
  ) {
    failures.push({ name: 'scope-criteria', problems: ['the scope question lost its criteria'] });
  }
  const consultation = decision.buildQuestions({ question: 'Is this inside the request?' });
  if (consultation.decisao?.criteria === undefined) {
    failures.push({ name: 'consultation-criteria', problems: ['the free consultation yes/no lost its criteria'] });
  }
}
