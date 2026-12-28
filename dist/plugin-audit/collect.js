/**
 * File collection for the static plugin scanner.
 *
 * Reads the compiled output when present (dist/ and lib/), plus bin/,
 * scripts/, assets/ and shipped skill directories, under strict size and
 * count ceilings. Pure reads: nothing here executes or writes.
 *
 * @module @kara/dsh-systemone-tools/plugin-audit/collect
 */
import fs from 'node:fs';
import path from 'node:path';
import { tunables } from '../config-loader.js';
import { DEFAULT_AUDIT_LIMITS } from './types.js';
/** Source extensions the scanner reads as code. */
const CODE_EXTENSIONS = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts', '.jsx', '.tsx']);
/** Directory names never walked, wherever they appear. */
const SKIP_DIRS = new Set([
    'node_modules', '.git', '.pnpm', '.history', 'test', 'tests', '__tests__', 'spec', 'coverage', 'docs', 'examples', '.github',
]);
/** Largest package.json the scanner parses. */
const MANIFEST_MAX_BYTES = 512 * 1024;
/**
 * Resolve effective scan limits from options or the immutable constants.
 *
 * @param options - caller options, when present.
 * @returns the limits in force.
 */
export function limitsOf(options) {
    return options?.limits ?? tunables.pluginAudit ?? DEFAULT_AUDIT_LIMITS;
}
/**
 * Whether a relative path looks like shipped instruction text.
 *
 * @param relative - package-relative path with forward slashes.
 * @returns true for skill and prompt material.
 */
function isSkillPath(relative) {
    return /(^|\/)(skills?|prompts?)(\/|$)/i.test(relative)
        || /SKILL\.md$/i.test(relative)
        || /\.prompt$/i.test(relative)
        || /(^|\/)instructions\.md$/i.test(relative)
        || (/\.md$/i.test(relative) && /(^|\/)assets(\/|$)/i.test(relative));
}
/**
 * Whether a package-relative path resolves outside the package root.
 *
 * @param relative - path relative to the canonical package root.
 * @returns true when the path climbs out or is absolute.
 */
function escapesPackage(relative) {
    return relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative);
}
/**
 * Collect scannable files from one package directory.
 *
 * @param dir - package root.
 * @param manifest - parsed manifest, for its declared entry file.
 * @param limits - scan ceilings.
 * @returns code and skill contents keyed by package-relative path, plus notes.
 */
export function collectFiles(dir, manifest, limits) {
    const sources = new Map();
    const skills = new Map();
    const notes = [];
    const base = (() => {
        try {
            return fs.realpathSync(dir);
        }
        catch {
            return path.resolve(dir);
        }
    })();
    let budgetFiles = 0;
    let skippedOversize = 0;
    let truncated = false;
    /** Read one file into the code or skill bucket when it fits the budget. */
    const take = (absolute) => {
        const relative = path.relative(base, absolute).split(path.sep).join('/');
        if (sources.has(relative) || skills.has(relative))
            return;
        if (/\.d\.[cm]?ts$/i.test(absolute))
            return;
        const extension = path.extname(absolute).toLowerCase();
        const skill = isSkillPath(relative);
        if (!skill && !CODE_EXTENSIONS.has(extension))
            return;
        if (budgetFiles >= limits.maxFiles) {
            truncated = true;
            return;
        }
        let size;
        try {
            size = fs.statSync(absolute).size;
        }
        catch {
            return;
        }
        if (size > limits.maxFileBytes) {
            skippedOversize += 1;
            return;
        }
        let content;
        try {
            content = fs.readFileSync(absolute, 'utf8');
        }
        catch {
            return;
        }
        budgetFiles += 1;
        if (skill)
            skills.set(relative, content);
        else
            sources.set(relative, content);
    };
    /** Walk one root depth-first in sorted order. */
    const walk = (rootAbs) => {
        const stack = [rootAbs];
        while (stack.length > 0) {
            const current = stack.pop() ?? '';
            let entries;
            try {
                entries = fs.readdirSync(current, { withFileTypes: true });
            }
            catch {
                continue;
            }
            entries.sort((left, right) => left.name.localeCompare(right.name));
            for (let index = entries.length - 1; index >= 0; index -= 1) {
                const entry = entries[index];
                if (entry === undefined)
                    continue;
                const absolute = path.join(current, entry.name);
                if (entry.isDirectory()) {
                    if (!SKIP_DIRS.has(entry.name))
                        stack.push(absolute);
                }
                else if (entry.isSymbolicLink()) {
                    let targetStat;
                    let realTarget;
                    try {
                        targetStat = fs.statSync(absolute);
                        realTarget = fs.realpathSync(absolute);
                    }
                    catch {
                        continue;
                    }
                    if (!targetStat.isFile())
                        continue;
                    const targetRelative = path.relative(base, realTarget);
                    if (escapesPackage(targetRelative)) {
                        const linkRelative = path.relative(base, absolute).split(path.sep).join('/');
                        notes.push(`symlink escapes package: ${linkRelative}`);
                        continue;
                    }
                    take(absolute);
                }
                else if (entry.isFile()) {
                    take(absolute);
                }
            }
        }
    };
    const roots = [];
    for (const candidate of ['dist', 'lib']) {
        if (fs.existsSync(path.join(base, candidate)))
            roots.push(candidate);
    }
    if (roots.length === 0)
        roots.push('.');
    for (const extra of ['bin', 'scripts', 'skills', 'prompts', 'assets']) {
        if (fs.existsSync(path.join(base, extra)) && !roots.includes(extra))
            roots.push(extra);
    }
    for (const rootName of roots) {
        const rootAbs = path.join(base, rootName);
        let realRoot;
        try {
            realRoot = fs.realpathSync(rootAbs);
        }
        catch {
            continue;
        }
        if (escapesPackage(path.relative(base, realRoot))) {
            const label = path.relative(base, rootAbs).split(path.sep).join('/') || '.';
            notes.push(`symlink escapes package: ${label}`);
            continue;
        }
        walk(rootAbs);
    }
    // The declared entry always counts, even outside the walked roots, but
    // never when it resolves outside the package.
    const mainEntry = typeof manifest.main === 'string' ? manifest.main : undefined;
    if (mainEntry !== undefined && mainEntry.trim() !== '') {
        const absolute = path.resolve(base, mainEntry);
        const entryRelative = path.relative(base, absolute);
        if (escapesPackage(entryRelative)) {
            notes.push(`declared entry escapes package: ${mainEntry}`);
        }
        else if (fs.existsSync(absolute) && fs.statSync(absolute).isFile()) {
            take(absolute);
        }
    }
    if (skippedOversize > 0)
        notes.push(`skipped ${skippedOversize} file(s) above the ${limits.maxFileBytes} byte scan limit`);
    if (truncated)
        notes.push(`scan stopped at the ${limits.maxFiles} file limit`);
    return { sources, skills, notes };
}
/**
 * Read and parse a package manifest, noting any failure instead of throwing.
 *
 * @param dir - package root.
 * @param notes - coverage notes to append to.
 * @returns the manifest record, empty when unreadable.
 */
export function readManifest(dir, notes) {
    const manifestPath = path.join(dir, 'package.json');
    try {
        if (fs.statSync(manifestPath).size > MANIFEST_MAX_BYTES) {
            notes.push('manifest unreadable: package.json above the 512 KiB scan limit');
            return {};
        }
        const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
            notes.push('manifest unreadable: package.json is not an object');
            return {};
        }
        return parsed;
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        notes.push(`manifest unreadable: ${message.split(dir).join('<package>')}`);
        return {};
    }
}
