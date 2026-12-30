/**
 * Agent-facing configuration tool for web search providers.
 *
 * The tool is deterministic: it reads configuration, settings and the overlay
 * file, validates through pure helpers and persists provider switches through
 * DSH settings and custom providers through the plugin overlay file. It makes
 * no network request, calls no decision model and never returns a credential
 * value.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { type ToolDependencies } from './tool-support.js';
/** Dependencies of the web search configuration tool. */
export type WebSearchConfigToolDependencies = Pick<ToolDependencies, 'configOf'> & Partial<Pick<ToolDependencies, 'webSearch' | 'keyReady' | 'serviceOf'>>;
/**
 * Build the web search configuration tool definition.
 *
 * @param deps - config reader, live registry handle, key probe and service reader.
 * @returns the `systemone_web_search_config` definition keyed by its switch name.
 */
export declare function buildWebSearchConfigToolDefinition(deps: WebSearchConfigToolDependencies): Record<string, ReturnType<typeof defineTool>>;
