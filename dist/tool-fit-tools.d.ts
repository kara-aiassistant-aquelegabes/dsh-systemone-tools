/**
 * Fit tools: tool fit and skill fit on demand.
 *
 * Both score a live registry catalog against the request the caller passes
 * and return the selected entries. They recommend entries; they never execute
 * tools or load skills.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import type { ToolDependencies } from './tool-support.js';
/**
 * Build the tool fit and skill fit definitions.
 *
 * @param deps - config reader, judge, audit recorder, tool lister and skill registry getter.
 * @returns definitions keyed by tool switch name.
 */
export declare function buildFitToolDefinitions(deps: Pick<ToolDependencies, 'configOf' | 'judge' | 'record' | 'listTools' | 'skillsOf'>): Record<string, ReturnType<typeof defineTool>>;
