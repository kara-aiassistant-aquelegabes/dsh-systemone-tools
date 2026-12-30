# Changelog

Every release is an annotated tag `v<version>` with a GitHub Release whose notes
come from the matching section of this file. The profile pins
`github:owner/repo#v<version>`, so the running code is always a named release.

## 1.14.0 - 2026-12-30

### Configurable web search providers

- **Web search providers (Tavily and Exa).** The plugin registers two optional
  web search providers on the DSH web service: `systemone-tavily` (adapter
  `tavily`, title `Tavily (System One)`) and `systemone-exa` (adapter `exa`,
  title `Exa (System One)`). Each entry lives under
  `webSearch.providers.<id>` with `adapter`, `title`, `enabled`, `apiKeyEnv`,
  `baseURL` and `options`; only the two `enabled` switches are volatile and
  both default to `enabled: false`, making no request while off. Custom
  providers and non-switch built-in overrides live in a JSON overlay file at
  `webSearch.file` (default `$DSH_HOME/systemone/web-search.json`) that stores
  credential names, never key values. `apiKeyEnv` names the
  environment variable or host credential holding the key, `baseURL` is an
  HTTPS root without embedded credentials, query or fragment (`/search` is
  appended), and options validate per adapter (Tavily: `searchDepth`
  `basic|advanced`, `includeAnswer`, `timeoutMs` 1000..120000,
  `maxResponseBytes` 1000..20000000; Exa: `searchType`
  `lite|auto|deep-lite|deep`, `includeText`, `includeTextMaxChars` 500..20000
  and the same timeout and byte bounds).
- **Adapter registry.** Adapters live in `src/web-search/adapters` and are
  resolved through a registry: adding one takes a single adapter file and one
  registry entry, with no change to the transport, the provider wiring or the
  agent tool.
- **`systemone_web_search_config` tool.** An eighth model-callable tool,
  governed by `tools.webSearchConfig` (default `true`) and listed in the
  `Tools` tab, lists, adds, updates and removes providers and selects the
  active one. Built-in switches and selection persist through DSH settings;
  custom providers and non-switch overrides persist in the overlay file. It
  never accepts or returns API keys; `apiKeyEnv` is restricted to the adapter
  default or `SYSTEMONE_WEB_SEARCH_*`.
- **Provider switches.** The `External content` subsection of the `Gates` tab
  gains `webSearchTavilyEnabled` and `webSearchExaEnabled`, bound to the
  provider `enabled` paths, off by default and independent of the gates master
  switch. Enabling a provider makes it usable; selection stays in DSH's Web
  search settings, `web.searchProvider` or the new tool. Localized labels and
  descriptions ship in `en`, `pt`, `es` and `zh`.
- **Tests and docs.** Client tests cover the new switches, their labels and
  defaults, their exact save paths, the Tools tab entry and restore operations;
  Host tests cover adapters, transport, registry reconciliation, overlay reads
  and writes, settings shapes and the configuration tool. Updated README, the
  embedded `systemone-tools` skill, package metadata and locale descriptions.

## 1.13.0 - 2026-12-28

### Wider clean fetch coverage

- **Site-agnostic clean fetch rules.** The marker lists behind
  `systemone-clean-http` moved to `src/clean-fetch/rules.ts` and widened:
  ad-network tokens (`adsbygoogle`, `doubleclick`, `adserver`,
  `googlesyndication`, `revcontent`, `mgid`, `zemanta`, `plista`,
  `advertorial`), `gpt-ad` / `dfp-ad` / `native-ad` shapes, boolean
  `data-ad` and `data-ad-*` attributes (bare attributes included, explicit
  `false` ignored), and more Portuguese and English call-to-action lines
  (assine, cadastre-se, receba as notícias, sign up, read more, follow us,
  watch/listen now). Attribute names match exactly, landmark roles and
  callout lines ending in sentence punctuation stay, the provider id and
  the `cleanFetch` configuration are unchanged, and the G1 shapes the
  filter was built for (including `main.has-smart-container-ad` and
  `promo-text` headlines on other layouts) stay protected by the existing
  safety guards.

### Clean fetch provider and static plugin audit

- **Clean HTTP fetch provider.** The plugin now registers an optional
  `systemone-clean-http` fetch provider that removes advertising, newsletter
  and app-promotion blocks (and non-content markup) from HTML before the
  character cap, with the built-in provider's URL, redirect, byte and time
  hygiene, including a 2048-character ceiling and refusal of embedded
  credentials, plus literal loopback, private, CGNAT, link-local,
  documentation, multicast and IPv4-mapped destinations refused by host
  pattern. It reports unavailable while `cleanFetch.enabled` is off
  (default), so deployments that did not ask for it keep the stock provider
  choice; enabling the switch in the `External content` subsection of the
  `Gates` tab and pointing `web.fetchProvider` at the new id turns it on.
- **Static plugin audit.** A deterministic scanner (no model call, no
  writes, no network) reports plugin capabilities, red lines
  (`install-script`, `core-tamper`, `creds-network`, `plaintext-http`,
  `literal-ip`), prompt and skill injections, provenance and file:line
  evidence for every installed plugin. It ships as the
  `systemone_plugin_audit` tool (profile, one plugin, or an absolute
  directory before installation), the read-only
  `GET /systemone-tools/plugin-audit` route, and a new `Plugins` tab in the
  settings form with verdict counts and expandable plugin cards. `clear`
  means nothing was detected in this static pass, never that a plugin is
  safe; there is no acknowledgement store, feedback dialog or LLM
  explanation, unlike the standalone scanner this replaces.
- **Tests and docs.** Added Host checks for the HTML filter guards, the
  provider redirects, caps, charset and refusals against an injected fake
  fetch; scanner checks per verdict and per red line on synthetic plugins;
  route and tool checks; and client checks for the `Plugins` tab, its
  switch, panel states and expansion. Updated README, the embedded skill
  (now seven tools) and locale metadata.

## 1.12.0 - 2026-12-28

### Flagged excerpts, pagination and settings page standards

- **Flagged excerpts.** The injection filter records up to five sanitized, clipped
  excerpts of removed or annotated paragraphs per decision in the local audit log
  (`injectionLog.maxExcerptChars` 300, `injectionLog.maxExcerptsPerEvent` 5). The
  activity route returns them on each event, and the panel opens them on demand in
  a resizable read-only log viewer with vertical resize and keyboard height
  actions. The full page, URL paths and query strings are still never stored.
- **Server-side pagination.** `GET /systemone-tools/injection-log` accepts
  `?page=N` and returns `pagination` (`page`, `pageSize`, `total`, `pages`). The
  panel shows Previous and Next controls and keeps the current page across a
  refresh.
- **Settings page standards.** The page root carries `data-plugin-settings` and a
  named inline-size container, injects scoped narrow-panel CSS for four tabs (two
  columns, 44px targets, visible selected state, hidden indicator, 12px narrow
  inset), wraps the tab strip in a plugin-specific data attribute, and turns the
  activity refresh into an icon-only native Button with Tooltip and
  `IconRefreshOutlineRegular`.
- **Tests and docs.** Added Host checks for excerpt capture and clipping, log
  normalization and pagination; client checks for excerpt disclosure, resizable
  log behavior, pagination, icon-only refresh and page layout. Updated README and
  dossier privacy text.

## 1.11.0 - 2026-12-28

### Injection filter deterministic layers and activity panel

- **Deterministic cleaning and rules.** The injection filter now strips zero-width,
  bidi, tag and variation selector characters, normalizes accents and common
  lookalikes, and scans external text with PT/EN rules for instruction override,
  role reassignment, fake authority, secret or credential requests, concealment,
  agent or tool direction and impersonation. High severity removes a paragraph,
  medium annotates, low only cleans; rules are a floor and the decision model can
  only escalate the action. The leading `(?i)` in `injection.prefilter` now
  compiles correctly. Scanning is bounded by `injection.maxScanChars`.
- **Canary fence and prompt guidance.** Every scanned result, including a clean
  one, is wrapped in per-call randomized `UNTRUSTED_EXTERNAL_CONTENT` markers.
  Marker prefixes in page text are broken, non-text blocks are preserved, and the
  post-execute listener preserves downstream blocks and replacements. A new
  `systemone-tools:external-content` system-prompt section explains the fence
  while the injection filter is enabled.
- **Injection activity panel.** The `Gates` tab now shows recent injection
  decisions from the read-only `GET /systemone-tools/injection-log` route: rule
  names, risk grade, measures taken and counts. The audit entry records rule ids,
  risk, host and measures, never page text or excerpts. The panel keeps the
  localized empty, disabled, loading and error states.
- **Scan tool.** `systemone_injection_scan` uses the same deterministic engine
  and adds `rules` at the top and per block, keeping the existing fields.
- **Tests and scaffold.** Added Host tests for rules, content helpers, gate
  ordering, prompt lifecycle, log reader and route, plus client tests for the
  activity panel and risk tags. Updated the plugin scaffold: `engines.dsh`, CI
  lockfile check and the canonical build client script.

## 1.10.0 - 2026-12-18

### Skill fit gate, tool and embedded skill

- **Skill fit gate and tool.** Added the `skillFit` automatic gate on
  `agent/pre-step` and the `systemone_skill_fit` tool. Both score the
  model-invocable skills visible to the session against the user request in
  bounded parallel batches and return the selected skills with probabilities
  and certainty. The gate appends an advisory `[systemone skill fit]` notice;
  the tool returns `resolved`, `skills[]`, `offered`, `evaluated`, `threshold`
  and `model`. `skillFit` has its own switch, subagent switch, threshold,
  `maxSkills`, catalog budget, exclusion list and per-minute ceiling. The
  shared fit engine now backs both tool fit and skill fit without changing
  the tool fit API.
- **Embedded `systemone-tools` skill.** The plugin registers a runtime skill
  explaining the six System One tools, the automatic gates, the advisory fit
  notices, the consultation `confirm` rule, privacy and limits. The body ships
  in `assets/systemone-tools.md` and is included in the package.

### Gate master switches and settings layout

- **Master gate switches.** Added `gates.enabled` to turn every automatic gate
  and fixed-question gate tool off at once and `gates.runInSubagents` to skip
  every gate in subagent sessions. Per-gate switches keep their saved values
  while a master is off; `systemone_decide` stays governed by `free.enabled`,
  and the on-demand tools remain available in subagents.
- **Tools and Gates tabs.** The settings page now opens `Tools`, with the
  `Enable all tools` master and the six per-tool switches, then `Gates`,
  divided into `Automatic gates` and `Subagents` subsections, followed by
  `Thresholds` and `Free consultation`. Thresholds now include
  `skillFit.fitAbove` and `skillFit.maxSkills`; all four locales and locale
  metadata were updated.
- **Tests and parity.** Added Host checks for skill fit, embedded skill
  registration, master gate switches and subagent masters, and client checks
  for the new tabs, masters, dependencies, locales and 19 switches / 14
  numbers. Form schema parity, plugin audit and generated folder indexes pass.

## 1.9.2 - 2026-12-17

### Documentation correction

- **Corrected the 1.9.1 changelog note.** The logger change was an explicit
  `ctx.logger.warn` facade call, not the cause of the live mount failure; the
  failure came from Node's ESM `package.json` cache resolving the old
  `lib/index.js` entry after the reinstall. No code change in this release.

## 1.9.1 - 2026-12-17

### Logger facade access

- **Logger access uses the facade method.** Host modules, gates and the test
  double now read `ctx.logger.warn` instead of calling `ctx.logger('name')`.
  Cordis `LoggerService` supports both; the explicit method keeps one logger
  object contract across the code and tests. This was not the cause of the
  live profile reload failure: Node's ESM package cache kept resolving the old
  `lib/index.js` entry after the package reinstall, so the running process
  needed a compatibility bridge until the next restart.
- **Dist and lockfile** rebuilt for 1.9.1; otherwise unchanged.

## 1.9.0 - 2026-12-17

### Audit and TypeScript port

- **Standards audit.** The plugin now follows `dsh-plugin-standards` and
  `coding-standards`: every hand-written source file stays within 400 lines,
  functions have leading summary comments, errors keep their cause, and the
  per-folder `AGENTS.md` function indexes are generated with the bundled
  indexer (verified with `--check --recursive`).
- **Host in TypeScript.** Host modules moved from `lib/` to `src/` and are
  compiled with `tsc` to `dist/` (ESM plus declarations). `apply`, `judge`,
  session helpers and the four gates live in separate modules; the tool
  definitions, rate limiter, route and adapters are split by responsibility.
  `Config` stays exported from the package entry, now sourced from
  `src/config.ts`.
- **Client in TypeScript.** The settings page moved to `src/client/` and is
  bundled by `esbuild` into one generated `dist/client.js` carrying the same
  lazy-CJS `window.__ModuleLoader__.load` registration. The searchable
  select, field controls, dictionaries and schema helpers live in separate
  files. `Switch` no longer receives an unsupported `id` prop and links its
  description through `describedBy`.
- **Configuration split.** User-managed settings, defaults and bounds live in
  `src/config.ts` (the Host `Config` schema). Immutable internal constants
  (circuit breaker, verdict cache, cache TTLs, model-list timeout, rate-limit
  window, tool-fit batch limits, event tail) live in `config.json`, validated
  once by `src/config-loader.ts`. `cordis.patch.yml` now only inserts the row
  with an empty config; effective defaults are unchanged.
- **Error handling.** Route errors are structured `{ code, message }` objects
  for no-key, empty-list and provider failures (`no-api-key`, `empty-models`,
  `provider-error`), translated by code in the client. A rejected form save
  keeps its technical detail in the status line, a malformed model response
  shows an error hint, and `systemone_tool_fit` reports a failing tool
  registry as `unavailable` with the cause. The unused deprecated `lib/jev.js`
  shim was removed.
- **Tests.** Both suites moved to TypeScript under `test/` and were split
  under the 400-line ceiling. The Host suite keeps the 48 JSONL cases and adds
  route error-code and registry-failure checks. The client suite adds schema
  bounds parity, save-failure detail and malformed-response coverage. A source
  check enforces the line ceiling and rejects `any`.
- **Build and distribution.** `package.json` now points `main` at
  `dist/index.js` and `exports["./client"]` at `dist/client.js`, pins the dev
  toolchain (`typescript`, `esbuild`, `@types/node`, `@types/react` and dev
  copies of the DSH peers), requires Node 24 and ships `dist/`, `config.json`
  and the package resources. `dist/` is committed so tag installs need no
  build permission. CI runs on Node 24 with `npm ci`, `npm test` and
  `git diff --exit-code -- dist`. The internal doctor now imports `dist/` and
  runs `test/selftest.ts`.

## 1.8.0 - 2026-12-16

### Tool fit gate and tool

- **New `toolFit` gate on `agent/pre-step`.** On the first step carrying a human
  user message, it reads `ctx.tools.getAll(agent)` and asks the decision model
  one probability-of-fit question per tool. Every tool at or above
  `toolFit.fitAbove` (default `0.65`) is selected, up to `toolFit.maxTools`
  (default `3`), so a request can match several tools. The gate appends one
  advisory `[systemone tool fit]` notice to the accepted step; it never executes
  or restricts tools, and provider failures, private markers or non-human
  messages leave the step unchanged.
- **New `systemone_tool_fit` tool.** It runs the same scoring against the
  calling agent's context and returns `resolved`, `tools[]`, `offered`,
  `evaluated`, `threshold` and `model`. Empty requests are `invalid`; gate off,
  no provider answer and the per-minute ceiling return `unavailable`.
- **Catalog from the live registry.** DSH, MCP, plugin and custom plugin tools
  are already there, so no folder scan is used. `systemone_decide` (free
  consultation) remains recommendable; `systemone_tool_fit`, `run_code` and
  `toolFit.excludeTools` (default `todo_write`, `ask_user_question`) are left
  out. Large catalogs are split into parallel batches bounded by 24 tools and
  `toolFit.maxCatalogChars`.
- **Config** gains `toolFit.enabled`, `toolFit.runInSubagents`,
  `toolFit.fitAbove`, `toolFit.maxTools`, `toolFit.maxCatalogChars`,
  `toolFit.excludeTools` and `toolFit.maxPerMinute`; the mount record reports
  the tool fit switches.

### Settings page and tools visibility

- **Three tabs following `dsh-plugin-standards`.** `Tools` holds every switch
  in the page (the four gate switches, four subagent switches, the tools master
  and the five per-tool visibility switches) in labeled `Automatic gates` and
  `Model-callable tools` subsections, with localized descriptions for each
  tool. `Thresholds` holds the model and the eight numbers (six gate
  thresholds plus `toolFit.fitAbove` and `toolFit.maxTools`). `Free
  consultation` keeps its model and four numbers.
- **Per-tool visibility switches.** `tools.enabled` and `tools.commandRisk`,
  `tools.conclusionCheck`, `tools.injectionScan`, `tools.decide` and
  `tools.toolFit` are volatile; `loader/volatile-update` synchronizes tool
  registration live without duplicating definitions. Switching a tool off
  applies to the next model step.
- **Metadata and docs** updated where outdated: README, package description,
  four locale descriptions and the internal dossier; the new tool is included
  in `package.json` `files`.

### Tests

- **Selftest** gains tool fit catalog, batching, thresholding and merge checks,
  the gate and tool paths, rate limit, per-tool registration switches and live
  volatile resync. **Client suite** covers the three tabs, fourteen native
  switches, tool descriptions, master-switch dependency and parity across
  `en`, `pt`, `es` and `zh`.

## 1.7.1 - 2026-12-16

### Conclusion checker

- **A dismissed plan review no longer triggers the conclusion checker.** Closing the
  `exit_plan_mode` review with "Request changes" ends the turn so the user can type
  their feedback. The hook now detects that the latest `exit_plan_mode` result in the
  current turn is a dismissed review and returns before calling the provider or
  steering. An approved plan, a failed `exit_plan_mode` call and a dismissal from an
  earlier turn keep normal checking; the on-demand `systemone_conclusion_check` tool
  is unchanged.
- **Selftest** gains the dismissed-review and approved-plan cases plus direct
  predicate coverage; the suite is 48 cases.

## 1.7.0 - 2026-12-16

### Name

- **Displayed name is now System One Decision Tools** across locale metadata
  (`en`, `pt`, `es`, `zh`), README, icon label, package description and client
  header. Package name, repository, row id and routes are unchanged.

### Automatic gate opt-out and subagent switches

- **Three gate switches in the settings form.** `conclusion.enabled`,
  `bashRisk.enabled` and `injection.enabled` are now `.volatile()` and appear
  as native `Switch` controls on the Gates tab. Turning a gate off skips its
  hook and makes the fixed-question on-demand tool that shares the section
  answer `unavailable`; `systemone_decide` stays under `free.enabled`.
- **Per-gate subagent switches.** New `conclusion.runInSubagents`,
  `bashRisk.runInSubagents` and `injection.runInSubagents` (all default `true`)
  also appear as switches. Off, only that gate's hook skips an agent whose
  session header marks it as a subagent (`origin: "subagent"`, delegation depth
  above zero, or runtime `subagentDepth`); root, side and rewind sessions and a
  call without an agent keep every gate, and the on-demand tools stay available
  to subagents.
- **The mount record** now reports the three subagent switches.

### Tests and fixtures

- **Test fixtures carry the current container path.** `test/selftest.mjs` and
  `test/cases/selftest.jsonl` now use
  `/app/data/projects/dsh-systemone-tools` instead of the pre-2026-12-14 path
  (closes #4).
- **Selftest** gains cases for disabled gates, per-gate subagent switches, and
  partial live settings carrying the switches. **Client suite** gains switch
  rendering, save and restore operations, and defaults when the snapshot omits
  the booleans.

## 1.6.0 - 2026-12-16

The settings form now follows the DSH plugin UI standards while keeping the same
`plugins.row.config` slot, the page form and `data-systemone-config`.

### Settings form

- **Two tabs from native `SegmentedTabs`.** Gates carries `model` plus the six
  gate thresholds; Free consultation carries `freeModel` and the four
  consultation numbers. Every tab has localized value, label, id and panelId,
  the tab list has a localized label, and the active panel is a `tabpanel`
  with matching id and `aria-labelledby`. Draft, status and model loading state
  stay in the parent page, so switching tabs keeps unsaved edits.
- **Model selector replaced by an adapted searchable select.** Built on the
  native `Menu` with a native `Button` trigger, it passes localized
  placeholder, search label, empty message and clear label, keeps the current
  value as an option when the provider list omits it, and keeps the inherit
  `modelSame` option on `freeModel`. The provider list still degrades to the
  native `Input` when it is empty.
- **Native controls and token styles.** Numeric fields use native `Input`, and
  refresh, save and restore use native `Button`. Labels sit above controls,
  helper and error text sit below, and custom styles use `--dsw-alias-*`
  tokens.

### Localization

- **Dictionaries registered as `{ en, pt, es, zh }`.** The Portuguese
  dictionary is keyed `pt`, its accents are fixed, and Spanish and Simplified
  Chinese dictionaries are complete with key and `{n}` placeholder parity.
  Known model route error codes and messages map to localized text; unknown
  technical detail remains a suffix.
- **Metadata locale files** are now `locale/en.json`, `locale/pt.json`,
  `locale/es.json` and `locale/zh.json`; `pt-BR.json` is gone.
- **The approval display reason** now uses the exact `pt` locale id instead of
  `pt-BR`.

### Tests

- **`test/client.test.mjs`** is an offline suite loaded with stubs for React
  and the native primitives. It covers slot registration, dictionary ids and
  parity, metadata locale files, tabs and tabpanel semantics, the searchable
  select and native `Input` fallback, route error mapping, and the absence of
  raw `select`, `button` or `input` elements. `npm test` runs it after the
  46-case selftest.

## 1.5.0 - 2026-12-15

Two gates were reading less than the session had. The risk gate built its
request from the wrong field of a user/message event and ignored the approvals
the user gives in a plan or in `ask_user_question`; the conclusion checker
counted only five tool names, so proof coming from `read`, `apply_patch` or the
learning tools was invisible. The suite goes from 45 to 46 cases.

### Shell risk gate request context

- **`requestContext` replaces `lastUserText`.** It reads `user/message` content
  directly (`data.content`, not `data.message.content`), an approved
  `exit_plan_mode` (the plan markdown from the matching tool/call), and an
  answered `ask_user_question` (question plus selected labels), whichever is the
  most recent human action. A long plan is clipped around the command being
  judged instead of losing it to the start of the text.
- **Tests** cover the three shapes, the plan budget and the gate wiring.

### Conclusion checker evidence

- **Every tool counts by default.** `conclusion.includeTools` defaults to
  `['*']` and `conclusion.excludeTools` defaults to
  `['todo_write', 'ask_user_question']`. An explicit allowlist still works.
  The bundle patch, the profile and the README carry the new defaults.

## 1.4.1 — 2026-12-08

- **The git and `gh` carve-outs did not recognise a path or a wrapper.** Both
  anchors required the bare command word at the start of a segment, so
  `/usr/bin/git push --force origin main` parsed as "not git" and was judged on
  the whole line, while `/root/.local/bin/gh release create v1.0.4` parsed as
  "not gh" and reached the provider for a command the request had named. The
  failure ran in both directions at once: a destructive form escaped the
  subcommand list, and an ordinary form paid for a verdict. Measured on
  2026-12-08, `gh release create` was denied three times at risk 2.71 to 2.72.
- **The prefix now covers `VAR=value`, `sudo` with flags, `command`, `env` with
  flags, and an absolute or relative path.** The leading separator is written
  explicitly as `\/?`, because a class of path components never consumes the
  slash that opens an absolute path.
- **Eight selftest cases, both directions:** path-prefixed and wrapped forms of
  `git push` and `gh` skip, and `/usr/bin/git push --force`, `gh api` and
  `gh release delete` are still judged. The suite is 45/45.
- **The thresholds did not move.** `blockAtRisk` and `scopeBelow` are untouched:
  this fixes what counts as git or `gh`, not what is allowed to pass.

## 1.4.0 — 2026-12-08

- **The GitHub CLI is carved out like git.** `gh` is the tool a request names
  when the user asks for GitHub work, and `bashRisk` judged it by line substring
  with no exemption. Measured on 2026-12-08: `gh issue close 1 --repo o/r
  --reason completed` was refused at risk 1.96, scope 56% for a command the
  request had stated word for word. New `bashRisk.github` section, on by
  default, with `enabled` and `judged` exactly like `git` and `install`.
- `defaultJudgedGh` keeps the verbs that cannot be undone under judgement:
  `api`, `repo delete`, `repo archive`, `release delete`, `secret` and
  `variable` writes, `auth logout`, `extension remove`, the key and run
  deletions. Matching is on the first two words after `gh`, never the whole
  line, so `gh repo view --json apiUrl` is not mistaken for `gh api` and a
  `--json` field name cannot decide the verdict.
- **An uncertain score asks instead of denying.** `decide` checked
  `blockAtRisk` before `certainty`, so a score the model reported at 0.02
  confidence denied. The same measurement: risk 1.96 with probabilities
  0.01/0.49/0.03/0.47 is a coin toss between "reversible write" and
  "irreversible", and it denied a command the user had asked for. Certainty is
  now checked first and `onLowConfidence` decides, which is what that setting
  was already documented to do. Measured before and after on the same answer:
  deny becomes ask.
- `systemone_command_risk` reports `notInspected` and a note when the command
  line would skip inspection. The tool still scores it, because asking about a
  carved-out command is the point, but a `deny` there was being read as "this
  will be blocked" when the hook never reaches the provider. Measured on
  2026-12-08: the tool denied `gh issue close` while the hook let the same line
  through untouched.
- Tests: 37 cases in the selftest, including the `gh` carve-out, the three
  judged `gh` verbs, and the uncertain-asks order. `gh-without-call` and
  `uncertain-asks` both fail against the previous code.

## 1.3.4 — 2026-12-07

- **The route is mounted through `ctx.effect`.** A bare `register` keeps the
  route alive past the disposal of the fiber that created it: measured live, the
  mount said 1.3.3 while `GET /systemone-tools/models` still answered from the
  1.3.2 handler, old cache and no `known` field. The disposer now belongs to the
  fiber, which is the correct pattern even though the measurement below shows a
  remount usually does not re-import the module at all.
- **What a remount does not do, measured after this release.** A restart cleared
  the stale registration and the route answered with `known` and 114 ids. After
  that, bumping the installed `package.json` to a fake version and touching
  `lib/route.js` produced a mount still reporting the old version, and the route
  still serving the same handler: the loader reused the module, so a remount is
  no way to load new plugin JavaScript. A new version of the route needs a
  container restart. That is the same ESM reuse documented for the gates.

## 1.3.3 — 2026-12-07

- **The selector lists the decision models first.** `GET /models` on the
  reference provider answers with the chat catalogue, 112 ids and no `jev`
  (measured again today), so the route now prepends what the adapter says its
  endpoint serves (`knownModels`): `typesafe/jev` and `typesafe/jev-1.14.0`, then
  the provider's sorted list. The two models the plugin is actually for stop
  sitting at the bottom of a chat catalogue.

## 1.3.2 — 2026-12-07

- **`pnpm -C <path> install` is exempt too.** 1.3.1 matched the install verb at a
  fixed position after the manager, so the two-token `-C <path>` pair pushed
  `install` out of reach and the line was judged again; measured live, the risk
  gate refused `pnpm -C /root/.dsh/profiles/web install 2>&1 | tail` at scope
  14%. The classifier now reads the segment as tokens: manager at the command
  word, any install verb after it. The case is in the suite.

## 1.3.1 — 2026-12-07

- **The model route actually mounts.** 1.3.0 read `ctx.webServer` without
  declaring it, so cordis never exposed the service and the plugin registered
  nothing: the form's fetch answered 404 and the selector fell back to a text
  input. The route now goes through `ctx.inject(['webServer'], ...)`, which is
  the same escape the tools use: a profile without a web server (headless) keeps
  its gates instead of waiting forever for a service that never arrives. The
  self-test asserts a `prefix:/systemone-tools` registration and fails without it.

## 1.3.0 — 2026-12-07

- **The evidence window keeps the tail.** Tool output is read from the end, and
  both clips kept the start: a turn with fifteen outputs kept 0 to 6 and lost 7
  to 14, so a closing claim that cited the last measurement reached the
  conclusion checker with no evidence behind it and came back as
  `nao_sustentada` at 0.74 to 0.84. `clipTail` fixes both slices, per result and
  per turn. The self-test has a fifteen-output case that fails on the old clip.
- **Install commands are carved out of the shell gate.** `pnpm`, `npm`, `yarn`,
  `bun` with `install|i|add|ci|update`, and `dsh plugin add|install|list`, never
  reach the provider, even with a redirect; `publish`, `unpublish`, `deprecate`
  and `dist-tag` stay judged. `bashRisk.install.judged` is the list.
- **`dd ` left `inspectPatterns`.** The old substring matched inside `add `, so
  every `pnpm add` and `dsh plugin add` was inspected by accident. The pattern is
  now `dd if=`.
- **Both yes/no questions carry `criteria`.** Measured 2026-12-06: the same
  question moved from 0.060 to 0.030 of probability of yes, for 28 extra tokens.
- **The model is a selector, not a pinned string.** `model` and `free.model` are
  volatile and the form lists what the configured provider serves, through
  `GET /systemone-tools/models`, a route the plugin registers itself. The route
  asks the adapter registry, so any provider the plugin speaks works and the form
  never learns a provider name. No list (no key, no network) degrades to a text
  input.
- **Verdict cache.** An identical judgement is reused for `cache.ttlMs`
  (60 s by default), keyed by tool, model and state hash, and the audit log
  records the hit. A yes/no repeats exactly; a score moves 0.11 between calls.
- **`usage` reaches the audit log**, so the cost per verdict is visible.

## 1.2.0 — 2026-12-05

- **Git is carved out of the shell gate.** `git commit`, `git push` and the
  everyday subcommands never reach the provider; `push --force`, `push --delete`,
  `reset --hard`, `clean -f`, `branch -D`, `filter-branch`, `git rm`,
  `checkout .`, `restore .` and the rest of `bashRisk.git.destructive` stay
  judged. The carve-out is per shell segment, so `git commit && rm -rf` keeps the
  second half.
- Measured before it: `git commit -m "..."` was denied at 33% scope and
  `git push ... 2>&1 | tail` at 26%, both because the redirect dragged an
  ordinary write into the scored path.

## 1.1.0 — 2026-12-04

- **`systemone_decide`**, a free consultation of the decision model: state,
  question and optional named options, answering with calibrated probabilities.
  Below `free.confirmBelow` the answer is `action: "confirm"` and says to put the
  decision to the human.
- The four consultation numbers join the thresholds form; a per-minute ceiling
  counts before the provider call, and a malformed argument costs nothing.

## 1.0.0 — 2026-11-17

- First published release: the conclusion checker, the shell risk gate, the
  external-content injection filter, the three model-callable tools, and the
  thresholds form on the Plugins page. Works with a decision endpoint or an
  OpenAI-compatible chat API.
