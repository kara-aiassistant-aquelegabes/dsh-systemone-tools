/**
 * Normalized view of injection filter decisions for the settings activity
 * panel.
 *
 * The reader opens the daily JSONL audit files under the configured log
 * directory, keeps only `kind: 'decision'` records of the `injection` tool and
 * returns metadata plus bounded, sanitized excerpts of flagged paragraphs.
 * The full page, URL path and query string never enter the payload.
 */
import fs from 'node:fs';
import path from 'node:path';
import { tunables } from './config-loader.js';
import { ruleSeverity } from './tools/injection-rules.js';
/** Empty aggregate used when logging is off or nothing was recorded. */
function emptySummary() {
    return { events: 0, high: 0, medium: 0, low: 0, removed: 0, noted: 0, sanitized: 0, lastAt: null };
}
/**
 * Read a bounded tail of one file.
 *
 * @param file - absolute log file path.
 * @param maxBytes - maximum tail size.
 * @returns tail text and whether its first line may be partial.
 */
function readTail(file, maxBytes) {
    const stat = fs.statSync(file);
    const size = stat.size;
    if (size === 0)
        return { text: '', droppedHead: false };
    const start = Math.max(0, size - maxBytes);
    const fd = fs.openSync(file, 'r');
    try {
        const buffer = Buffer.alloc(size - start);
        fs.readSync(fd, buffer, 0, buffer.length, start);
        return { text: buffer.toString('utf8'), droppedHead: start > 0 };
    }
    finally {
        fs.closeSync(fd);
    }
}
/**
 * Read a non-negative integer field with a default.
 *
 * @param value - raw field.
 * @returns safe count.
 */
function countOf(value) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
        return 0;
    return Math.min(1_000_000, Math.floor(value));
}
/**
 * Clip a string field without keeping control characters.
 *
 * @param value - raw field.
 * @param max - maximum length.
 * @returns clean string, or undefined when empty.
 */
function cleanString(value, max) {
    if (typeof value !== 'string')
        return undefined;
    const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
    if (cleaned.length === 0)
        return undefined;
    return cleaned.slice(0, max);
}
/**
 * Read the raw rule id list.
 *
 * @param value - raw field.
 * @returns unique clipped rule ids.
 */
function rulesOf(value) {
    if (!Array.isArray(value))
        return [];
    const seen = new Set();
    const result = [];
    for (const item of value) {
        const id = cleanString(item, 64);
        if (id === undefined || seen.has(id))
            continue;
        seen.add(id);
        result.push(id);
        if (result.length >= 20)
            break;
    }
    return result;
}
/**
 * Clip and flatten one excerpt without keeping control characters.
 *
 * @param value - raw excerpt text.
 * @param max - maximum length.
 * @returns clean single-line text, or undefined when empty.
 */
function excerptTextOf(value, max) {
    if (typeof value !== 'string')
        return undefined;
    const cleaned = value.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (cleaned.length === 0)
        return undefined;
    return cleaned.slice(0, max);
}
/**
 * Read the bounded excerpt list of one audit record.
 *
 * @param value - raw field.
 * @returns normalized excerpts, empty for old or malformed records.
 */
function excerptsOf(value) {
    if (!Array.isArray(value))
        return [];
    const limits = tunables.injectionLog;
    const excerpts = [];
    for (const item of value) {
        if (excerpts.length >= limits.maxExcerptsPerEvent)
            break;
        if (item === null || typeof item !== 'object' || Array.isArray(item))
            continue;
        const record = item;
        const text = excerptTextOf(record.text, limits.maxExcerptChars);
        if (text === undefined)
            continue;
        const action = record.action === 'remove' ? 'remove' : record.action === 'note' ? 'note' : undefined;
        if (action === undefined)
            continue;
        excerpts.push({ action, rules: rulesOf(record.rules), text });
    }
    return excerpts;
}
/**
 * Derive the risk grade when an older record lacks the explicit field.
 *
 * @param explicit - stored risk value.
 * @param removed - removed paragraph count.
 * @param noted - annotated paragraph count.
 * @param sanitized - whether invisible characters were cleaned.
 * @param rules - rule ids.
 * @returns high, medium, low or none.
 */
function riskOf(explicit, removed, noted, sanitized, rules) {
    if (explicit === 'high' || explicit === 'medium' || explicit === 'low' || explicit === 'none') {
        return explicit;
    }
    if (removed > 0)
        return 'high';
    if (noted > 0)
        return 'medium';
    let severity;
    for (const ruleId of rules) {
        const current = ruleSeverity(ruleId);
        if (current === 'high')
            return 'high';
        if (current === 'medium')
            severity = 'medium';
        else if (current === 'low' && severity === undefined)
            severity = 'low';
    }
    if (severity === 'medium')
        return 'medium';
    if (severity === 'low' || sanitized)
        return 'low';
    return 'none';
}
/**
 * Convert one raw audit line into a panel event.
 *
 * @param record - parsed JSON record.
 * @returns normalized event, or undefined for a malformed record.
 */
function normalizeEvent(record) {
    const rawAt = record.at;
    if (typeof rawAt !== 'string')
        return undefined;
    const date = new Date(rawAt);
    if (!Number.isFinite(date.getTime()))
        return undefined;
    const removed = countOf(record.removed);
    const noted = countOf(record.noted);
    const sanitized = record.sanitized === true;
    const rules = rulesOf(record.rules);
    const action = cleanString(record.action, 20) ?? (removed > 0 ? 'remove' : noted > 0 ? 'note' : 'clean');
    const originHost = cleanString(record.originHost, 120) ?? null;
    const rawModel = cleanString(record.model, 80);
    const event = {
        at: date.toISOString(),
        tool: cleanString(record.target, 60) ?? 'injection',
        originHost,
        risk: riskOf(record.risk, removed, noted, sanitized, rules),
        action,
        rules,
        removed,
        noted,
        judged: countOf(record.judged),
        candidates: countOf(record.candidates),
        sanitized,
        fenced: record.fenced === true,
        truncated: record.truncated === true,
        excerpts: excerptsOf(record.excerpts),
    };
    if (rawModel !== undefined)
        event.model = rawModel;
    return event;
}
/**
 * Compute aggregate counts over the loaded events.
 *
 * @param events - normalized events, newest first.
 * @returns summary counts.
 */
function summarize(events) {
    const summary = emptySummary();
    summary.events = events.length;
    for (const event of events) {
        if (event.risk === 'high')
            summary.high += 1;
        else if (event.risk === 'medium')
            summary.medium += 1;
        else if (event.risk === 'low')
            summary.low += 1;
        summary.removed += event.removed;
        summary.noted += event.noted;
        if (event.sanitized)
            summary.sanitized += 1;
        if (summary.lastAt === null || event.at > summary.lastAt)
            summary.lastAt = event.at;
    }
    return summary;
}
/**
 * Build the UTC date stems of the last windowDays days, newest first.
 *
 * @param now - current timestamp in milliseconds.
 * @param windowDays - number of days to include.
 * @returns YYYY-MM-DD stems.
 */
function dayStems(now, windowDays) {
    const stems = [];
    const base = new Date(now);
    base.setUTCHours(0, 0, 0, 0);
    for (let offset = 0; offset < windowDays; offset += 1) {
        stems.push(new Date(base.getTime() - offset * 86_400_000).toISOString().slice(0, 10));
    }
    return stems;
}
/**
 * Read and normalize recent injection decisions from the audit log directory.
 *
 * @param dir - log directory.
 * @param options - logging switch, page request and clock override.
 * @returns payload with summary, pagination metadata and the requested page.
 */
export function readInjectionLog(dir, options = {}) {
    const now = options.now ?? Date.now();
    const limits = tunables.injectionLog;
    const pageSize = Math.max(1, limits.maxReturned);
    const generatedAt = new Date(now).toISOString();
    if (options.enabled === false) {
        return {
            enabled: false,
            windowDays: limits.windowDays,
            generatedAt,
            pagination: { page: 1, pageSize, total: 0, pages: 1 },
            summary: emptySummary(),
            events: [],
        };
    }
    const collected = [];
    for (const stem of dayStems(now, limits.windowDays)) {
        if (collected.length >= limits.maxEvents)
            break;
        const file = path.join(dir, `${stem}.jsonl`);
        let tail;
        try {
            tail = readTail(file, limits.maxBytesPerFile);
        }
        catch (error) {
            const code = error !== null && typeof error === 'object' ? error.code : undefined;
            if (code === 'ENOENT')
                continue;
            throw error;
        }
        const lines = tail.text.split('\n');
        if (tail.droppedHead)
            lines.shift();
        for (let index = lines.length - 1; index >= 0 && collected.length < limits.maxEvents; index -= 1) {
            const line = (lines[index] ?? '').trim();
            if (line.length === 0)
                continue;
            let parsed;
            try {
                parsed = JSON.parse(line);
            }
            catch {
                continue;
            }
            if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed))
                continue;
            const record = parsed;
            if (record.kind !== 'decision' || record.tool !== 'injection')
                continue;
            const event = normalizeEvent(record);
            if (event !== undefined)
                collected.push(event);
        }
    }
    collected.sort((left, right) => right.at.localeCompare(left.at));
    const summary = summarize(collected);
    const total = collected.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const requested = typeof options.page === 'number' && Number.isFinite(options.page) ? Math.floor(options.page) : 1;
    const page = Math.min(pages, Math.max(1, requested));
    return {
        enabled: true,
        windowDays: limits.windowDays,
        generatedAt,
        pagination: { page, pageSize, total, pages },
        summary,
        events: collected.slice((page - 1) * pageSize, page * pageSize),
    };
}
