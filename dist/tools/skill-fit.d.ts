import type { CatalogItem, FitOutcome, ScoredItem } from './catalog-fit.js';
import type { JudgeOutcome, Questions, SkillFitConfig } from '../types.js';
/** Gate identifier used in logs and circuit breaker keys. */
export declare const id = "skillFit";
/** Ceiling of skills judged in one provider call. */
export declare const SKILLS_PER_CALL: number;
/**
 * Normalize the skills the fitter may recommend.
 *
 * Only model-invocable skills enter the catalog; configured exclusions are
 * removed, descriptions absorb optional routing guidance and the result is
 * sorted by name for deterministic batches.
 *
 * @param skills - skill summaries from the host registry.
 * @param config - skillFit section with exclusions.
 * @returns sorted, deduplicated skills.
 */
export declare function catalog(skills: readonly unknown[], config?: Partial<Pick<SkillFitConfig, 'excludeSkills'>>): CatalogItem[];
/** Result of scoring one skill catalog. */
export type SkillFitOutcome = FitOutcome;
/** One scored skill selected by the fitter. */
export type ScoredSkill = ScoredItem;
/**
 * Score every available skill against a request, in bounded parallel batches.
 *
 * @param options - skills, request, config, judge callback, signal and log key.
 * @returns the selected skills plus counts and failure reason.
 */
export declare function scoreSkills(options: {
    skills: readonly unknown[];
    request: string;
    config?: Partial<SkillFitConfig>;
    judge: (tool: string, state: string, questions: Questions, signal?: AbortSignal) => Promise<JudgeOutcome>;
    signal?: AbortSignal;
    judgeTool?: string;
}): Promise<SkillFitOutcome>;
