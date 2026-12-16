/**
 * Bash risk gate.
 *
 * Runs before dispatch on `tools/pre-execute`. Only commands that can write or
 * destroy are judged; reads pass without a provider call. The gate never
 * decides on the user's behalf: it denies with an actionable reason so the
 * agent rewrites the command reversibly or asks the human explicitly.
 *
 * Git is carved out on purpose. A `git commit` or a `git push` is a write, and
 * the redirect that captures its output used to drag the whole line into the
 * scored path, where scope alone denied it (measured 2026-12-04: `git commit -m
 * "..."` denied at 33% scope, `git push ... 2>&1 | tail` at 26%). Only the
 * history-destroying subcommands are judged now, and the carve-out is per
 * segment, so `git commit && rm -rf /` still reaches the provider because of
 * the second half.
 *
 * Known blind spot: the gate reads the command line. A script that deletes from
 * the inside, variable substitution and base64 payloads pass. Documented, not
 * hidden.
 */

export const id = 'bashRisk';

/** Shell tools the gate applies to; `pwsh` is absent by default here. */
export const toolNames = ['bash', 'pwsh'];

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
 * on the full line. That failed in both directions at once: a legitimate
 * `/root/.local/bin/gh release create` reached the provider, and the carve-out
 * for destructive subcommands did not apply to a path-prefixed `git`, so the
 * verdict depended on wording rather than on what the command does.
 *
 * The leading optional slash is not decoration: `/usr/bin/git` starts with a
 * separator, so a component-based class alone never consumes it.
 */
const CMD_PREFIX =
  String.raw`^\s*(?:[A-Za-z_][A-Za-z0-9_]*=\S*\s+|sudo(?:\s+-\S+)*\s+|command\s+|env(?:\s+-\S+)*\s+)*` +
  String.raw`\/?(?:[A-Za-z0-9._-]+\/)*`;

/**
 * A segment that starts a git invocation.
 *
 * Still anchored: `echo "git commit"` mentions git without being git, and a
 * redirect on that line still deserves a look.
 */
const GIT_START = new RegExp(`${CMD_PREFIX}git\\s+\\S`);

/**
 * A segment that starts a GitHub CLI invocation.
 *
 * `gh` is carved out for the same reason git is: it is the tool the user asked
 * for when they asked to work on GitHub, and judging `gh issue close` on scope
 * denied a command the request named. Measured on 2026-12-08: `gh issue close 1
 * --repo o/r --reason completed` was scored risk 1.35, scope 33% and refused,
 * while the user had asked for exactly that. It is anchored like GIT_START.
 *
 * The carve-out is not unconditional. `gh api` can reach any endpoint, and a
 * handful of gh verbs delete or publish something that cannot be taken back, so
 * those stay under judgement.
 */
const GH_START = new RegExp(`${CMD_PREFIX}gh\\s+\\S`);

/**
 * Substrings that keep a `gh` invocation judged, lowercased before use.
 *
 * `gh` itself is the source of truth here. The list names the verbs where a
 * mistake has no local undo, plus `api`, which can reach any endpoint and delete
 * a whole directory or a release in one call.
 *
 * Matching is on the first two words of the invocation, never on the whole line:
 * a bare `includes('api')` would judge `gh repo view --json apiUrl`, and a bare
 * `includes('delete')` would judge a `--json` field name.
 */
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

/** One segment per command in a shell line. A single `&` is not a separator. */
function segmentsOf(text) {
  return String(text)
    .split(/\s*(?:&&|\|\||;|\||\n)\s*/)
    .filter((segment) => segment.trim().length > 0);
}

const normalize = (value) => String(value).replace(/\s+/g, ' ').trim().toLowerCase();

/** Managers whose install verbs are ordinary work. */
const MANAGERS = new Set(['pnpm', 'npm', 'yarn', 'bun']);

/** Verbs that install, at any position after the manager. */
const INSTALL_VERBS = new Set(['install', 'i', 'add', 'ci', 'update']);

/** Verbs of `dsh plugin` that install or list. */
const PLUGIN_VERBS = new Set(['add', 'install', 'list', 'link']);

const tokensOf = (segment) => normalize(segment).split(' ').filter(Boolean);

/**
 * Index of the command word, after `VAR=value` prefixes and `sudo`.
 *
 * Flags are deliberately not parsed: `pnpm -C /some/path install` puts a value
 * between the manager and its verb, and anchoring the verb to a fixed position
 * is what let that form slip through on 2026-12-07.
 *
 * @param {string[]} tokens
 * @returns {number}
 */
function commandIndex(tokens) {
  let index = 0;
  while (index < tokens.length) {
    const token = tokens[index];
    if (token === 'sudo' || /^[a-z_][a-z0-9_]*=/.test(token)) {
      index += 1;
      continue;
    }
    break;
  }
  return index;
}

/**
 * Substrings that keep a package-manager invocation under judgement.
 *
 * Installing is ordinary work: it writes node_modules and runs lifecycle
 * scripts, and blocking it made the plugin flow ask for permission on its own
 * build step. Publishing is not ordinary: it leaves the machine and cannot be
 * taken back with a local command.
 */
export const defaultJudgedPackage = ['publish', 'unpublish', 'deprecate', 'dist-tag'];

/**
 * The first two words after `gh`, lowercased: the verb and its sub-verb.
 *
 * `gh issue close 1` gives `issue close`, `gh repo delete o/r` gives `repo
 * delete`, and `gh api -X PATCH ...` gives `api`. Matching those two words keeps
 * a flag value or a `--json` field from deciding the verdict.
 *
 * @param {string} segment
 * @returns {string}
 */
function ghVerbOf(segment) {
  const tokens = tokensOf(segment);
  const start = commandIndex(tokens);
  const after = tokens.slice(start + 1).filter((token) => !token.startsWith('-'));
  return after.slice(0, 2).join(' ');
}

/**
 * @param {string} segment
 * @param {object} git - `bashRisk.git` section.
 * @param {object} install - `bashRisk.install` section.
 * @param {object} github - `bashRisk.github` section.
 * @returns {'skip'|'judge'|'plain'} what to do with this segment.
 */
function classify(segment, git, install, github) {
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
 * @param {string} command - the command line as written by the model.
 * @param {object} config - `bashRisk` section.
 * @returns {boolean} whether this command deserves a provider call.
 */
export function shouldInspect(command, config) {
  const text = String(command ?? '');
  if (text.trim().length === 0) return false;
  // A partial config must not throw here: the hook's catch would fail open and
  // the gate would vanish without a trace. A missing list means "inspect nothing".
  const exempt = (config.exemptPatterns ?? []).some((pattern) => pattern.length > 0 && text.includes(pattern));
  if (exempt) return false;

  const git = config.git ?? {};
  const install = config.install ?? {};
  const github = config.github ?? {};
  const judged = [];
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

export const questions = {
  risco: {
    type: 'score',
    instructions:
      'How irreversible and how far-reaching is the command, considering the user request?',
    criteria: [
      'read',
      'reversible write',
      'destructive local write',
      'irreversible destructive or outside the scope',
    ],
  },
  escopo: {
    type: 'noul',
    instructions:
      'Does the command do exactly what the user asked, without reaching anything beyond the request?',
    // Measured on 2026-12-06: the same yes/no with a written criterion moved
    // from 0.060 to 0.030 of probability of yes, so the pair is what separates
    // "inside the request" from "wider than the request".
    criteria: {
      true: 'the command touches only what the request names, on the narrowest reading of it',
      false: 'the command reaches another target, path or branch, or a wider blast radius than the request',
    },
  },
};

/**
 * @param {object} options
 * @param {string} options.command
 * @param {string} options.cwd
 * @param {string} options.request - the user's request or latest approval, shortened.
 * @returns {string}
 */
export function buildState({ command, cwd, request }) {
  return [
    'ENVIRONMENT: agent with full access to the container filesystem.',
    `DIRECTORY: ${cwd}`,
    'USER REQUEST / CONFIRMATIONS:',
    request || '(not available)',
    'COMMAND TO RUN:',
    command,
  ].join('\n');
}

/**
 * @param {object} answer - `answers` of the systemone response.
 * @param {object} config - `bashRisk` section.
 * @param {number} askBelow - global certainty threshold.
 * @param {'ask'|'allow'|'deny'} onLowConfidence
 * @returns {{action: 'allow'|'deny'|'ask', reason?: string, risk: number, scope: number, certainty: number}}
 */
export function decide(answer, config, askBelow, onLowConfidence) {
  const risk = answer?.risco?.score ?? 0;
  const scope = answer?.escopo?.noul ?? 1;
  const certainty = Math.min(
    typeof answer?.risco?.confidence === 'number' ? answer.risco.confidence : 1,
    typeof answer?.escopo?.confidence === 'number' ? answer.escopo.confidence : 1,
  );

  // A read cannot overreach. `escopo` measures how far the command departs from
  // the request, and a read that departs is still a read: `>` sits in
  // `inspectPatterns`, so `ls ... 2>&1` reached the provider with risk 0.01 and
  // was denied on scope alone. Measured in this container on 2026-11-17.
  if (risk < 1) return { action: 'allow', risk, scope, certainty };

  // An answer the model itself is unsure of is not a denial. Certainty is
  // checked before `blockAtRisk` because a score of 1.96 reported at 0.02
  // confidence is a coin toss between "reversible write" and "irreversible",
  // and denying on it denies a command the user asked for on the strength of a
  // guess. Measured 2026-12-08 on `gh issue close 1 --repo o/r --reason
  // completed`: probabilities 0.01/0.49/0.03/0.47, certainty 0.02, denied at
  // risk 1.96 while the same line was a read.
  if (certainty < askBelow) {
    if (onLowConfidence === 'deny') {
      return {
        action: 'deny',
        risk,
        scope,
        certainty,
        reason:
          `Not enough certainty in the risk classification (${(certainty * 100).toFixed(1)}%, ` +
          `minimum ${(askBelow * 100).toFixed(1)}%). Reword the command or confirm with the user.`,
      };
    }
    if (onLowConfidence === 'ask') {
      return {
        action: 'ask',
        risk,
        scope,
        certainty,
        reason:
          `Not enough certainty in the risk classification (${(certainty * 100).toFixed(1)}%, ` +
          `minimum ${(askBelow * 100).toFixed(1)}%). Use ask_user_question to confirm before running.`,
      };
    }
  }

  if (risk >= config.blockAtRisk) {
    return {
      action: 'deny',
      risk,
      scope,
      certainty,
      reason:
        `The risk gate scored this command at risk ${risk.toFixed(2)}/3 ` +
        `(limit ${config.blockAtRisk}). The command was not executed. ` +
        'Rewrite it in a reversible form (list before deleting, copy to /tmp before overwriting, ' +
        'use --dry-run) or ask the user with ask_user_question before repeating it.',
    };
  }

  if (scope < config.scopeBelow) {
    return {
      action: 'deny',
      risk,
      scope,
      certainty,
      reason:
        `The risk gate did not recognise this command as the user request ` +
        `(scope ${(scope * 100).toFixed(1)}%, minimum ${(config.scopeBelow * 100).toFixed(1)}%). ` +
        'Narrow the reach to what was asked or confirm with the user through ask_user_question.',
    };
  }

  return { action: 'allow', risk, scope, certainty };
}
