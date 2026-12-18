/**
 * Skill fit.
 *
 * Scores the model-invocable skills available in an agent context against a
 * user request. The decision endpoint returns one probability of "yes" per
 * skill, so several skills can fit the same request. The gate turns that into
 * an advisory note in the model context; the on-demand tool returns the same
 * selection.
 */
import { DEFAULT_FIT_ABOVE, DEFAULT_MAX_CATALOG_CHARS, DEFAULT_MAX_SKILLS } from '../config.js';
import { tunables } from '../config-loader.js';
import { scoreCatalog } from './catalog-fit.js';
import type { CatalogItem, FitOutcome, FitPrompt, ScoredItem } from './catalog-fit.js';
import type { JudgeOutcome, Questions, SkillFitConfig } from '../types.js';

/** Gate identifier used in logs and circuit breaker keys. */
export const id = 'skillFit';

/** Ceiling of skills judged in one provider call. */
export const SKILLS_PER_CALL = tunables.skillFit.skillsPerCall;

/** Skill-specific prompt labels of the shared catalog fitter. */
const PROMPT: FitPrompt = {
  catalogTitle: 'AVAILABLE SKILLS',
  itemPrefix: 'skill',
  question: (position, name) =>
    `The user request in the state can be resolved, fully or in part, by loading skill_${position} ` +
    `(${name}). Answer the probability that this skill should be loaded for the request.`,
  trueCriterion: 'the skill gives task-specific instructions that directly help resolve at least part of the user request',
  falseCriterion: 'the skill does not help resolve the user request',
};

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
export function catalog(
  skills: readonly unknown[],
  config: Partial<Pick<SkillFitConfig, 'excludeSkills'>> = {},
): CatalogItem[] {
  const excluded = new Set(Array.isArray(config.excludeSkills) ? config.excludeSkills : []);
  const seen = new Set<string>();
  const result: CatalogItem[] = [];
  for (const skill of Array.isArray(skills) ? skills : []) {
    const record = skill !== null && typeof skill === 'object' ? (skill as Record<string, unknown>) : undefined;
    const name = typeof record?.name === 'string' ? record.name.trim() : '';
    if (name.length === 0 || seen.has(name) || excluded.has(name)) continue;
    const invocation =
      record?.invocation !== null && typeof record?.invocation === 'object'
        ? (record.invocation as Record<string, unknown>)
        : undefined;
    if (invocation?.modelInvocable === false) continue;
    const description = normalizeText(record?.description);
    const whenToUse = normalizeText(record?.whenToUse);
    const combined =
      whenToUse.length === 0 ? description : description.length === 0 ? whenToUse : `${description} When to use: ${whenToUse}`;
    seen.add(name);
    result.push({ name, description: combined.slice(0, tunables.skillFit.maxDescriptionChars) });
  }
  return result.sort((left, right) => left.name.localeCompare(right.name));
}

/** Collapse whitespace in one skill text field. */
function normalizeText(value: unknown): string {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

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
export async function scoreSkills(options: {
  skills: readonly unknown[];
  request: string;
  config?: Partial<SkillFitConfig>;
  judge: (
    tool: string,
    state: string,
    questions: Questions,
    signal?: AbortSignal,
  ) => Promise<JudgeOutcome>;
  signal?: AbortSignal;
  judgeTool?: string;
}): Promise<SkillFitOutcome> {
  const { skills, request, config = {}, judge, signal, judgeTool = 'skillFit' } = options;
  return scoreCatalog({
    items: catalog(skills, config),
    request,
    judge,
    signal,
    judgeTool,
    prompt: PROMPT,
    limits: {
      perCall: SKILLS_PER_CALL,
      maxDescriptionChars: tunables.skillFit.maxDescriptionChars,
      maxRequestChars: tunables.skillFit.maxRequestChars,
    },
    threshold: config.fitAbove ?? DEFAULT_FIT_ABOVE,
    maxItems: config.maxSkills ?? DEFAULT_MAX_SKILLS,
    maxCatalogChars: config.maxCatalogChars ?? DEFAULT_MAX_CATALOG_CHARS,
  });
}
