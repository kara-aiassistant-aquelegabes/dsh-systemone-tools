/**
 * Shared catalog fitting engine.
 *
 * Scores a catalog of named items against a user request with one
 * probability-of-fit question per item, in bounded parallel batches. Tool fit
 * and skill fit supply their own item normalization and prompt labels; the
 * batching, thresholding and merge rules stay in one place.
 */
import { certaintyOf, yesOf } from '../policy.js';
import { clip } from '../state.js';
/** Round a number to three decimals for the wire. */
const round = (value) => (typeof value === 'number' ? Math.round(value * 1000) / 1000 : value);
/**
 * Split a catalog into provider-call batches bounded by count and characters.
 *
 * @param items - normalized catalog items.
 * @param options - character budget, per-call ceiling and fallback budget.
 * @returns provider-call batches in order.
 */
export function splitBatches(items, options) {
    const maxChars = typeof options.maxCatalogChars === 'number' && options.maxCatalogChars >= 1000
        ? options.maxCatalogChars
        : options.defaultMaxCatalogChars;
    const perCall = typeof options.perCall === 'number' && Number.isFinite(options.perCall) && options.perCall >= 1
        ? Math.floor(options.perCall)
        : 24;
    const groups = [];
    let current = [];
    let chars = 0;
    for (const item of Array.isArray(items) ? items : []) {
        const lineLength = item.name.length + 2 + String(item.description ?? '').length;
        if (current.length > 0 && (current.length >= perCall || chars + lineLength + 1 > maxChars)) {
            groups.push(current);
            current = [];
            chars = 0;
        }
        current.push(item);
        chars += lineLength + 1;
    }
    if (current.length > 0)
        groups.push(current);
    return groups.map((batchItems, position) => ({
        items: batchItems,
        index: position + 1,
        total: groups.length,
    }));
}
/**
 * Build the state text for one batch.
 *
 * @param options - request, batch items, position, request budget and prompt.
 * @returns formatted state text.
 */
export function buildState(options) {
    const { request, items, index, total, maxRequestChars, prompt } = options;
    const lines = (Array.isArray(items) ? items : []).map((item, position) => `${prompt.itemPrefix}_${position + 1}: ${item.name}${item.description ? `: ${item.description}` : ''}`);
    return [
        'USER REQUEST:',
        clip(String(request ?? '').trim(), maxRequestChars),
        '',
        `${prompt.catalogTitle} (batch ${index} of ${total}):`,
        ...lines,
    ].join('\n');
}
/**
 * Build one probability-of-fit question per item in a batch.
 *
 * @param items - batch items in question order.
 * @param prompt - catalog wording.
 * @returns typed questions keyed by item prefix and position.
 */
export function buildQuestions(items, prompt) {
    const questions = {};
    (Array.isArray(items) ? items : []).forEach((item, position) => {
        const key = `${prompt.itemPrefix}_${position + 1}`;
        questions[key] = {
            type: 'noul',
            instructions: prompt.question(position + 1, item.name),
            criteria: {
                true: prompt.trueCriterion,
                false: prompt.falseCriterion,
            },
        };
    });
    return questions;
}
/**
 * Select the items whose fit probability crosses the threshold.
 *
 * @param answers - provider answers for one batch.
 * @param items - batch in question order.
 * @param prompt - catalog wording.
 * @param threshold - minimum probability.
 * @returns selected items with probability and certainty.
 */
export function selectFitting(answers, items, prompt, threshold) {
    const selected = [];
    (Array.isArray(items) ? items : []).forEach((item, position) => {
        const answer = answers?.[`${prompt.itemPrefix}_${position + 1}`];
        if (answer === null || answer === undefined || typeof answer !== 'object')
            return;
        const probability = yesOf(answer);
        if (!Number.isFinite(probability) || probability < threshold)
            return;
        selected.push({
            name: item.name,
            probability: round(probability),
            certainty: round(certaintyOf(answer)),
        });
    });
    return selected;
}
/**
 * Merge selections from several batches, keeping the best score per item.
 *
 * @param lists - selected lists per batch.
 * @param maxItems - ceiling of items returned.
 * @returns items sorted by descending probability.
 */
export function mergeSelected(lists, maxItems) {
    const best = new Map();
    for (const list of Array.isArray(lists) ? lists : []) {
        for (const entry of Array.isArray(list) ? list : []) {
            const current = best.get(entry.name);
            if (current === undefined || entry.probability > current.probability) {
                best.set(entry.name, entry);
            }
        }
    }
    const limit = typeof maxItems === 'number' && maxItems > 0 ? Math.floor(maxItems) : 3;
    return [...best.values()]
        .sort((left, right) => right.probability - left.probability || left.name.localeCompare(right.name))
        .slice(0, limit);
}
/**
 * Score every catalog item against a request, in bounded parallel batches.
 *
 * @param options - items, request, judge callback, prompt, limits and signal.
 * @returns the selected items plus counts and failure reason.
 */
export async function scoreCatalog(options) {
    const { items, request, judge, signal, judgeTool, prompt, limits, threshold, maxItems } = options;
    const requestText = String(request ?? '').trim();
    if (items.length === 0 || requestText.length === 0) {
        return { ok: true, offered: 0, evaluated: 0, batches: 0, selected: [] };
    }
    const groups = splitBatches(items, {
        maxCatalogChars: options.maxCatalogChars,
        perCall: limits.perCall,
        defaultMaxCatalogChars: 8000,
    });
    const outcomes = await Promise.all(groups.map(async (group) => {
        const state = buildState({
            request: requestText,
            items: group.items,
            index: group.index,
            total: group.total,
            maxRequestChars: limits.maxRequestChars,
            prompt,
        });
        const questions = buildQuestions(group.items, prompt);
        try {
            return { group, outcome: await judge(judgeTool, state, questions, signal) };
        }
        catch (error) {
            return {
                group,
                outcome: { failed: String(error instanceof Error ? error.message : error) },
            };
        }
    }));
    const selected = [];
    let evaluated = 0;
    let answered = 0;
    let model;
    let reason;
    for (const { group, outcome } of outcomes) {
        if (outcome?.answers === undefined) {
            reason = outcome?.skipped ?? outcome?.failed ?? reason;
            continue;
        }
        answered += 1;
        evaluated += group.items.length;
        if (typeof outcome.model === 'string' && outcome.model.length > 0)
            model = outcome.model;
        selected.push(selectFitting(outcome.answers, group.items, prompt, threshold));
    }
    if (answered === 0) {
        return {
            ok: false,
            offered: items.length,
            evaluated: 0,
            batches: groups.length,
            selected: [],
            reason: String(reason ?? 'no answer'),
        };
    }
    return {
        ok: true,
        offered: items.length,
        evaluated,
        batches: groups.length,
        selected: mergeSelected(selected, maxItems),
        ...(model === undefined ? {} : { model }),
    };
}
