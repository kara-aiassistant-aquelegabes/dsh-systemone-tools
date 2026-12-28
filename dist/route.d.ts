import type { ConfigShape } from './types.js';
/** Route prefix registered on the host web server. */
export declare const PREFIX = "/systemone-tools";
/** Structured error body returned by the route. */
export interface RouteErrorBody {
    code: string;
    message: string;
}
/** Payload answered by the model listing route. */
export interface ModelsPayload {
    provider: string;
    baseURL: string;
    model: string;
    freeModel: string;
    version: string;
    models: string[];
    known: string[];
    source: 'provider' | 'known' | 'none' | 'empty' | 'error';
    error: RouteErrorBody | null;
    cached?: boolean;
}
/**
 * Build the route handler for the model list endpoint.
 *
 * @param deps - config reader, key resolver and package version.
 * @returns node-style request handler.
 */
export declare function createRouteHandler(deps: {
    configOf: () => ConfigShape;
    apiKey: () => Promise<string | undefined>;
    version: string;
    serviceOf?: (name: string) => unknown;
    auditPayload?: () => unknown;
}): (req: unknown, res: unknown) => Promise<void>;
/** Clear the route cache (tests only). */
export declare function resetRouteCache(): void;
