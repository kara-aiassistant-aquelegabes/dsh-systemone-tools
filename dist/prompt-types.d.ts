/**
 * Prompt section service contract.
 *
 * Kept separate from `types.ts` so the main structural contracts stay under
 * the source length ceiling.
 */
/** Prompt section surface exposed by the host context. */
export interface SystemPromptService {
    section(section: {
        name: string;
        order: number;
        text: string | ((context: unknown) => string);
        interpolate?: boolean;
        retirement?: string;
    }): (() => void) | void;
    getSectionOrder?(name: string): number;
    [key: string]: unknown;
}
