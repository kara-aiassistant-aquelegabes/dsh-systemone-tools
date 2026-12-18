/**
 * Fixed-question gate tools: command risk, conclusion check and injection scan.
 *
 * Each exposes the same judgement as its automatic gate on demand, sharing
 * the privacy guard, circuit breaker and audit log through `judge()`.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import type { ToolDependencies } from './tool-support.js';
/**
 * Build the command risk, conclusion check and injection scan definitions.
 *
 * @param deps - config reader, judge and audit recorder.
 * @returns definitions keyed by tool switch name.
 */
export declare function buildGateToolDefinitions(deps: Pick<ToolDependencies, 'configOf' | 'judge'>): Record<string, ReturnType<typeof defineTool>>;
