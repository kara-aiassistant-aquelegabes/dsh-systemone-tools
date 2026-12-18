/**
 * Skill fit module: catalog filtering, prompt shape, batching and selection.
 */
import * as skillFit from '../dist/tools/skill-fit.js';
import type { SelftestEnv } from './selftest-conclusion.ts';

/**
 * Run the skill fit module checks.
 *
 * @param env - shared selftest environment.
 */
export async function runSkillFitModuleChecks(env: SelftestEnv): Promise<void> {
  const { failures } = env;

  const problems: string[] = [];
  const skills = [
    {
      name: 'humanizer',
      description: 'Rewrite   AI-sounding\nprose.',
      whenToUse: 'Use when editing   text for style.',
      invocation: { modelInvocable: true, userInvocable: true },
    },
    { name: 'user-only', description: 'Only the user invokes this.', invocation: { modelInvocable: false, userInvocable: true } },
    { name: 'excluded', description: 'Excluded by config.', invocation: { modelInvocable: true, userInvocable: true } },
    { name: 'humanizer', description: 'Duplicate entry.', invocation: { modelInvocable: true, userInvocable: true } },
    { name: 'alpha', description: 'First skill.', invocation: { modelInvocable: true, userInvocable: true } },
  ];
  const catalog = skillFit.catalog(skills, { excludeSkills: ['excluded'] });
  const names = catalog.map((entry) => entry.name);
  if (names.join(',') !== 'alpha,humanizer') {
    problems.push(`catalog filter or order is wrong: ${JSON.stringify(names)}`);
  }
  const humanizer = catalog.find((entry) => entry.name === 'humanizer');
  if (
    humanizer === undefined ||
    humanizer.description !== 'Rewrite AI-sounding prose. When to use: Use when editing text for style.'
  ) {
    problems.push(`description and whenToUse were not normalized: ${JSON.stringify(humanizer)}`);
  }

  let calls = 0;
  let observedTool = '';
  let observedState = '';
  let observedInstructions = '';
  let observedCriterion = '';
  const empty = await skillFit.scoreSkills({
    skills: [],
    request: 'anything',
    judge: async () => {
      calls += 1;
      return { answers: {} };
    },
  });
  const emptyRequest = await skillFit.scoreSkills({
    skills,
    request: '   ',
    judge: async () => {
      calls += 1;
      return { answers: {} };
    },
  });
  if (empty.ok !== true || empty.offered !== 0 || emptyRequest.ok !== true || calls !== 0) {
    problems.push(`empty input called the provider: calls=${calls}, empty=${JSON.stringify(empty)}`);
  }

  const scored = await skillFit.scoreSkills({
    skills,
    request: 'revise este texto para ficar mais natural',
    config: { fitAbove: 0.65, maxSkills: 2, excludeSkills: ['excluded'] },
    judgeTool: 'skillFitModuleTest',
    judge: async (tool, state, questions) => {
      calls += 1;
      observedTool = tool;
      observedState = state;
      const first = questions.skill_1;
      observedInstructions = first?.instructions ?? '';
      observedCriterion =
        first?.criteria !== undefined && !Array.isArray(first.criteria)
          ? String(first.criteria.true ?? '')
          : '';
      return {
        answers: {
          skill_1: { type: 'noul', noul: 0.92, confidence: 0.8 },
          skill_2: { type: 'noul', noul: 0.7 },
        },
        model: 'fake',
      };
    },
  });
  if (
    scored.ok !== true ||
    scored.selected.length !== 2 ||
    scored.selected[0]?.name !== 'alpha' ||
    scored.selected[1]?.name !== 'humanizer' ||
    scored.offered !== 2 ||
    scored.evaluated !== 2
  ) {
    problems.push(`scoreSkills result is wrong: ${JSON.stringify(scored)}`);
  }
  if (observedTool !== 'skillFitModuleTest') problems.push(`judge tool key is wrong: ${observedTool}`);
  if (!observedState.includes('AVAILABLE SKILLS') || !observedState.includes('skill_1: alpha:')) {
    problems.push(`state prompt is wrong: ${observedState}`);
  }
  if (!observedInstructions.includes('loading skill_1 (alpha)')) {
    problems.push(`question prompt is wrong: ${observedInstructions}`);
  }
  if (!observedCriterion.includes('task-specific instructions')) {
    problems.push(`true criterion is wrong: ${observedCriterion}`);
  }

  const many = Array.from({ length: 30 }, (_, index) => ({
    name: `skill_${String(index).padStart(2, '0')}`,
    description: 'short description',
    invocation: { modelInvocable: true, userInvocable: true },
  }));
  let batchCalls = 0;
  const batched = await skillFit.scoreSkills({
    skills: many,
    request: 'pick a skill',
    config: { maxCatalogChars: 100000 },
    judge: async () => {
      batchCalls += 1;
      return { answers: {} };
    },
  });
  if (batched.ok !== true || batched.batches !== 2 || batchCalls !== 2) {
    problems.push(`skill batching is wrong: batches=${batched.batches}, calls=${batchCalls}`);
  }

  if (problems.length > 0) failures.push({ name: 'skill-fit-module', problems });
}
