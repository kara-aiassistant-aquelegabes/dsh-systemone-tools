import { buildAuditToolDefinition } from './tool-audit.js';
import { buildDecideToolDefinition } from './tool-decide.js';
import { buildFitToolDefinitions } from './tool-fit-tools.js';
import { buildGateToolDefinitions } from './tool-gates.js';
import { buildWebSearchConfigToolDefinition } from './tool-web-search.js';
/**
 * Build the eight tool definitions.
 *
 * @param deps - config reader, judge, audit recorder, visible-tool lister and skill registry getter.
 * @returns definitions keyed by tool switch name.
 */
export function buildToolDefinitions(deps) {
    return {
        ...buildGateToolDefinitions(deps),
        ...buildDecideToolDefinition(deps),
        ...buildFitToolDefinitions(deps),
        ...buildAuditToolDefinition(deps),
        ...buildWebSearchConfigToolDefinition(deps),
    };
}
