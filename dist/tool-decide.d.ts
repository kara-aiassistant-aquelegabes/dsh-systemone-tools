/**
 * Free consultation tool: `systemone_decide`.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import type { ToolDependencies } from './tool-support.js';
/**
 * Build the free consultation definition.
 *
 * @param deps - config reader, judge and audit recorder.
 * @returns definition keyed by the `decide` switch.
 */
export declare function buildDecideToolDefinition(deps: Pick<ToolDependencies, 'configOf' | 'judge' | 'record'>): Record<string, ReturnType<typeof defineTool>>;
