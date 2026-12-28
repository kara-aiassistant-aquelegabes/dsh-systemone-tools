import { defineTool } from '@deepseek-ai/dsh-tools';
import { type ToolDependencies } from './tool-support.js';
/** Dependencies of the audit tool: configuration and host service reader. */
export type AuditToolDependencies = Pick<ToolDependencies, 'configOf'> & {
    readonly serviceOf?: (name: string) => unknown;
};
/**
 * Build the plugin audit tool definition.
 *
 * @param deps - config reader and host service accessor.
 * @returns the `systemone_plugin_audit` definition, keyed by its switch name.
 */
export declare function buildAuditToolDefinition(deps: AuditToolDependencies): Record<string, ReturnType<typeof defineTool>>;
