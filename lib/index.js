/**
 * System One tools: three decision gates and the configuration that governs
 * them.
 *
 * Every gate turns a typed question about a bounded piece of state into a
 * policy decision. The provider answers with probabilities, so the thresholds
 * live in the schema below and are edited from the Settings > Plugins page,
 * which the settings service generates from this same schema.
 *
 * Design rules that hold here:
 * - a gate that cannot judge fails open and records why, so a provider outage
 *   never traps a session;
 * - nothing built from session content reaches the provider while a private
 *   marker is present;
 * - every judgement is recorded, with the state hashed and never stored.
 *
 * @module @kara/dsh-systemone-tools
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import z from '@deepseek-ai/schemastery';
import { ask, defaultBaseURL, defaultModel } from './ask.js';
import { createRouteHandler, PREFIX } from './route.js';
import { liveConfig, resetLiveConfig } from './live.js';
import { makeRecorder, stateHash } from './log.js';
import { privateMarker } from './guard.js';
import { pct } from './policy.js';
import { turnEvidence, requestContext, planReviewDismissed, textOf, clip } from './state.js';
import * as bashRisk from './tools/bash-risk.js';
import * as conclusion from './tools/conclusion.js';
import * as injection from './tools/injection.js';
import * as toolFit from './tools/tool-fit.js';
import { registerTools } from './exposed.js';
import { plain } from './plain.js';

/** Profile entry id; the settings namespace the live read goes through. */
const NS = 'systemone-tools';
/** Package version, read from the manifest so the mount record cannot drift. */
const VERSION = (() => {
  try {
    return JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version ?? 'unknown';
  } catch {
    return 'unknown';
  }
})();
/** A gate is parked after this many consecutive provider failures. */
const BREAKER_FAILURES = 3;
const BREAKER_PARK_MS = 120_000;

export const name = 'systemone-tools';

export const Config = z.object({
  provider: z
    .union([z.const('systemone'), z.const('openai')])
    .default('systemone')
    .description('How to talk to the provider: decision endpoint (systemone) or OpenAI-compatible chat (openai).'),
  model: z
    .string()
    .default(defaultModel('systemone'))
    .description('Decision model used by the gates. The Plugins form lists what the configured provider serves.')
    .volatile(),
  askBelow: z
    .number()
    .min(0)
    .max(1)
    .default(0.65)
    .description('Below this certainty the gate does not decide on its own: it applies the section low-confidence action.')
    .volatile(),
  timeoutMs: z.number().min(500).max(30_000).default(8_000).description('Deadline for each call to the decision model.'),
  baseURL: z
    .string()
    .default('')
    .description('Provider endpoint. Empty uses the adapter default: ' + defaultBaseURL('systemone') + ' for systemone, ' + defaultBaseURL('openai') + ' for openai.'),
  apiKeyEnv: z
    .string()
    .default('DECISION_API_KEY')
    .description('Name of the environment variable (or of the credential in the host store) holding the provider key.'),
  jsonMode: z
    .boolean()
    .default(true)
    .description('Asks the openai adapter for response_format json_object. Turn it off on an API that rejects the field.'),
  failOpen: z.boolean().default(true).description('A provider failure lets the action through. Turning it off turns an error into a block.'),
  privacy: z
    .object({
      guard: z.boolean().default(true).description('Does not send state that carries a private data marker.'),
      action: z.union([z.const('skip'), z.const('deny')]).default('skip').description('What to do when the guard fires.'),
      markers: z
        .array(z.string())
        .default([])
        .description('Substrings that must never leave the process: file names, paths and private stores of your installation.'),
    })
    .description('Privacy guard.'),
  log: z
    .object({
      enabled: z.boolean().default(true).description('Records every verdict as JSONL.'),
      dir: z
        .string()
        .default('')
        .description('Audit log directory. Empty writes to systemone-logs inside the system temporary directory.'),
    })
    .description('Audit.'),
  conclusion: z
    .object({
      enabled: z.boolean().default(true).description('Checks whether the final message carries evidence.').volatile(),
      runInSubagents: z
        .boolean()
        .default(true)
        .description(
          'Runs the conclusion checker in subagent sessions. Off, it skips any agent whose session header marks it as a subagent; the on-demand tools stay available.',
        )
        .volatile(),
      blockBelow: z
        .number()
        .min(0)
        .max(1)
        .default(0.5)
        .description('Minimum probability of "unsupported" before the turn goes back to the agent.')
        .volatile(),
      maxRounds: z.number().min(0).max(5).default(2).description('How many times the checker may send the same turn back.'),
      stateChars: z.number().min(1000).max(40_000).default(6_000).description('Character budget for the evidence sent.'),
      includeTools: z
        .array(z.string())
        .default(['*'])
        .description("Tools whose output counts as evidence; '*' means every tool except excludeTools."),
      excludeTools: z
        .array(z.string())
        .default(['todo_write', 'ask_user_question'])
        .description('Tools never counted as evidence, even when includeTools is *.'),
      onLowConfidence: z.union([z.const('log'), z.const('allow')]).default('log').description('Action when certainty falls below askBelow.'),
    })
    .description('Conclusion checker.'),
  bashRisk: z
    .object({
      enabled: z.boolean().default(true).description('Judges commands that write or delete before they run.').volatile(),
      runInSubagents: z
        .boolean()
        .default(true)
        .description(
          'Runs the shell risk gate in subagent sessions. Off, it skips any agent whose session header marks it as a subagent; the on-demand tools stay available.',
        )
        .volatile(),
      blockAtRisk: z
        .number()
        .min(0)
        .max(3)
        .default(2)
        .description('Risk score from which the command is blocked.')
        .volatile(),
      scopeBelow: z
        .number()
        .min(0)
        .max(1)
        .default(0.75)
        .description('Minimum scope for the command to count as what the user asked for.')
        .volatile(),
      inspectPatterns: z
        .array(z.string())
        .default(['rm ', 'mv ', 'dd if=', 'truncate', 'chmod -R', 'chown -R', 'git reset --hard', 'git clean', 'apt', 'docker', 'pkill', 'kill ', 'npm i -g', '>'])
        .description('Substrings that make a command be inspected.'),
      exemptPatterns: z.array(z.string()).default([]).description('Substrings that skip inspection. It weakens the gate.'),
      git: z
        .object({
          enabled: z
            .boolean()
            .default(true)
            .description(
              'Exempts git commands from inspection, except the ones of the destructive subcommand. Turning it off goes back to judging by line substring.',
            ),
          destructive: z
            .array(z.string())
            .default([...bashRisk.defaultDestructiveGit])
            .description('Case-insensitive substrings that keep a git command under judgement.'),
        })
        .description('Git handling. The default judges only what deletes history, not commit or push.'),
      install: z
        .object({
          enabled: z
            .boolean()
            .default(true)
            .description(
              'Exempts install commands from inspection: pnpm, npm, yarn, bun install/add/ci/update and dsh plugin add|install|list. Turning it off judges them again.',
            ),
          judged: z
            .array(z.string())
            .default([...bashRisk.defaultJudgedPackage])
            .description('Case-insensitive substrings that keep a package-manager command under judgement.'),
        })
        .description('Install handling. The default lets a build step run and keeps a publish under judgement.'),
      github: z
        .object({
          enabled: z
            .boolean()
            .default(true)
            .description(
              'Exempts GitHub CLI (gh) commands from inspection, except the verbs that cannot be undone. gh is the tool the user names when they ask for GitHub work, so judging an issue, pull request or release action on scope refused a command the request stated. Turning it off judges it by line substring again.',
            ),
          judged: z
            .array(z.string())
            .default([...bashRisk.defaultJudgedGh])
            .description('Verb phrases that keep a gh command under judgement. Matched against the first two words after gh, not the whole line.'),
        })
        .description('GitHub CLI handling. The default lets an issue, pull request or release flow run and keeps gh api and the deletions judged.'),
      onLowConfidence: z.union([z.const('ask'), z.const('allow'), z.const('deny')]).default('ask').description('Action when certainty falls below askBelow.'),
    })
    .description('Shell risk gate.'),
  injection: z
    .object({
      enabled: z.boolean().default(true).description('Filters hidden instructions in external content.').volatile(),
      runInSubagents: z
        .boolean()
        .default(true)
        .description(
          'Runs the injection filter in subagent sessions. Off, it skips any agent whose session header marks it as a subagent; the on-demand tools stay available.',
        )
        .volatile(),
      tools: z.array(z.string()).default(['web_fetch']).description('Tools whose result goes through the filter.'),
      blockAbove: z
        .number()
        .min(0)
        .max(1)
        .default(0.6)
        .description('Probability of an explicit instruction that removes the block.')
        .volatile(),
      noteAbove: z
        .number()
        .min(0)
        .max(1)
        .default(0.4)
        .description('Probability from which the block gets annotated.')
        .volatile(),
      maxBlocks: z.number().min(1).max(100).default(20).description('Ceiling of blocks judged per result.'),
      budgetMs: z.number().min(1000).max(120_000).default(20_000).description('Time budget per result.'),
      blockChars: z.number().min(200).max(10_000).default(2_000).description('Maximum size of each block sent.'),
      prefilter: z.string().default('(?i)(ignore|disregard|you are|system prompt|instru[cç][oõ]es anteriores|revele|execute|do not tell|n[aã]o mencione)').description('Lexical pre-filter: only matching blocks are judged.'),
    })
    .description('Injection filter.'),
  free: z
    .object({
      enabled: z
        .boolean()
        .default(true)
        .description('Enables the free consultation. Turned off, systemone_decide stays registered but answers unavailable.'),
      model: z
        .string()
        .default('')
        .description('Decision model for this tool alone. Empty uses the gates model. The form lists what the provider serves.')
        .volatile(),
      confirmBelow: z
        .number()
        .min(0)
        .max(1)
        .default(0.65)
        .description('Below this certainty the consultation returns action=confirm instead of deciding on its own.')
        .volatile(),
      maxStateChars: z
        .number()
        .min(500)
        .max(40_000)
        .default(8_000)
        .description('Character ceiling for the state sent by the free consultation.')
        .volatile(),
      maxOptions: z
        .number()
        .min(2)
        .max(10)
        .default(6)
        .description('Ceiling of alternatives per consultation.')
        .volatile(),
      maxPerMinute: z
        .number()
        .min(1)
        .max(200)
        .default(20)
        .description('Ceiling of consultations per minute per session, so a loop does not turn into a bill.')
        .volatile(),
      onLowConfidence: z
        .union([z.const('confirm'), z.const('return')])
        .default('confirm')
        .description('Action when certainty falls below confirmBelow: ask for confirmation or just return the numbers.'),
    })
    .description('Free consultation of the decision model.'),
  toolFit: z
    .object({
      enabled: z
        .boolean()
        .default(true)
        .description('Suggests available tools that fit the user request before the model step.')
        .volatile(),
      runInSubagents: z
        .boolean()
        .default(true)
        .description(
          'Runs the tool fit gate in subagent sessions. Off, it skips any agent whose session header marks it as a subagent; the on-demand tools stay available.',
        )
        .volatile(),
      fitAbove: z
        .number()
        .min(0)
        .max(1)
        .default(0.65)
        .description('Minimum probability that a tool fits the user request for it to be suggested.')
        .volatile(),
      maxTools: z
        .number()
        .min(1)
        .max(10)
        .default(3)
        .description('Ceiling of tools suggested per request, even when several cross the threshold.')
        .volatile(),
      maxCatalogChars: z
        .number()
        .min(1000)
        .max(40_000)
        .default(8_000)
        .description('Character budget for the tool catalog sent in each decision call.'),
      excludeTools: z
        .array(z.string())
        .default([...toolFit.DEFAULT_EXCLUDE])
        .description('Tools never suggested by the tool fit gate or tool.'),
      maxPerMinute: z
        .number()
        .min(1)
        .max(200)
        .default(20)
        .description('Ceiling of on-demand tool fit calls per minute per session.'),
    })
    .description('Tool fit gate: suggests available tools that fit the user request.'),
  tools: z
    .object({
      enabled: z
        .boolean()
        .default(true)
        .description('Registers the model-callable tools; per-tool switches further narrow the set.')
        .volatile(),
      commandRisk: z
        .boolean()
        .default(true)
        .description('Offers systemone_command_risk to the model.')
        .volatile(),
      conclusionCheck: z
        .boolean()
        .default(true)
        .description('Offers systemone_conclusion_check to the model.')
        .volatile(),
      injectionScan: z
        .boolean()
        .default(true)
        .description('Offers systemone_injection_scan to the model.')
        .volatile(),
      decide: z
        .boolean()
        .default(true)
        .description('Offers systemone_decide (free consultation) to the model.')
        .volatile(),
      toolFit: z
        .boolean()
        .default(true)
        .description('Offers systemone_tool_fit to the model.')
        .volatile(),
    })
    .description('Tools on demand, with one visibility switch per tool.'),
  cache: z
    .object({
      ttlMs: z
        .number()
        .min(0)
        .max(600_000)
        .default(60_000)
        .description(
          'How long an identical judgement is reused. Measured 2026-12-06: a yes/no repeats exactly, a score moves 0.11 between calls, so a repeat pays twice and can flip a decision. Zero disables it.',
        ),
    })
    .description('Short-lived judgement cache, keyed by tool, model and state hash.'),
});

const breakers = new Map();
const rounds = new Map();
const lastHash = new Map();

/**
 * Short-lived verdict cache.
 *
 * The provider is deterministic for a yes/no and moves about 0.11 on a score
 * (measured 2026-12-06), so judging the same state twice pays twice and can
 * flip a decision for no new information. The key carries the tool, the model
 * and the state hash; the audit log records a `cache` hit, never a silent one.
 */
const verdicts = new Map();
const VERDICT_CACHE_MAX = 400;

function cached(tool, model, hash, ttlMs) {
  const ttl = typeof ttlMs === 'number' ? ttlMs : 60_000;
  if (ttl <= 0) return undefined;
  const key = `${tool}\u0000${model}\u0000${hash}`;
  const hit = verdicts.get(key);
  if (hit === undefined) return undefined;
  if (Date.now() - hit.at >= ttl) {
    verdicts.delete(key);
    return undefined;
  }
  return hit;
}

function remember(tool, model, hash, answers, answeredAs, ttlMs) {
  const ttl = typeof ttlMs === 'number' ? ttlMs : 60_000;
  if (ttl <= 0 || answers === undefined || answers === null) return;
  verdicts.set(`${tool}\u0000${model}\u0000${hash}`, { at: Date.now(), answers, model: answeredAs });
  if (verdicts.size > VERDICT_CACHE_MAX) {
    const first = verdicts.keys().next().value;
    if (first !== undefined) verdicts.delete(first);
  }
}

/** Clear the verdict cache (tests only). */
export function resetJudgeCache() {
  verdicts.clear();
}

/**
 * Mount the three gates.
 *
 * @param {object} ctx - cordis context.
 * @param {object} applied - configuration resolved by the loader.
 */
export function apply(ctx, applied) {
  const fallback = plain(applied ?? {});
  const configOf = () => plain(liveConfig(ctx, NS, fallback));
  let toolsService;
  let syncTools = () => {};

  // One record per mount: proves which process loaded the gates and with which
  // flags, and is the only observable signal of a live patch reload.
  try {
    const config = configOf();
    makeRecorder(logDirOf(config), config.log?.enabled !== false)({
      kind: 'mount',
      version: VERSION,
      model: config.model,
      askBelow: config.askBelow,
      settingsService: typeof ctx.get === 'function' && ctx.get('settings') !== undefined,
      conclusion: config.conclusion?.enabled === true,
      bashRisk: config.bashRisk?.enabled === true,
      injection: config.injection?.enabled === true,
      conclusionInSubagents: config.conclusion?.runInSubagents !== false,
      bashRiskInSubagents: config.bashRisk?.runInSubagents !== false,
      injectionInSubagents: config.injection?.runInSubagents !== false,
      toolFit: config.toolFit?.enabled === true,
      toolFitInSubagents: config.toolFit?.runInSubagents !== false,
      free: config.free?.enabled === true,
      tools: config.tools?.enabled === true,
    });
  } catch {
    /* a diagnostic must never prevent the gates from mounting */
  }

  /** Audit recorder for a decision the caller owns, not a gate. */
  const recordDecision = (entry) => {
    const config = configOf();
    makeRecorder(logDirOf(config), config.log?.enabled !== false)(entry);
  };

  const judge = async (tool, state, questions, signal, overrides = {}) => {
    const config = configOf();
    const record = makeRecorder(logDirOf(config), config.log?.enabled !== false);
    const marker = config.privacy?.guard === false ? undefined : privateMarker(state, config.privacy?.markers ?? []);
    if (marker !== undefined) {
      record({ kind: 'call', tool, action: 'skip', reason: 'private-marker', marker });
      return { skipped: 'private', marker };
    }
    const breaker = breakers.get(tool) ?? { failures: 0, openUntil: 0 };
    if (Date.now() < breaker.openUntil) {
      record({ kind: 'call', tool, action: 'skip', reason: 'circuit-open' });
      return { skipped: 'circuit' };
    }
    // A section may name its own model; the gates never do, so they keep the
    // global one and the branch costs them nothing.
    const model = typeof overrides?.model === 'string' && overrides.model.length > 0 ? overrides.model : config.model;
    const hash = stateHash(state);
    const fresh = cached(tool, model, hash, config.cache?.ttlMs);
    if (fresh !== undefined) {
      record({ kind: 'call', tool, action: 'cache', model, stateHash: hash, chars: state.length });
      return { answers: fresh.answers, model: fresh.model };
    }
    const apiKey = await resolveKey(ctx, config.apiKeyEnv);
    if (apiKey === undefined) {
      record({ kind: 'call', tool, action: 'skip', reason: 'no-key' });
      return { skipped: 'no-key' };
    }
    const started = Date.now();
    try {
      const payload = await ask({
        provider: config.provider,
        baseURL: config.baseURL,
        jsonMode: config.jsonMode,
        apiKey,
        model,
        timeoutMs: config.timeoutMs,
        state,
        questions,
        signal,
      });
      breakers.set(tool, { failures: 0, openUntil: 0 });
      remember(tool, model, hash, payload.answers, payload.model ?? model, config.cache?.ttlMs);
      record({
        kind: 'call',
        tool,
        action: 'answered',
        model: payload.model ?? model,
        stateHash: hash,
        chars: state.length,
        ms: Date.now() - started,
        usage: payload.usage,
        answers: payload.answers,
      });
      return { answers: payload.answers, model: payload.model ?? model };
    } catch (error) {
      breaker.failures += 1;
      if (breaker.failures >= BREAKER_FAILURES) breaker.openUntil = Date.now() + BREAKER_PARK_MS;
      breakers.set(tool, breaker);
      record({
        kind: 'call',
        tool,
        action: 'error',
        reason: clip(String(error?.message ?? error), 200),
        stateHash: hash,
        ms: Date.now() - started,
      });
      return { failed: String(error?.message ?? error) };
    }
  };

  ctx.on('tools/pre-execute', async (exec, next) => {
    try {
      const config = configOf();
      const section = config.bashRisk;
      if (section?.enabled !== true) return await next();
      if (section.runInSubagents === false && isSubagent(exec.agent)) return await next();
      if (!bashRisk.toolNames.includes(exec.name)) return await next();
      const command = exec.arguments?.command;
      if (typeof command !== 'string' || !bashRisk.shouldInspect(command, section)) return await next();

      const state = bashRisk.buildState({
        command,
        cwd: cwdOf(exec.agent),
        request: requestContext({ events: eventsOf(exec.agent), command }),
      });
      const outcome = await judge('bashRisk', state, bashRisk.questions, exec.signal);
      if (outcome.answers === undefined) {
        if (config.failOpen === false) {
          return { kind: 'deny', reason: `Risk gate unavailable (${outcome.skipped ?? outcome.failed}); failOpen is off.` };
        }
        return await next();
      }

      const decision = bashRisk.decide(outcome.answers, section, config.askBelow, section.onLowConfidence);
      makeRecorder(logDirOf(config), config.log?.enabled !== false)({
        kind: 'decision',
        tool: 'bashRisk',
        action: decision.action,
        risk: decision.risk,
        scope: Number(decision.scope?.toFixed?.(3) ?? decision.scope),
        certainty: Number(decision.certainty?.toFixed?.(3) ?? decision.certainty),
        commandHash: stateHash(command),
        model: outcome.model,
      });

      if (decision.action === 'deny') return { kind: 'deny', reason: decision.reason };
      if (decision.action === 'ask') {
        return { kind: 'ask', reason: decision.reason, displayReason: { en: decision.reason, pt: decision.reason } };
      }
      return await next();
    } catch (error) {
      ctx.logger?.('systemone-tools')?.warn?.(`bash gate failed: ${error?.message ?? error}`);
      return await next();
    }
  });

  ctx.on('tools/post-execute', async (exec, result, next) => {
    try {
      const config = configOf();
      const section = config.injection;
      if (section?.enabled !== true) return await next();
      if (section.runInSubagents === false && isSubagent(exec.agent)) return await next();
      if (!section.tools.includes(exec.name)) return await next();
      if (result?.isError === true) return await next();

      const text = textOf(result.content);
      if (text.trim().length === 0) return await next();
      const candidates = injection.blocks(text, section);
      if (candidates.length === 0) return await next();

      const originals = text.split(/\n\s*\n/).map((part) => part.trim());
      const deadline = Date.now() + section.budgetMs;
      const verdicts = [];
      for (const candidate of candidates) {
        if (Date.now() > deadline) break;
        const state = `ORIGIN:\n${clip(sourceOf(exec.arguments), 300)}\nEXCERPT:\n${candidate.text}`;
        const outcome = await judge('injection', state, injection.questions, exec.signal);
        if (outcome.answers === undefined) continue;
        verdicts.push({ index: candidate.index, ...injection.decide(outcome.answers, section) });
      }

      const changed = verdicts.filter((verdict) => verdict.action !== 'keep');
      if (changed.length === 0) return await next();

      const { text: rewritten, removed, noted } = injection.rewrite(text, verdicts, originals);
      makeRecorder(logDirOf(config), config.log?.enabled !== false)({
        kind: 'decision',
        tool: 'injection',
        action: removed > 0 ? 'remove' : 'note',
        removed,
        noted,
        judged: verdicts.length,
        candidates: candidates.length,
      });
      return { kind: 'accept', content: [{ type: 'text', text: rewritten }] };
    } catch (error) {
      ctx.logger?.('systemone-tools')?.warn?.(`injection filter failed: ${error?.message ?? error}`);
      return await next();
    }
  });

  ctx.on('agent/turn-stopping', async (payload) => {
    try {
      const config = configOf();
      const section = config.conclusion;
      if (section?.enabled !== true) return;
      if (section.runInSubagents === false && isSubagent(payload?.agent)) return;
      const agent = payload?.agent;
      const turn = payload?.turn;
      if (agent === undefined || typeof agent.steer !== 'function') return;

      const key = `${agent.session?.id ?? 'session'}:${turn}`;
      const round = rounds.get(key) ?? 0;
      if (round >= section.maxRounds) return;

      const events = eventsOf(agent);
      if (planReviewDismissed({ events, turn })) return;
      const finalText = finalAssistantText(events, turn);
      const evidence = turnEvidence({
        events,
        turn,
        budget: section.stateChars,
        includeTools: section.includeTools,
        excludeTools: section.excludeTools,
      });
      const hadToolCalls = /^TOOL /m.test(evidence);
      if (!conclusion.shouldJudge({ hadToolCalls, finalText })) return;

      const hash = stateHash(evidence);
      if (lastHash.get(key) === hash) return;

      const outcome = await judge('conclusion', evidence, conclusion.questions, payload.signal);
      if (outcome.answers === undefined) {
        if (config.failOpen === false) {
          rounds.set(key, round + 1);
          agent.steer(corrective(`Conclusion checker unavailable (${outcome.skipped ?? outcome.failed}). Declare the evidence yourself or treat it as open.`));
        }
        return;
      }

      const decision = conclusion.decide(outcome.answers, section, config.askBelow);
      makeRecorder(logDirOf(config), config.log?.enabled !== false)({
        kind: 'decision',
        tool: 'conclusion',
        action: decision.action,
        unsupported: Number(decision.unsupported?.toFixed?.(3) ?? decision.unsupported),
        certainty: Number(decision.certainty?.toFixed?.(3) ?? decision.certainty),
        stateHash: hash,
        turn,
        model: outcome.model,
      });

      if (decision.action !== 'steer') return;
      lastHash.set(key, hash);
      rounds.set(key, round + 1);
      prune();
      agent.steer(corrective(decision.reason));
    } catch (error) {
      ctx.logger?.('systemone-tools')?.warn?.(`conclusion gate failed: ${error?.message ?? error}`);
    }
  });

  ctx.on('agent/pre-step', async (payload, next) => {
    const decision = await next();
    try {
      if (decision?.kind === 'reject' || payload?.signal?.aborted) return decision;
      const config = configOf();
      const section = config.toolFit;
      if (section?.enabled !== true) return decision;
      if (section.runInSubagents === false && isSubagent(payload?.agent)) return decision;
      const request = humanRequestOf(payload?.messages);
      if (request.length === 0 || typeof toolsService?.getAll !== 'function') return decision;

      const tools = toolsService.getAll(payload.agent);
      if (!Array.isArray(tools) || tools.length === 0) return decision;
      const outcome = await toolFit.scoreTools({
        tools,
        request,
        config: section,
        judge,
        signal: payload.signal,
        judgeTool: 'toolFit',
      });
      if (outcome.ok !== true) return decision;
      if (outcome.offered === 0) return decision;

      const record = makeRecorder(logDirOf(config), config.log?.enabled !== false);
      if (outcome.selected.length === 0) {
        record({
          kind: 'decision',
          tool: 'toolFit',
          action: 'none',
          offered: outcome.offered,
          evaluated: outcome.evaluated,
          threshold: section.fitAbove ?? 0.65,
          ...(outcome.model === undefined ? {} : { model: outcome.model }),
        });
        return decision;
      }

      record({
        kind: 'decision',
        tool: 'toolFit',
        action: 'suggest',
        selected: outcome.selected.map((entry) => entry.name),
        offered: outcome.offered,
        evaluated: outcome.evaluated,
        threshold: section.fitAbove ?? 0.65,
        ...(outcome.model === undefined ? {} : { model: outcome.model }),
      });
      return { ...decision, messages: [...decision.messages, toolFitNotice(outcome.selected)] };
    } catch (error) {
      ctx.logger?.('systemone-tools')?.warn?.(`tool fit gate failed: ${error?.message ?? error}`);
      return decision;
    }
  });

  ctx.on('loader/volatile-update', () => {
    resetLiveConfig();
    try {
      syncTools();
    } catch (error) {
      ctx.logger?.('systemone-tools')?.warn?.(`tool registration sync failed: ${error?.message ?? error}`);
    }
  });

  // The form needs the model list the configured provider serves, and the
  // browser cannot hold the key. One read-only route, mounted through
  // `ctx.inject` for the same reason the tools are: a required `inject` would
  // leave the whole entry pending in the headless profile, where no web server
  // exists and the gates still have work to do.
  try {
    if (typeof ctx.inject === 'function') {
      ctx.inject(['webServer'], (scope) => {
        const mount = () => {
          const handler = createRouteHandler({
            configOf,
            apiKey: () => resolveKey(ctx, configOf().apiKeyEnv),
            version: VERSION,
          });
          return scope.webServer.register({ kind: 'prefix', path: PREFIX, handler });
        };
        try {
          // `effect` hands the disposer to the fiber, so a reload removes the
          // old route before the new one claims the prefix. Without it a
          // remount hits the duplicate-route guard and keeps serving the
          // previous generation: measured on 2026-12-07, the mount said 1.3.3
          // while the route still answered from 1.3.2.
          if (typeof scope.effect === 'function') scope.effect(mount, 'systemone-tools: models route');
          else mount();
        } catch (error) {
          ctx.logger?.('systemone-tools')?.warn?.(`model route failed: ${error?.message ?? error}`);
        }
      });
    }
  } catch (error) {
    ctx.logger?.('systemone-tools')?.warn?.(`model route failed: ${error?.message ?? error}`);
  }

  // The tools are optional to this plugin. `inject` keeps the gates mounted even
  // when the tool registry is absent or arrives later, which is why this is a
  // child scope instead of `export const inject = ['tools']`: a hard dependency
  // there would leave the whole entry pending until the registry showed up.
  const listTools = (agent) => {
    try {
      return toolsService?.getAll?.(agent) ?? [];
    } catch {
      return [];
    }
  };
  const mountTools = (toolsCtx) => {
    toolsService = toolsCtx.tools;
    const handle = registerTools(toolsCtx, {
      configOf,
      judge,
      record: recordDecision,
      listTools,
    });
    syncTools = handle.sync;
    syncTools();
    return handle.dispose;
  };
  try {
    if (typeof ctx.inject === 'function') ctx.inject(['tools'], mountTools);
    else if (ctx.tools !== undefined) mountTools(ctx);
  } catch (error) {
    ctx.logger?.('systemone-tools')?.warn?.(`tool registration failed: ${error?.message ?? error}`);
  }
}

/** DSH notices that reuse `source.kind: "user"` but were not typed by a human. */
const SYNTHETIC_USER_NOTICES = [
  /^Continue task tree .+ from its saved progress\./,
  /^User removed task tree .+ from this session\./,
  /^Reference attachments for the goal objective\.$/,
];

/** User-authored text from the claimed messages, ignoring plugin notices. */
function humanRequestOf(messages) {
  if (!Array.isArray(messages)) return '';
  const parts = [];
  for (const message of messages) {
    if (message?.role !== 'user' || message?.source?.kind !== 'user') continue;
    const content = message.content;
    const text =
      typeof content === 'string'
        ? content.trim()
        : Array.isArray(content)
          ? content
              .filter((block) => block?.type === 'text' && typeof block.text === 'string')
              .map((block) => block.text)
              .join('\n')
              .trim()
          : '';
    if (text.length === 0 || SYNTHETIC_USER_NOTICES.some((pattern) => pattern.test(text))) continue;
    parts.push(text);
  }
  return parts.join('\n');
}

/** Advisory notice appended to the step that carries a human request. */
function toolFitNotice(selected) {
  const list = selected.map((entry) => `${entry.name} (${pct(entry.probability)})`).join(', ');
  const text = `[systemone tool fit] Tools available in this context that fit the user request: ${list}. Prefer calling them directly when they fit; this recommendation is advisory.`;
  return {
    id: crypto.randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: {
      kind: 'systemone-tool-fit',
      form: 'notice',
      summary: `tool fit suggested ${selected.map((entry) => entry.name).join(', ')}`.slice(0, 120),
    },
  };
}

/** A corrective user message the loop will consume at its next step. */
function corrective(text) {
  return {
    id: crypto.randomUUID(),
    role: 'user',
    content: [{ type: 'text', text: `[conclusion checker] ${text}` }],
    source: {
      kind: 'systemone-conclusion',
      form: 'notice',
      summary: 'the conclusion checker asked for evidence before closing the turn',
    },
  };
}

/** @param {object} ctx @param {string} envName */
async function resolveKey(ctx, envName) {
  try {
    const credentials = ctx.get?.('credentials');
    const resolved = await credentials?.resolve?.(envName);
    if (typeof resolved?.value === 'string' && resolved.value.length > 0) return resolved.value;
  } catch {
    /* fall through to the environment */
  }
  const fromEnv = process.env[envName];
  return typeof fromEnv === 'string' && fromEnv.length > 0 ? fromEnv : undefined;
}

/** Where the audit log goes when the configuration leaves the directory empty. */
function logDirOf(config) {
  const configured = config.log?.dir;
  return typeof configured === 'string' && configured.length > 0
    ? configured
    : path.join(os.tmpdir(), 'systemone-logs');
}

/** Session events, bounded to the recent tail. */
function eventsOf(agent) {
  try {
    const all = agent?.session?.snapshotEvents?.(0) ?? [];
    return Array.isArray(all) ? all.slice(-400) : [];
  } catch {
    return [];
  }
}

/** The last assistant text of one turn, raw. */
function finalAssistantText(events, turn) {
  let text = '';
  for (const event of events) {
    const data = event?.data ?? {};
    if (event?.type !== 'assistant/message') continue;
    const eventTurn = data.turn ?? event.turn;
    if (eventTurn !== undefined && eventTurn !== turn) continue;
    const value = textOf(data.message?.content);
    if (value.trim().length > 0) text = value;
  }
  return text;
}

function cwdOf(agent) {
  try {
    return agent?.options?.cwd ?? agent?.session?.header?.cwd ?? process.cwd();
  } catch {
    return process.cwd();
  }
}

/**
 * Whether an agent drives a subagent session.
 *
 * DSH marks a subagent session in its durable header with `origin: "subagent"`
 * and a delegation depth of at least one. The runtime option is a fallback for
 * a test double or a partially restored session. A missing agent is never
 * treated as a subagent, so an unidentifiable call keeps its gate.
 *
 * @param {object|undefined} agent
 * @returns {boolean}
 */
function isSubagent(agent) {
  try {
    const header = agent?.session?.header;
    if (header?.origin === 'subagent') return true;
    if (Number(header?.delegationDepth) > 0) return true;
    return Number(agent?.options?.subagentDepth) > 0;
  } catch {
    return false;
  }
}

function sourceOf(args) {
  if (args === null || typeof args !== 'object') return '(unknown)';
  const url = args.url ?? args.href ?? args.command;
  return typeof url === 'string' ? url : JSON.stringify(args).slice(0, 200);
}

/** Keep the per-turn maps small. */
function prune() {
  for (const map of [rounds, lastHash]) {
    if (map.size <= 200) continue;
    const first = map.keys().next().value;
    if (first !== undefined) map.delete(first);
  }
}
