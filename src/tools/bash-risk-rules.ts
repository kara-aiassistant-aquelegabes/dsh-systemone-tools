/**
 * Classification rules of the shell risk gate.
 *
 * Decides whether one command line deserves a provider call and which segments
 * carry the git, install and GitHub carve-outs. Kept apart from the gate's
 * state builder and policy decision so each file owns one concern.
 */
import type { BashRiskConfig } from '../types.js';

/** Substrings that keep a `gh` invocation judged, lowercased before use. */
export const defaultJudgedGh = [
  'api',
  'repo delete',
  'repo archive',
  'release delete',
  'secret set',
  'secret delete',
  'variable set',
  'variable delete',
  'auth logout',
  'extension remove',
  'gpg-key delete',
  'ssh-key delete',
  'run delete',
  'cache delete',
  'workflow delete',
];

/** Substrings that make a git invocation worth judging. Lowercased before use. */
export const defaultDestructiveGit = [
  'push --force',
  'push -f',
  'push --delete',
  'push -d',
  'push --mirror',
  'reset --hard',
  'clean -f',
  'clean -d',
  'branch -d',
  'filter-branch',
  'filter-repo',
  'stash drop',
  'stash clear',
  'reflog delete',
  'update-ref -d',
  'git rm',
  'checkout -- .',
  'checkout .',
  'restore .',
  'gc --prune',
];

/** Substrings that keep a package-manager invocation under judgement. */
export const defaultJudgedPackage = ['publish', 'unpublish', 'deprecate', 'dist-tag'];

export type SegmentVerdict = 'skip' | 'judge' | 'plain';

/** Shell risk configuration fields read by the classifier. */
export interface BashRiskRulesConfig {
  exemptPatterns?: readonly string[];
  inspectPatterns?: readonly string[];
  git?: { enabled?: boolean; destructive?: readonly string[] };
  install?: { enabled?: boolean; judged?: readonly string[] };
  github?: { enabled?: boolean; judged?: readonly string[] };
}

/**
 * Prefix a segment may carry before the command word, and still be that command.
 *
 * Covers, in any combination and order:
 *   `VAR=value`   environment for this one command
 *   `sudo`        optionally with flags (`sudo -E`, `sudo -u user`)
 *   `command`     bypasses aliases and functions
 *   `env`         optionally with flags
 *   a path        `/usr/bin/git`, `./git`, `/root/.local/bin/gh`
 *
 * The path is the one that mattered: before 2026-12-08 the anchor required the
 * bare word, so `/usr/bin/git push --force` was parsed as "not git" and judged
 * on the full line.
 */
const CMD_PREFIX =
  String.raw`^\s*(?:[A-Za-z_][A-Za-z0-9_]*=\S*\s+|sudo(?:\s+-\S+)*\s+|command\s+|env(?:\s+-\S+)*\s+)*` +
  String.raw`\/?(?:[A-Za-z0-9._-]+\/)*`;

/** A segment that starts a git invocation. */
const GIT_START = new RegExp(`${CMD_PREFIX}git\\s+\\S`);

/** A segment that starts a GitHub CLI invocation. */
const GH_START = new RegExp(`${CMD_PREFIX}gh\\s+\\S`);

/** Managers whose install verbs are ordinary work. */
const MANAGERS = new Set(['pnpm', 'npm', 'yarn', 'bun']);

/** Verbs that install, at any position after the manager. */
const INSTALL_VERBS = new Set(['install', 'i', 'add', 'ci', 'update']);

/** Verbs of `dsh plugin` that install or list. */
const PLUGIN_VERBS = new Set(['add', 'install', 'list', 'link']);

/**
 * Split a shell line into command segments.
 *
 * @param text - command line as written.
 * @returns non-empty segments in order.
 */
function segmentsOf(text: string): string[] {
  return String(text)
    .split(/\s*(?:&&|\|\||;|\||\n)\s*/)
    .filter((segment) => segment.trim().length > 0);
}

/** Lowercase and collapse whitespace in one segment or pattern. */
const normalize = (value: string): string => String(value).replace(/\s+/g, ' ').trim().toLowerCase();

/** Split a normalized segment into lowercase tokens. */
const tokensOf = (segment: string): string[] => normalize(segment).split(' ').filter(Boolean);

/**
 * Index of the command word, after `VAR=value` prefixes and `sudo`.
 *
 * Flags are deliberately not parsed: `pnpm -C /some/path install` puts a value
 * between the manager and its verb, and anchoring the verb to a fixed position
 * is what let that form slip through on 2026-12-07.
 *
 * @param tokens - tokens of one segment.
 * @returns index of the command word.
 */
function commandIndex(tokens: readonly string[]): number {
  let index = 0;
  while (index < tokens.length) {
    const token = tokens[index];
    if (token === undefined) break;
    if (token === 'sudo' || /^[a-z_][a-z0-9_]*=/.test(token)) {
      index += 1;
      continue;
    }
    break;
  }
  return index;
}

/**
 * The first two words after `gh`, lowercased: the verb and its sub-verb.
 *
 * @param segment - one shell segment.
 * @returns verb phrase such as `issue close` or `api`.
 */
function ghVerbOf(segment: string): string {
  const tokens = tokensOf(segment);
  const start = commandIndex(tokens);
  const after = tokens.slice(start + 1).filter((token) => !token.startsWith('-'));
  return after.slice(0, 2).join(' ');
}

/**
 * Classify one segment under the git, GitHub and install carve-outs.
 *
 * @param segment - one shell segment.
 * @param git - git carve-out configuration.
 * @param install - install carve-out configuration.
 * @param github - GitHub CLI carve-out configuration.
 * @returns skip, judge or plain.
 */
function classify(
  segment: string,
  git: { enabled?: boolean; destructive?: readonly string[] },
  install: { enabled?: boolean; judged?: readonly string[] },
  github: { enabled?: boolean; judged?: readonly string[] },
): SegmentVerdict {
  const normalized = normalize(segment);

  if (git.enabled !== false && GIT_START.test(segment)) {
    const destructive = (git.destructive ?? defaultDestructiveGit).map(normalize);
    return destructive.some((pattern) => pattern.length > 0 && normalized.includes(pattern)) ? 'judge' : 'skip';
  }

  if (github.enabled !== false && GH_START.test(segment)) {
    const judged = github.judged ?? defaultJudgedGh;
    const verb = ghVerbOf(segment);
    // A judged entry matches when it is the whole verb phrase (`api`), a prefix
    // of it (`repo` for `repo delete`), or contained in it.
    const hit = judged.some((pattern) => {
      const wanted = normalize(pattern);
      if (wanted.length === 0) return false;
      return verb === wanted || verb.startsWith(`${wanted} `) || verb.includes(wanted);
    });
    return hit ? 'judge' : 'skip';
  }

  if (install.enabled !== false) {
    const tokens = tokensOf(segment);
    const head = tokens[commandIndex(tokens)];
    const after = tokens.slice(commandIndex(tokens) + 1);
    const judged = (install.judged ?? defaultJudgedPackage).map(normalize);
    const publishing = judged.some((pattern) => pattern.length > 0 && normalized.includes(pattern));

    if (head === 'dsh' && after[0] === 'plugin') {
      if (publishing) return 'judge';
      if (after.some((token) => PLUGIN_VERBS.has(token))) return 'skip';
    }
    if (head !== undefined && MANAGERS.has(head)) {
      if (publishing) return 'judge';
      if (after.some((token) => INSTALL_VERBS.has(token))) return 'skip';
    }
  }

  return 'plain';
}

/**
 * Whether a command line deserves a provider call.
 *
 * @param command - command line as written by the model.
 * @param config - bashRisk section.
 * @returns true when the gate should inspect it.
 */
export function shouldInspect(command: string, config: BashRiskRulesConfig): boolean {
  const text = String(command ?? '');
  if (text.trim().length === 0) return false;
  // A partial config must not throw here: the hook's catch would fail open and
  // the gate would vanish without a trace. A missing list means "inspect nothing".
  const exempt = (config.exemptPatterns ?? []).some((pattern) => pattern.length > 0 && text.includes(pattern));
  if (exempt) return false;

  const git = config.git ?? {};
  const install = config.install ?? {};
  const github = config.github ?? {};
  const judged: string[] = [];
  let forced = false;

  for (const segment of segmentsOf(text)) {
    const verdict = classify(segment, git, install, github);
    if (verdict === 'skip') continue;
    if (verdict === 'judge') forced = true;
    judged.push(segment);
  }

  if (forced) return true;
  return (config.inspectPatterns ?? []).some((pattern) => pattern.length > 0 && judged.join(' ; ').includes(pattern));
}

export type { BashRiskConfig };
