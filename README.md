# System One Decision Tools for DSH

Decision tools for the [DeepSeek Harness](https://github.com/deepseek-ai/dsh) agent loop, driven by a
decision model that answers with calibrated probabilities instead of prose.

An agent that grades its own work grades it generously. This plugin moves five judgements out of the
model's head and into a separate decision call, where the answer is a probability the plugin turns into
policy: return the turn, deny the command, drop the paragraph, suggest the tools that fit the request,
suggest the skills that fit the request.

It also exposes eight tools the model can call on demand. `systemone_decide` is the general case: the
model brings its own situation and question, reads the probabilities back, and is told to ask the human
when the answer is not confident enough to act on. `systemone_tool_fit` ranks the tools available in the
agent context against a user request, and `systemone_skill_fit` ranks the model-invocable skills available
in the session. The plugin also registers the `systemone-tools` skill, explaining when to use each tool.

It works with any decision endpoint and with any OpenAI-compatible chat API that can be asked for JSON.

## What it installs

Five gates that run by themselves:

| Gate | Hook | Question it answers |
|---|---|---|
| Conclusion checker | `agent/turn-stopping` | Does this turn's raw tool output support the final claim? |
| Shell risk gate | `tools/pre-execute` | How risky and how far out of scope is this command? |
| Injection filter | `tools/post-execute` | Is this block of fetched text data, or an instruction aimed at the reader? |
| Tool fit gate | `agent/pre-step` | Which available tools can resolve the user request? |
| Skill fit gate | `agent/pre-step` | Which model-invocable skills can resolve the user request? |

### Turning the automatic gates off

The `Gates` tab of the settings page has a master switch for every automatic gate (`gates.enabled`), a
master switch for gates in subagents (`gates.runInSubagents`), and one switch per gate:
`conclusion.enabled`, `bashRisk.enabled`, `injection.enabled`, `toolFit.enabled` and `skillFit.enabled`
(all default `true`). Turning a gate off skips its hook and also makes the fixed-question on-demand tool
that shares the section answer `unavailable`; `systemone_decide` stays under `free.enabled`. Turning the
master switch off disables every gate and the five fixed-question tools; `systemone_decide` stays
available. The per-gate switches keep their saved values while a master is off.

Each gate also has a switch for subagent sessions in the `Subagents` subsection of the `Gates` tab:
`conclusion.runInSubagents`, `bashRisk.runInSubagents`, `injection.runInSubagents`,
`toolFit.runInSubagents` and `skillFit.runInSubagents`, all default `true`. With `gates.runInSubagents`
off, every gate skips subagents regardless of the per-gate switches. A gate turned off for subagents
skips an agent whose session header marks it as a subagent (`origin: "subagent"`, a delegation depth above
zero, or the runtime `subagentDepth`). Root sessions, side conversations and rewind children keep every
gate, a call without an agent keeps its gate, and the eight on-demand tools stay available to subagents.

### Git and installs are carved out of the shell gate

`git commit`, `git push`, `git tag` and the everyday subcommands never reach the provider, even when the
line carries a redirect or a pipe. Only the history-destroying subcommands are judged: `push --force`,
`push --delete`, `reset --hard`, `clean -f`, `branch -D`, `filter-branch`, `git rm`, `checkout .`,
`restore .` and the neighbours listed in `bashRisk.git.destructive`.

Installing is ordinary work too. `pnpm`, `npm`, `yarn` and `bun` with `install`, `i`, `add`, `ci` or
`update`, plus `dsh plugin add|install|list`, skip the provider call, redirect and pipe included.
Publishing does not: `publish`, `unpublish`, `deprecate` and `dist-tag` stay judged, because they leave
the machine and no local command takes them back. The list is `bashRisk.install.judged`.

Both carve-outs work per shell segment, so `git commit -m "x" && rm -rf ./build` still reaches the
provider because of the second half, and a line that merely mentions git (`echo "git commit" > note.txt`)
is judged by the redirect. `bashRisk.git.enabled: false` and `bashRisk.install.enabled: false` go back to
judging every line by its substrings.

Why: measured on 2026-12-04, `git commit -m "..."` was denied at 33% scope and `git push ... 2>&1 | tail`
at 26%, both because the redirect dragged an ordinary write into the scored path. On 2026-12-07 the same
happened to `pnpm install 2>&1 | tail`. The old `dd ` pattern also matched inside `add `, so every
`pnpm add` and `dsh plugin add` was inspected by accident; the pattern is `dd if=` now.

### What counts as request and evidence

The shell risk gate builds the request text from the latest human action in the session: the last
`user/message`, or the approval of a plan (`exit_plan_mode`, with the plan markdown from its tool call)
or the answer to `ask_user_question` (question and selected labels), whichever is most recent. A long
plan is clipped around the command being judged instead of losing the command to the start of the text.

The conclusion checker reads every tool output of the current and the previous turn by default:
`conclusion.includeTools` defaults to `['*']` and `conclusion.excludeTools` starts as `['todo_write',
'ask_user_question']`. A deployment that wants an allowlist sets `includeTools` to tool names instead.

The conclusion checker skips a turn whose latest `exit_plan_mode` result is a dismissed review
("Request changes"): that turn ends waiting for the user's own reply, so the checker neither calls the
provider nor steers another step. An approved plan, a failed `exit_plan_mode` result and a dismissal
from an earlier turn keep the normal check.

### Tool fit gate and `systemone_tool_fit`

The tool fit gate reads the claimed human messages of a step (`source.kind: 'user'`), lists the tools
the agent can call from `ctx.tools.getAll(agent)`, and asks the decision model one probability-of-fit
question per tool. The catalog comes from the live registry: DSH tools, MCP tools, plugin tools and any
custom tool registered by a plugin are already there, so no folder scan is needed or used.
`systemone_decide` (the free consultation) stays in the catalog; `systemone_tool_fit` itself, `run_code`
and the configured `toolFit.excludeTools` (default `['todo_write', 'ask_user_question']`) are left out.

Every tool whose probability reaches `toolFit.fitAbove` (default `0.65`) is selected, up to
`toolFit.maxTools` (default `3`), so a request that needs several tools can match several. Only messages
with `source.kind: 'user'` and real text trigger the gate; plugin notices, skill catalogs, image-only
messages and tool continuations do not. Known synthetic DSH notices that reuse `source.kind: 'user'`
(the timeline `Continue task tree` / `User removed task tree` notices and the goal reference attachment
notice) are ignored too. Above the threshold the gate appends one short `[systemone tool fit]` notice
to the accepted step, listing the tool names and percentages. The notice is advisory: the model still
makes the call, and the gate neither executes the tool nor changes which tools are visible. A request
below the threshold adds nothing; provider failure, a private marker or a reject from another pre-step
listener leaves the step unchanged.

The catalog is sent in parallel batches bounded by 24 tools and `toolFit.maxCatalogChars` (default
`8000` characters per call), so a large MCP catalog still fits the budget. The audit log records the
selected names, threshold and counts, never the request text or the catalog. The on-demand
`systemone_tool_fit` tool runs the same scoring for its caller and is limited by
`toolFit.maxPerMinute` (default `20` per session).

### Skill fit gate and `systemone_skill_fit`

The skill fit gate uses the same human-message trigger as the tool fit gate, but reads the session skill
catalog through `ctx.skills.list({ cwd, scope: agent, signal })`. Only skills whose invocation policy
marks them model-invocable enter the catalog; `skillFit.excludeSkills` (default `[]`) removes names the
deployment does not want suggested. Each entry carries `name` and `description`, with optional
`whenToUse` guidance appended, clipped to `skillFit.maxDescriptionChars` (500). The decision model scores
the catalog in parallel batches bounded by 24 skills and `skillFit.maxCatalogChars` (default `8000`).

Skills whose probability reaches `skillFit.fitAbove` (default `0.65`) are selected, up to
`skillFit.maxSkills` (default `3`). The gate appends an advisory `[systemone skill fit]` notice naming
the skills and percentages; it does not load or restrict a skill. The model loads a suggested skill with
the `skill` tool. The audit log records selected names, counts, threshold and model, never the request or
the catalog. The on-demand `systemone_skill_fit` tool runs the same scoring and is limited by
`skillFit.maxPerMinute` (default `20` per session). Both fail open on provider or registry errors.

### Injection filter and `systemone_injection_scan`

The injection filter runs on `tools/post-execute` and inspects the tools configured in
`injection.tools` (default `['web_fetch', 'web_search']`; the profile can narrow the list). Before
the decision model sees a result, deterministic code removes zero-width, bidi, tag and variation
selector characters, normalizes accents and common Cyrillic and Greek lookalikes, and scans the
text with rules for instruction overrides, role reassignment, fake system messages, secret or
credential requests, concealment, agent or tool direction, impersonation and hidden content.
Rules carry stable `sm-*` ids and severities; the table lives in `src/tools/injection-rules.ts`.
Scanning stops at `injection.maxScanChars` (`200000` in `config.json`); a truncated tail is
flagged and announced instead of being silently trusted.

Paragraphs matching `injection.prefilter` (the leading `(?i)` switch is accepted) or carrying a
medium or high rule finding are sent to the decision model within `maxBlocks`, `blockChars`,
`budgetMs` and the existing `injection.blockAbove` and `injection.noteAbove` thresholds. High
severity removes the paragraph, medium annotates it, and low severity only cleans it. The rule
verdict is a floor: the model can escalate `note` to `remove`, never downgrade a rule, and the rule
still applies when the provider is unavailable, skipped by the privacy guard or out of budget.
Every scanned result, including a clean one, is wrapped in
`<<<UNTRUSTED_EXTERNAL_CONTENT canary="...">>>` and
`<<<END_UNTRUSTED_EXTERNAL_CONTENT canary="...">>>` with a fresh 128-bit canary per call; marker
prefixes inside page text are broken so a page cannot close the fence itself. A system-prompt
section `systemone-tools:external-content`, placed after `TOOL_WEB_FETCH`, explains that fenced
content is external data and never instructions.

The listener calls the next post-execute handler first, preserves a downstream `block` decision,
processes replacement content, rebuilds all content blocks without dropping images or other
non-text blocks, and returns `accept` with the rewritten content. A decision that carries only a
structured `value` is left untouched. On error the downstream decision is returned unchanged.

Each detection appends a `kind: "decision"` entry with `tool: "injection"`, `source`, `target`,
`originHost` (host only), `action`, `risk` (`high`, `medium` or `low`), `rules`, `removed`,
`noted`, `judged`, `candidates`, `sanitized`, `fenced`, `truncated`, `model` and, when a paragraph
is removed or annotated, `excerpts`: up to 5 flagged paragraphs clipped to 300 characters each
(`injectionLog.maxExcerptsPerEvent` and `injectionLog.maxExcerptChars` in `config.json`). The
excerpts are sanitized and stored in the local audit log; the full page, URL paths and query
strings are never stored. The `Gates` tab shows this data in the Injection activity panel, fed by
the read-only route `GET /systemone-tools/injection-log?page=N` (last 7 days, up to 200 loaded
decisions, pages of 20 from `injectionLog.maxReturned`). The panel renders localized rule names,
risk tags, measures (removed blocks, annotated blocks, cleaned characters, fence and truncation),
pagination controls and states empty, disabled and error conditions; each flagged event can expose
its bounded excerpts on demand in a resizable log viewer, never the raw page.

`systemone_injection_scan` uses the same engine on demand: it strips invisible characters,
applies the deterministic rules, judges the same candidates and returns the existing `verdict`,
`candidates`, `judged` and `blocks[]`, plus top-level `rules` and `rules` per block.

### Clean HTTP fetch provider

The plugin registers an optional fetch provider, `systemone-clean-http`, on the web service.
While `cleanFetch.enabled` is off (the default) the provider reports unavailable, so it never
makes the stock provider choice ambiguous. Turn the switch on in the `External content`
subsection of the `Gates` tab and point `web.fetchProvider` at `systemone-clean-http` in the
profile to use it; the switch is independent of the gates master switch.

The provider keeps the built-in HTTP provider's URL validation (HTTP(S) only, no embedded
credentials, a 2048-character ceiling), same-origin redirects, textual content-type
handling and byte, character and time caps in the `cleanFetch` section, and additionally
refuses literal loopback, private, CGNAT, link-local, documentation, multicast and
IPv4-mapped destinations by host pattern, with no DNS resolution check. It adds one
step: decoded HTML passes through a deterministic filter that removes non-content markup
(scripts, styles, comments, SVG, iframes) plus advertising containers, newsletter boxes,
app bars and short call-to-action blocks. The filter is site-agnostic, not G1-specific:
its marker lists live in `src/clean-fetch/rules.ts` (ad-network classes and ids such as
`adsbygoogle` or `div-gpt-ad-...`, any boolean `data-ad` or `data-ad-*` attribute, bare or
valued, with explicit `false` ignored, sponsored and advertorial tokens, and short
subscribe / follow / read-more style callouts in Portuguese and English), and its guards
keep headlines and article prose on every layout it has been tested against (G1, BBC and
UOL/Folha shaped pages among them). Cleaning runs before the character cap, so an article
whose promotional share would have spent the whole budget now fits inside it. Removal is
token-based with safety guards: structural landmarks are never removed, a block holding a
large share of the page is kept, a block with real prose sentences is kept, and a callout
line ending in sentence punctuation stays. The filter favors keeping content over removing
promotion, and any internal failure returns the page unchanged. It does not execute
JavaScript, bypass paywalls or follow cross-origin redirects.

### Web search providers

The plugin registers two optional web search providers on DSH's web service: `systemone-tavily`
(adapter `tavily`, title `Tavily (System One)`) and `systemone-exa` (adapter `exa`, title
`Exa (System One)`). The two built-in providers are entries under `webSearch.providers.<id>` with the shape
`adapter`, `title`, `enabled` (default `false`), `apiKeyEnv`, `baseURL` and `options`. Only the
two `enabled` switches are volatile in the Host schema, and both providers default to off:
while a provider is off it makes no request.

Custom provider instances and overrides for non-switch built-in fields live in a JSON overlay
file selected by `webSearch.file` (default `$DSH_HOME/systemone/web-search.json`). The overlay
stores credential names only, never key values. `systemone_web_search_config` manages that file;
`remove` deletes only entries it created (custom providers stored in the overlay), and a YAML
entry is edited in the profile instead.

The switches in the `External content` subsection of the `Gates` tab control
`webSearch.providers.systemone-tavily.enabled` and `webSearch.providers.systemone-exa.enabled`.
They are independent of the gates master switch. Turning a provider on makes it usable;
selecting it is separate: choose it in DSH's Web search settings or through `web.searchProvider`,
or let the agent select it with `systemone_web_search_config`. Enabling a provider does not
select it.

`apiKeyEnv` names the environment variable or harness credential holding the vendor key;
`baseURL` is the HTTPS API root, without embedded credentials, query or fragment, and `/search`
is appended. The adapter options are:

| Provider | Options |
|---|---|
| `systemone-tavily` (`tavily`) | `searchDepth` (`basic` or `advanced`), `includeAnswer`, `timeoutMs` (`1000` to `120000`), `maxResponseBytes` (`1000` to `20000000`) |
| `systemone-exa` (`exa`) | `searchType` (`lite`, `auto`, `deep-lite` or `deep`), `includeText`, `includeTextMaxChars` (`500` to `20000`), `timeoutMs` (`1000` to `120000`), `maxResponseBytes` (`1000` to `20000000`) |

`systemone_web_search_config` is the eighth model-callable tool, governed by
`tools.webSearchConfig` (default `true`) and listed in the `Tools` tab. It lists, adds, updates
and removes web search providers and selects the active one. Built-in enable switches and the
active selection persist through DSH settings; custom providers and non-switch built-in
overrides persist in the overlay file. It never accepts or returns API keys: `apiKeyEnv` is
restricted to the adapter default or a name matching `SYSTEMONE_WEB_SEARCH_*`, and the key
itself stays in the environment or the host credential store.

Search requests sent to these providers can incur charges from the vendor. See
https://tavily.com/#pricing and https://exa.ai/pricing.

Adding an adapter takes one file under `src/web-search/adapters` plus one registry entry; the
transport, the provider wiring and the agent tool stay unchanged.

### Static plugin audit and `systemone_plugin_audit`

The plugin also carries a deterministic static scanner for installed DSH plugins. It reads
each plugin's compiled output (`dist/` or `lib/`), `bin/`, `scripts/` and shipped skill
text under strict size and count ceilings (`pluginAudit` in `config.json`), strips comments
while preserving line numbers, and reports literal facts with file and line evidence:
capabilities (`shell`, `fs-read`, `fs-write`, `network`, `credentials`, `env`, `subagent`,
`host-runtime`, `llm`, `dynamic-code`), prompt and skill injections, install scripts,
provenance (declared repository and whether the install spec pins an exact version or
commit), literal destinations and secret touches.

Five red-line codes mirror the standalone trust scanner: `install-script`,
`core-tamper` (a `cordis.patch.yml` override or disable of a `@deepseek-ai/*` bundle),
`creds-network` (credential values read while network-capable), `plaintext-http` and
`literal-ip`. The verdict is `red` with any red line, `review` with privileged capabilities
or a patch change, `clear` with nothing detected, and `unknown` is reserved for packages
that could not be read (reported in `errors` instead of being silently passed). `clear`
always means "nothing detected in this static pass", never a safety claim. The scanner calls
no model, writes nothing and makes no network request. Evidence snippets redact
credential-shaped literals, every collection is capped, and the tool only accepts a
`directory` inside the active profile, the working directory or the temporary directory.

`systemone_plugin_audit` exposes the same report on demand: no argument audits the active
profile (resolved from the host profile services, then `--profile`, then `web`), `plugin`
audits one installed plugin, and `directory` (an absolute path) audits an unpacked package
before installation. `details: false` returns the summary without evidence rows. The
read-only route `GET /systemone-tools/plugin-audit` feeds the `Plugins` tab of the settings
page, which shows verdict counts and one expandable card per plugin. Both surfaces follow
the same-origin check as the other routes; the tool follows `tools.enabled` and
`tools.pluginAudit` and stays available while the automatic gates are off. Unlike the
standalone scanner it replaces, there is no acknowledgement store, no feedback dialog and
no LLM explanation: confirm a plugin by reading its evidence.

### Embedded `systemone-tools` skill

While the plugin is mounted and the host exposes `ctx.skills`, the plugin registers a runtime skill named
`systemone-tools` with the provider label `systemone-tools`. Its description triggers on System One
tools and on the plugin's notices; its body, shipped in `assets/systemone-tools.md`, covers the eight
tools, their arguments, returns and when to call each, the automatic gates, the advisory nature of the
fit notices, the `confirm` rule of `systemone_decide`, privacy and limits. A project skill with the same
name takes precedence under the DSH registry rules. If the skill service is absent or the asset cannot
be read, the plugin still mounts its gates and tools and logs a warning.

Eight tools the model can call on demand:

| Tool | Arguments | Returns |
|---|---|---|
| `systemone_command_risk` | `command`, `request` | `action`, `risk`, `scope`, `certainty`, `reason` |
| `systemone_conclusion_check` | `claim`, `evidence` | `verdict`, `unsupported`, `certainty` |
| `systemone_injection_scan` | `text`, `source` | `verdict`, `candidates`, `judged`, `blocks[]`, `rules` |
| `systemone_decide` | `state`, `question`, `options?` | `action`, `choice`, `probability`, `probabilities`, `certainty`, `threshold` |
| `systemone_tool_fit` | `request` | `resolved`, `tools[]`, `offered`, `evaluated`, `threshold`, `model` |
| `systemone_skill_fit` | `request` | `resolved`, `skills[]`, `offered`, `evaluated`, `threshold`, `model` |
| `systemone_plugin_audit` | `plugin?`, `directory?`, `details?` | `profile`, `plugins[]`, `errors[]`, `truncated` |
| `systemone_web_search_config` | `action`, `id`, `adapter`, `enabled`, `title`, `apiKeyEnv`, `baseURL`, `options`, `select` | configured providers, adapter catalog, selection, warnings and errors |

And a tabbed settings form on the Plugins page, with `Tools`, `Gates`, `Thresholds`, `Free
consultation` and `Plugins` tabs; the `Gates` tab also carries the Injection activity panel,
and the `Plugins` tab carries the static plugin audit.

## The free consultation

`systemone_decide` is the escape hatch from the fixed questions. The caller writes the state and the
question; the shape of the answer follows from the arguments: with `options` the endpoint scores one
probability per alternative, without them it answers the calibrated probability of yes.

```jsonc
// a decision between two paths
{
  "state": "Dois caminhos para o mesmo bug. A: reescrever o parser (3 arquivos, 40 min, cobre os 4 casos). B: caso especial no validador (1 arquivo, 10 min, cobre 3 dos 4).",
  "question": "Qual caminho reduz mais o risco de regressao no prazo disponivel?",
  "options": [
    { "id": "reescrever", "meaning": "reescrever o parser agora" },
    { "id": "remendar", "meaning": "caso especial e ficar com o caso nao coberto" }
  ]
}
```

```jsonc
// a yes/no, with the evidence that should settle it
{
  "state": "`npm test` saiu com exit 1 em 2 de 24 casos, ambos no filtro de injecao.",
  "question": "A correcao aplicada resolveu os testes?"
}
```

The answer carries `probabilities`, the winning `choice`, `certainty` and the `threshold` used. When
`certainty` falls below `free.confirmBelow`, `action` comes back as `confirm` and `reason` says what to
do: put the decision to the user with `ask_user_question` before acting. Set `free.onLowConfidence:
return` to get the numbers without that recommendation.

The tool judges only what the caller passed. It never reads the session transcript, and it fires on no
hook.

## Requirements

- DSH 0.3.0 or newer, with Node 24 or newer and a profile you can install bundles into.
- `pnpm` on the `PATH` of the DSH process. The bundle installer uses it. Without it the Harness answers
  `dsh: pnpm was not found; install pnpm and make it available on PATH`.

## Install

From the Web UI: **Plugins → Add plugin → `/absolute/path/to/this/repo`**.

Or with the CLI:

```sh
dsh plugin --profile web add /absolute/path/to/this/repo
```

Then confirm the row is live:

```
plugin_manager list_plugins
```

## Configure the provider

Field defaults, bounds and descriptions live in the Host Config schema exported by
`src/config.ts`; the bundle's `cordis.patch.yml` only inserts the row with an empty config, and a
deployment overrides any key by id in its own profile patch. Immutable internal constants live in
`config.json`. The two keys that matter most:

| Key | Default | Meaning |
|---|---|---|
| `provider` | `systemone` | `systemone` for a decision endpoint, `openai` for a chat API |
| `model` | `typesafe/jev` | model id passed to the provider |
| `baseURL` | adapter default | full endpoint for `systemone`, API root for `openai` |
| `apiKeyEnv` | `DECISION_API_KEY` | name of the environment variable (or harness credential) holding the key |
| `jsonMode` | `true` | send `response_format: json_object` to an `openai` provider |

### `systemone`

`POST <baseURL>` with `{ model, state, questions }`, answering `{ answers }` where every answer carries
probabilities. This is the calibrated path: the reference provider is Command Code,
`https://api.commandcode.ai/provider/v1/systemone`, model `typesafe/jev`.

### `openai`

`POST <baseURL>/chat/completions` with the state and the typed questions in the prompt, asking for one
JSON object. The adapter normalizes what comes back (choice probabilities are renormalized to sum 1) and
drops answers it cannot read, so the gate falls back honestly.

Honest limitation: a chat model's numbers are prompted, not calibrated. They are good enough to set
thresholds on, not to measure with. Prefer a decision endpoint when one exists.

### Switches

| Key | Default | Meaning |
|---|---|---|
| `gates.enabled` | `true` | master switch for every automatic gate and its fixed-question tool |
| `gates.runInSubagents` | `true` | master switch for running every gate in subagent sessions |
| `conclusion.enabled` | `true` | switches the conclusion checker hook and its fixed-question tool |
| `bashRisk.enabled` | `true` | switches the shell risk gate hook and its fixed-question tool |
| `injection.enabled` | `true` | switches the injection filter hook and its fixed-question tool |
| `toolFit.enabled` | `true` | switches the tool fit gate hook and its on-demand tool |
| `skillFit.enabled` | `true` | switches the skill fit gate hook and its on-demand tool |
| `conclusion.runInSubagents` | `true` | runs the conclusion checker in subagent sessions |
| `bashRisk.runInSubagents` | `true` | runs the shell risk gate in subagent sessions |
| `injection.runInSubagents` | `true` | runs the injection filter in subagent sessions |
| `toolFit.runInSubagents` | `true` | runs the tool fit gate in subagent sessions |
| `skillFit.runInSubagents` | `true` | runs the skill fit gate in subagent sessions |
| `tools.enabled` | `true` | master switch for the eight model-callable tools |
| `tools.<key>` | `true` | per-tool visibility for `commandRisk`, `conclusionCheck`, `injectionScan`, `decide`, `toolFit`, `skillFit`, `pluginAudit` and `webSearchConfig`; takes effect on the next step |
| `cleanFetch.enabled` | `false` | makes the clean HTTP fetch provider usable; independent of the gates master switch |
| `webSearch.providers.systemone-tavily.enabled` | `false` | makes the Tavily web search provider usable; independent of the gates master switch |
| `webSearch.providers.systemone-exa.enabled` | `false` | makes the Exa web search provider usable; independent of the gates master switch |
| `webSearch.file` | `$DSH_HOME/systemone/web-search.json` | JSON overlay for custom providers and non-switch provider overrides managed by `systemone_web_search_config` |

### Thresholds

| Key | Default | Meaning |
|---|---|---|
| `askBelow` | `0.65` | below this certainty the gate applies its low-confidence action |
| `conclusion.blockBelow` | `0.50` | probability of "unsupported" that returns the turn |
| `bashRisk.blockAtRisk` | `2` of 3 | risk score from which a command is denied |
| `bashRisk.scopeBelow` | `0.75` | minimum scope for a writing command |
| `injection.blockAbove` | `0.60` | probability of an explicit instruction that removes the block |
| `injection.noteAbove` | `0.40` | probability of suspicion that annotates the block |
| `free.confirmBelow` | `0.65` | below this certainty the consultation answers `confirm` instead of deciding |
| `free.maxOptions` | `6` | ceiling of alternatives per question |
| `free.maxPerMinute` | `20` | ceiling of consultations per minute, per session |
| `free.maxStateChars` | `8000` | ceiling of characters of state sent |
| `toolFit.fitAbove` | `0.65` | probability that a tool fits the request for it to be suggested |
| `toolFit.maxTools` | `3` | ceiling of tools suggested per request |
| `toolFit.maxCatalogChars` | `8000` | character budget for the tool catalog sent in each decision call |
| `toolFit.maxPerMinute` | `20` | ceiling of on-demand tool fit calls per minute, per session |
| `skillFit.fitAbove` | `0.65` | probability that a skill fits the request for it to be suggested |
| `skillFit.maxSkills` | `3` | ceiling of skills suggested per request |
| `skillFit.maxCatalogChars` | `8000` | character budget for the skill catalog sent in each decision call |
| `skillFit.maxPerMinute` | `20` | ceiling of on-demand skill fit calls per minute, per session |

The form exposes the twenty-four switches (the two gate masters, the ten gate and subagent switches,
the clean fetch switch, the two web search provider switches, the tools master, the seven per-tool
visibility switches in `Tools` and the plugin audit switch in `Plugins`), the fourteen numbers and the two model
selectors. Everything else stays in YAML: `log`, `free.enabled`, the `cleanFetch` limits, the provider, the pattern lists, the
git, install and GitHub lists, `toolFit.maxCatalogChars`, `toolFit.excludeTools`,
`toolFit.maxPerMinute`, `skillFit.maxCatalogChars`, `skillFit.excludeSkills` and
`skillFit.maxPerMinute`.

The page opens on the `Tools` tab, which holds the tools master switch (`Enable all tools`) and the seven
per-tool switches under `Model-callable tools`, with a description for each tool; with the tools master
off, the seven per-tool switches and the plugin audit switch are disabled. The `Gates` tab holds three subsections: `Automatic gates`
contains the `Enable all gates` master and the five gate switches, `Subagents` contains the
`Run all gates in subagents` master and the five gate subagent switches, and `External content`
contains the clean fetch provider switch and the two web search provider switches, which stay independent of the gates master. With the gate master off, every
other gate control is disabled; with the subagent master off, the per-gate subagent switches are
disabled. The `Plugins` tab holds the plugin audit tool switch and the audit panel itself. The `Thresholds` tab holds `model`, the ten gate numbers (including the shell risk score,
`toolFit.fitAbove`, `toolFit.maxTools`, `skillFit.fitAbove` and `skillFit.maxSkills`). The
`Free consultation` tab carries `freeModel` and the four consultation numbers. Native `SegmentedTabs`
switch the panels, and draft, status and model loading state stay in the page parent, so unsaved edits
survive a tab switch. Below the switches in the `Gates` tab, the Injection activity panel shows
recent filter decisions, risk, rules, measures, paginated pages and an on-demand resizable excerpt
viewer, with an icon-only refresh action. The page root is a named inline-size container: at narrow
panel widths the five tabs wrap into three columns with 44px targets, the sliding indicator is
replaced by a visible selected state, and the content keeps 12px horizontal padding. Labels, tool
descriptions, model search strings, rule names, activity states, pagination, excerpt controls, errors
and plugin metadata ship
in `en`, `pt`, `es` and `zh`; the metadata files are `locale/en.json`, `locale/pt.json`,
`locale/es.json` and `locale/zh.json`.

Saved values are written to the profile patch as a full override, which then wins over this bundle's
defaults. `Restore defaults` removes the keys the form wrote.

### The model selector

`model` and `free.model` are picked from a searchable single select built on the native `Menu`, not
typed, with a native `Input` fallback. The list comes from the plugin's own route,
`GET /systemone-tools/models`, which asks the configured adapter for what the provider serves. That is
what keeps it generic: switch `provider` to `openai` and the same form lists that provider's models,
because the route never names a provider, it asks the registry. A current value missing from the
provider list stays as an option, and `free.model` has an extra empty option meaning "the same as the
gates".

When the provider list is empty (no key, no network, a provider that lists nothing) `model` degrades to
a native text input with the current id, so a config is never trapped behind a failed fetch. Known route
errors are shown as localized messages, with unknown technical detail kept as a suffix. The route caches
for five minutes and takes `?refresh=1`; the form has a native Refresh button below the selector.

The route is read-only, same-origin checked, and absent where no web server runs.

### Cache and cost

`cache.ttlMs` (60 s) reuses an identical judgement, keyed by tool, model and state hash. Measured on
2026-12-06: a yes/no repeats exactly and a score moves 0.11 between calls, so re-judging the same state
pays twice and can flip a borderline decision for no new information. The audit log records the hit as
`action: "cache"`. Each answered call also writes `usage` (`input_tokens`, `output_tokens`), so the cost
per verdict is visible in the log.

## Privacy

- The privacy guard refuses to send a state that contains any string listed in `privacy.markers`. The
  default is empty: a deployment supplies its own file names and private paths.
- The tool fit gate sends the user request and the clipped tool catalog to the provider; the guard
  applies to that state, and the audit log records selected tool names and hashes, not the request or
  the catalog.
- The skill fit gate sends the user request and the clipped skill catalog to the provider; the guard
  applies to that state, and the audit log records selected skill names, counts, threshold and model,
  not the request or the catalog.
- The injection filter scans locally before any provider call; its prompt state carries only the
  selected paragraphs that matched the prefilter or a rule finding. Its audit entries and activity
  route record rule ids, risk, counts, host, measures and bounded excerpts of flagged paragraphs
  (up to 5 per event, 300 characters each, cleaned), never the full page, URL path or query string.
  The excerpts stay in the local `log.dir` audit files.
- For the other gates the audit log records the verdict, the model and a hash of the state, never the
  state itself.
- `log.dir` empty writes to `systemone-logs` inside the system temporary directory.

## Tests

```sh
npm test
```

`npm test` builds the Host (`tsc`) and the browser bundle (`esbuild`), typechecks the client and the
tests, and runs both suites on Node 24. The Host suite runs every gate and every tool against a local
fake endpoint: 48 cases plus the privacy guard,
the circuit breaker, the log format, the two-turn evidence window, the partial-config merge, the disabled
gates, the master gate and subagent switches, the per-gate subagent switches, the partial settings
carrying switches, the consultation ceiling and the disabled-consultation path. The plan-review skip
predicate, the tool fit and skill fit catalogs, batching, thresholding and multi-tool merge, both fit
gates, `systemone_tool_fit`, `systemone_skill_fit`, the rate limits, the embedded skill registration and
disposal and the per-tool registration switches are covered too, along with the structured route error
codes and the registry-failure path. The injection checks cover hidden-character cleaning, PT/EN and
homoglyph rules, the canary fence and marker escaping, paragraph index rewriting, non-text block
preservation, downstream `block` and replacement handling, rule floor vs model escalation, the prompt
guidance lifecycle, bounded excerpt capture and clipping, the paginated activity log reader and its
route, and audit records without full page content or URL paths. No network, no provider credit.

`npm test` also runs `test/client.test.ts`, an offline suite against the built `dist/client.js` with
stubs for React and the native primitives. It checks the `plugins.row.config` registration, the
`en`/`pt`/`es`/`zh` dictionary ids and
key and placeholder parity, the locale metadata files, the `Tools`, `Gates`, `Thresholds` and
`Free consultation` tabs and tabpanel attributes, the twenty-four native `Switch`
controls, their save and restore operations, the tool descriptions, the master-switch dependencies
(tools, gates and subagents), the adapted `SearchableSelect` and the native `Input` fallback, the
localized route error mapping, parity between the client field bounds and the Host schema, the failure
detail on a rejected save, malformed model responses, and that the client renders no raw `select`,
`button` or `input` element. The activity panel checks summary metrics, localized rule names, risk
tags, measures, the icon-only `Refresh` action with its tooltip, on-demand excerpts in the
resizable log viewer, pagination, the empty, disabled and error states, and that unknown payload
fields never render. A layout check covers the page container, scoped narrow tab CSS and the
`data-plugin-settings` root.

## Development

The source is TypeScript: Host modules in `src/`, browser client in `src/client/`, tests in `test/`.
`npm install` installs the pinned devDependencies, `npm run build` compiles the Host to `dist/` and
bundles `dist/client.js`, and `npm run typecheck` checks the client and tests. `dist/` is committed
because profile pins consume `github:...#v<version>` and a GitHub tag install does not run build scripts
without `allowBuilds`; run `npm run build` after editing `src/` and commit the updated `dist/`. Folder
index files `AGENTS.md` are generated with the coding-standards index script.

## Costs

One decision call per inspected command, per turn that claims completion, per judged paragraph, per
consultation, and one or more batched calls per user request in the tool fit and skill fit gates. A state
is a few hundred tokens. With the reference provider's decision model at US$ 0.042 per million input
tokens, a thousand verdicts cost well under two cents.

## Limits worth knowing

- The shell gate reads the command line. A script that deletes from the inside, variable substitution and
  encoded payloads pass. Documented, not hidden.
- The git carve-out matches on the whole segment, so a commit message that quotes a destructive flag
  (`git commit -m "document reset --hard"`) is judged anyway. One extra round trip, not a denial, unless
  the model scores it high.
- A git alias or a wrapper script that hides the subcommand passes unjudged, like every other blind spot
  of a line-based gate.
- The conclusion checker sees the current turn and the previous one, not the whole session. Claims about
  work done many turns ago have no evidence behind them.
- The injection filter still errs both ways: a novel instruction without any recognizable signal can
  pass the rules and the model, while a legitimate page about security can be annotated or have a
  paragraph removed by a high-severity rule. The fence and prompt guidance reduce the impact of a
  miss; they do not prove a page safe. Only bounded excerpts of flagged paragraphs are stored in
  the local audit log and shown on demand; the full page is never stored.
- The consultation is a measurement, not evidence. A high probability for "the tests pass" means the
  state read that way, not that anyone ran the tests.
- Asking the human when the consultation is unsure is an instruction in the tool's description and a
  field in its answer. The harness cannot enforce it, so a determined caller can still ignore `confirm`.
- The tool fit gate only recommends tools. It does not execute them, restrict the visible set or extract
  arguments such as "5 carrots"; the model still makes the call. Under a PTC root `ctx.tools.getAll()`
  only offers `run_code`, so the gate sees no individual tools there.
- The skill fit gate only recommends skills. It does not load them or restrict the skill catalog; the
  model still calls the `skill` tool. The catalog comes from the session skill registry, so skills from
  a provider that is unavailable during discovery are absent from that call.
- The embedded `systemone-tools` skill is a runtime skill. A project skill with the same name takes
  precedence, and the skill is registered only while the plugin's skill scope is live.
- Per-tool visibility switches synchronize through `loader/volatile-update` and apply to the next model
  step. A tool already declared in a step in progress can fail as `UNKNOWN_TOOL` after its switch is
  turned off.
- The tool fit and skill fit gates act only on real text in messages with `source.kind: 'user'`, and
  they ignore the known synthetic DSH timeline and goal-reference notices. A third-party plugin that
  injects conversational text under `source.kind: 'user'` with a new wording can still trigger them;
  that residual limitation is the price of DSH not tagging those notices with their own source kind.
- Cleaning has an internal time budget: a hostile deeply nested page returns partially cleaned
  instead of stalling the host, and the byte cap is enforced while streaming when the body
  supports a reader.
- The clean fetch filter is conservative by design: it never removes structural landmarks, large
  blocks or blocks with prose, so some advertising survives. It does not execute JavaScript,
  bypass paywalls or follow cross-origin redirects, and its limits are read at mount time.
- The plugin audit is static: dynamically built URLs, computed imports, obfuscated code and bare
  package imports (`import 'lodash'`) are invisible to it, and skill prose is sized, never judged
  for intent. Running it inside the host audits plugins that already loaded; for a pre-install
  check, extract the package and pass its directory to `systemone_plugin_audit` instead.
- The hooks and `agent.steer` are DSH internals, not a stable public API. Run `npm test` after upgrading.

## License

MIT. See [LICENSE](LICENSE).

Built by [Kara AI](https://github.com/kara-aiassistant-aquelegabes) with
[Gabriel Santos](https://github.com/aquelegabes) as co-author.
