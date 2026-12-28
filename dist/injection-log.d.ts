/** Risk grade shown in the panel. */
export type InjectionRisk = 'high' | 'medium' | 'low' | 'none';
/** One bounded excerpt of a flagged paragraph. */
export interface InjectionLogExcerpt {
    action: 'remove' | 'note';
    rules: string[];
    text: string;
}
/** One normalized injection decision. */
export interface InjectionLogEvent {
    at: string;
    tool: string;
    originHost: string | null;
    risk: InjectionRisk;
    action: string;
    rules: string[];
    removed: number;
    noted: number;
    judged: number;
    candidates: number;
    sanitized: boolean;
    fenced: boolean;
    truncated: boolean;
    excerpts: InjectionLogExcerpt[];
    model?: string;
}
/** Aggregate counts over the events loaded from the audit files. */
export interface InjectionLogSummary {
    events: number;
    high: number;
    medium: number;
    low: number;
    removed: number;
    noted: number;
    sanitized: number;
    lastAt: string | null;
}
/** Page metadata of the activity route payload. */
export interface InjectionLogPagination {
    page: number;
    pageSize: number;
    total: number;
    pages: number;
}
/** Payload served by the activity route. */
export interface InjectionLogPayload {
    enabled: boolean;
    windowDays: number;
    generatedAt: string;
    pagination: InjectionLogPagination;
    summary: InjectionLogSummary;
    events: InjectionLogEvent[];
}
/**
 * Read and normalize recent injection decisions from the audit log directory.
 *
 * @param dir - log directory.
 * @param options - logging switch, page request and clock override.
 * @returns payload with summary, pagination metadata and the requested page.
 */
export declare function readInjectionLog(dir: string, options?: {
    enabled?: boolean;
    now?: number;
    page?: number;
}): InjectionLogPayload;
