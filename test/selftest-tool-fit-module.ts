/**
 * Tool fit module: catalog rules, batching, thresholding and multi-tool order.
 */
import * as toolFit from '../dist/tools/tool-fit.js';
import type { SelftestEnv } from './selftest-conclusion.ts';

/**
 * Run the tool fit module checks.
 *
 * @param env - shared selftest environment.
 */
export async function runToolFitModuleChecks(env: SelftestEnv): Promise<void> {
  const { failures } = env;

  // Tool fit module: catalog rules, batching, thresholding and multi-tool order.
  const toolFitProblems: string[] = [];
  const fitCatalog = toolFit.catalog(
    [
      { name: 'systemone_tool_fit', description: 'the router itself' },
      { name: 'systemone_decide', description: 'free consultation' },
      { name: 'todo_write', description: 'session plan' },
      { name: 'run_code', description: 'program transport' },
      { name: 'mcp__homeassistant__ha_set_todo_item', description: 'Add an item\n  to a to-do list' },
      { name: 'zzz_other', description: 'other tool' },
    ],
    {},
  );
  const fitNames = fitCatalog.map((entry) => entry.name);
  if (!fitNames.includes('systemone_decide')) {
    toolFitProblems.push(`catalog dropped systemone_decide: ${JSON.stringify(fitNames)}`);
  }
  for (const excluded of ['systemone_tool_fit', 'todo_write', 'run_code']) {
    if (fitNames.includes(excluded)) toolFitProblems.push(`catalog kept ${excluded}`);
  }
  const fitLine = fitCatalog.find((entry) => entry.name === 'mcp__homeassistant__ha_set_todo_item');
  if (fitLine === undefined || fitLine.description !== 'Add an item to a to-do list') {
    toolFitProblems.push(`description was not normalized: ${JSON.stringify(fitLine)}`);
  }

  const manyTools = Array.from({ length: 30 }, (_, index) => ({
    name: `tool_${String(index).padStart(2, '0')}`,
    description: 'short description',
  }));
  const fitBatches = toolFit.splitBatches(toolFit.catalog(manyTools, {}), { maxCatalogChars: 100000 });
  if (fitBatches.length !== 2 || fitBatches[0]?.tools.length !== toolFit.TOOLS_PER_CALL) {
    toolFitProblems.push(
      `expected 2 batches with 24 in the first, got ${fitBatches.length}/${fitBatches[0]?.tools.length}`,
    );
  }

  const fitQuestions = toolFit.buildQuestions([
    { name: 'a', description: 'first' },
    { name: 'b', description: 'second' },
  ]);
  if (
    fitQuestions.tool_1?.type !== 'noul' ||
    fitQuestions.tool_2?.type !== 'noul' ||
    fitQuestions.tool_1?.criteria === undefined
  ) {
    toolFitProblems.push(`questions shape is wrong: ${JSON.stringify(fitQuestions)}`);
  }

  const picked = toolFit.selectFitting(
    {
      tool_1: { type: 'noul', noul: 0.91, confidence: 0.8 },
      tool_2: { type: 'noul', noul: 0.7 },
      tool_3: { type: 'noul', noul: 0.2 },
    },
    [
      { name: 'a', description: 'first' },
      { name: 'b', description: 'second' },
      { name: 'c', description: 'third' },
    ],
    { fitAbove: 0.65 },
  );
  if (picked.length !== 2 || picked[0]?.name !== 'a' || picked[1]?.name !== 'b' || picked[0]?.probability !== 0.91) {
    toolFitProblems.push(`pick threshold result is wrong: ${JSON.stringify(picked)}`);
  }
  const merged = toolFit.mergeSelected(
    [
      [{ name: 'b', probability: 0.7, certainty: 0.4 }],
      [
        { name: 'a', probability: 0.9, certainty: 0.8 },
        { name: 'b', probability: 0.8, certainty: 0.6 },
      ],
    ],
    2,
  );
  if (merged.length !== 2 || merged[0]?.name !== 'a' || merged[1]?.probability !== 0.8) {
    toolFitProblems.push(`mergeSelected result is wrong: ${JSON.stringify(merged)}`);
  }

  let fitJudgeCalls = 0;
  const emptyScore = await toolFit.scoreTools({
    tools: manyTools,
    request: '',
    config: { fitAbove: 0.65, maxTools: 3 },
    judge: async () => {
      fitJudgeCalls += 1;
      return { answers: {} };
    },
  });
  if (emptyScore.ok !== true || emptyScore.offered !== 0 || fitJudgeCalls !== 0) {
    toolFitProblems.push(
      `empty request called the provider or failed: ${JSON.stringify(emptyScore)}, calls=${fitJudgeCalls}`,
    );
  }
  const scored = await toolFit.scoreTools({
    tools: [{ name: 'z_tool', description: 'helps' }],
    request: 'resolva isso',
    config: { fitAbove: 0.65, maxTools: 3 },
    judge: async () => {
      fitJudgeCalls += 1;
      return { answers: { tool_1: { type: 'noul', noul: 0.93 } }, model: 'fake' };
    },
  });
  if (scored.ok !== true || scored.selected.length !== 1 || scored.selected[0]?.name !== 'z_tool') {
    toolFitProblems.push(`scoreTools selection is wrong: ${JSON.stringify(scored)}`);
  }
}
