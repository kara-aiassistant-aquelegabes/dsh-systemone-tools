/**
 * Free consultation tool: `systemone_decide`.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { admit } from './rate-limit.js';
import { agentOf, jsonSafe, renderJson } from './tool-support.js';
import * as decision from './tools/decision.js';
/**
 * Build the free consultation definition.
 *
 * @param deps - config reader, judge and audit recorder.
 * @returns definition keyed by the `decide` switch.
 */
export function buildDecideToolDefinition(deps) {
    const { configOf, judge, record } = deps;
    return {
        decide: defineTool({
            name: 'systemone_decide',
            description: 'Consults the calibrated decision model with a free question about a situation you describe, and returns probabilities, never text. With `options` the answer is a distribution across the alternatives; without them, the probability of yes. Use it when you need to decide between paths, measure whether a conclusion holds, or estimate whether an action fits what the user asked. It measures, it does not replace evidence. When the answer comes back with action="confirm", confirm with the user through ask_user_question before acting.',
            parameters: {
                state: {
                    type: 'string',
                    required: true,
                    description: 'The situation with the facts that matter: measured numbers, tool output, exit code, the candidate paths. Never private data.',
                },
                question: { type: 'string', required: true, description: 'What is to be decided, as a direct question.' },
                options: {
                    type: 'array',
                    description: 'Named alternatives, two to six. Present turns the answer into a choice; absent turns it into a calibrated yes/no.',
                    items: {
                        type: 'object',
                        additionalProperties: false,
                        properties: {
                            id: { type: 'string', required: true, description: 'Short label for the alternative.' },
                            meaning: { type: 'string', description: 'What that alternative means, in one sentence.' },
                        },
                    },
                },
            },
            output: { schema: { type: 'json' }, render: renderJson },
            async execute(args, exec) {
                const config = configOf();
                const section = config.free;
                if (section?.enabled !== true)
                    return jsonSafe({ action: 'unavailable', reason: 'free consultation off' });
                const checked = decision.validate(args, section);
                if (checked.ok !== true)
                    return jsonSafe({ action: 'invalid', reason: checked.reason });
                const sessionKey = agentOf(exec)?.session?.id ?? 'global';
                if (!admit(sessionKey, section.maxPerMinute)) {
                    return jsonSafe({
                        action: 'unavailable',
                        reason: `limit of ${section.maxPerMinute} consultations per minute in this session; decide with what you already have`,
                    });
                }
                const state = decision.buildState({ state: args.state, maxChars: section.maxStateChars });
                const questions = decision.buildQuestions({ question: args.question, options: checked.options });
                const outcome = await judge('decisionTool', state, questions, exec.signal, { model: section.model });
                if (outcome.answers === undefined) {
                    return jsonSafe({ action: 'unavailable', reason: String(outcome.skipped ?? outcome.failed ?? 'no answer') });
                }
                const decided = decision.decide(outcome.answers, {
                    question: String(args.question).trim(),
                    confirmBelow: section.confirmBelow,
                    onLowConfidence: section.onLowConfidence,
                });
                record({
                    kind: 'decision',
                    tool: 'decision',
                    action: decided.action,
                    choice: decided.choice ?? null,
                    certainty: decided.certainty ?? null,
                    threshold: decided.threshold,
                    model: outcome.model,
                });
                return jsonSafe({ ...decided, model: outcome.model, answers: outcome.answers });
            },
        }),
    };
}
