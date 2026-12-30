# src

<!-- agents-index:begin -->
## Index

### `ask.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `adapterFor` | 29-31 | `provider?: string` | Resolve the adapter for a provider id. |
| `defaultBaseURL` | 39-41 | `provider?: string` | Endpoint the adapter uses when the configuration leaves `baseURL` empty. |
| `defaultModel` | 49-51 | `provider?: string` | Model the adapter uses when the configuration leaves `model` empty. |
| `ask` | 59-73 | `options: { provider?: string; baseURL?: string; apiKey: string; model: string; timeoutMs: number; state: string; questions: Questions; jsonMode?: boolean; signal?: AbortSignal; }` | Ask one state a set of typed questions through the configured provider. |
| `listModels` | 81-85 | `options: ListModelsOptions & { provider?: string }` | List the models the configured provider exposes. |

### `clip.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `clip` | 16-20 | `text: unknown, max: number` | Truncate text at the head, marking how many characters were cut. |
| `clipTail` | 35-39 | `text: unknown, max: number` | Keep the end of a text instead of the beginning. |
| `clipAround` | 53-79 | `text: unknown, max: number, needle?: string` | Keep the middle of a text around a needle when it fits nowhere else. |
| `textOf` | 87-98 | `content: unknown` | Extract displayable text from message content blocks. |

### `config-loader.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fail` | 85-87 | `path: string, expectation: string` | Fail with the full config path so a bad edit names the offending key. |
| `objectAt` | 90-96 | `record: UnknownRecord, key: string` | Read one nested object and fail when the key is missing or not an object. |
| `positiveInteger` | 99-105 | `record: UnknownRecord, key: string, path: string` | Require a positive integer at one nested config path. |
| `parseConfig` | 108-175 | `raw: unknown` | Validate the parsed JSON document once at startup. |

### `config-sections.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildGatesSection` | 16-31 | none | Build the master gate switches section. |
| `buildSkillFitSection` | 39-92 | `defaults: { fitAbove: number; maxSkills: number; maxCatalogChars: number; }` | Build the skill fit gate section. |
| `buildCleanFetchSection` | 99-114 | none | Build the clean fetch provider section. |
| `buildWebSearchSection` | 124-170 | none | Build the web search providers section. |
| `buildWebSearchSection.providerEntry` | 137-152 | none | Build the schema of one built-in provider entry. |

### `exposed.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `registerTools` | 33-79 | `ctx: PluginContext, gates: RegisterToolsDependencies` | Register the tools on `ctx.tools` and return the sync and dispose handles. |
| `registerTools.sync` | 45-64 | none | Register or remove tools so the registry matches the visibility switches. |
| `registerTools.dispose` | 67-76 | none | Remove every registered tool. |

### `guard.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `privateMarker` | 18-26 | `state: string, markers: readonly string[]` | Find the first private marker present in a state text. |

### `index.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `apply` | 73-351 | `ctx: PluginContext, applied?: unknown` | Mount the five gates, the embedded skill, the model route and the on-demand tools. |
| `apply.configOf` | 76-76 | none | Read the effective configuration, resolving live overrides each time. |
| `apply.syncTools` | 80-80 | none | Reconcile registered tools with the visibility switches; replaced on mount. |
| `apply.recordDecision` | 134-137 | `entry: Record<string, unknown>` | Audit recorder for a decision the caller owns, not a gate. |
| `apply.mount` | 170-201 | none | Register the read-only models route and return its disposer. |
| `apply.mount` | 226-226 | none | Register the guidance section and return its disposer. |
| `apply.listTools` | 245-245 | `agent?: AgentLike` | The tools are optional to this plugin. |
| `apply.mountTools` | 247-271 | `toolsCtx: PluginContext` | Mount the tools on an injected scope and return its disposer. |
| `apply.mountSkills` | 283-287 | `skillsCtx: PluginContext` | The embedded skill is optional to this plugin in the same way as the tool registry: without a skill service the gates and tools still mount, and the skill fit gate simply has no catalog to score. |
| `apply.mountWeb` | 301-344 | `webCtx: PluginContext` | The clean fetch provider is optional in the same way as the tools and the skill: without a web service the gates and tools still mount. |

### `injection-log.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `emptySummary` | 76-78 | none | Empty aggregate used when logging is off or nothing was recorded. |
| `readTail` | 87-100 | `file: string, maxBytes: number` | Read a bounded tail of one file. |
| `countOf` | 108-111 | `value: unknown` | Read a non-negative integer field with a default. |
| `cleanString` | 120-125 | `value: unknown, max: number` | Clip a string field without keeping control characters. |
| `rulesOf` | 133-145 | `value: unknown` | Read the raw rule id list. |
| `excerptTextOf` | 154-159 | `value: unknown, max: number` | Clip and flatten one excerpt without keeping control characters. |
| `excerptsOf` | 167-183 | `value: unknown` | Read the bounded excerpt list of one audit record. |
| `riskOf` | 195-217 | `explicit: unknown, removed: number, noted: number, sanitized: boolean, rules: readonly string[]` | Derive the risk grade when an older record lacks the explicit field. |
| `normalizeEvent` | 225-255 | `record: Record<string, unknown>` | Convert one raw audit line into a panel event. |
| `summarize` | 263-276 | `events: readonly InjectionLogEvent[]` | Compute aggregate counts over the loaded events. |
| `dayStems` | 285-293 | `now: number, windowDays: number` | Build the UTC date stems of the last windowDays days, newest first. |
| `readInjectionLog` | 302-366 | `dir: string, options: { enabled?: boolean; now?: number; page?: number } = {}` | Read and normalize recent injection decisions from the audit log directory. |

### `injection-prompt.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `promptOf` | 25-32 | `ctx: PluginContext` | Resolve the prompt service from an injected scope. |
| `registerInjectionGuidance` | 42-70 | `ctx: PluginContext, configOf: () => ConfigShape, logger?: Logger` | Register the external-content prompt section and return its disposer. |

### `judge.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `verdictKey` | 44-46 | `tool: string, model: string, hash: string` | Cache key of one judgement. |
| `readCachedVerdict` | 62-77 | `tool: string, model: string, hash: string, ttlMs: number` | Read a fresh cached verdict when the TTL allows reuse. |
| `rememberVerdict` | 89-103 | `tool: string, model: string, hash: string, answers: AnswerMap \| undefined, answeredAs: string \| undefined, ttlMs: number` | Store one answered verdict in the bounded cache. |
| `resetJudgeCache` | 106-108 | none | Clear the verdict cache (tests only). |
| `resolveKey` | 117-131 | `ctx: PluginContext, envName: string` | Resolve the provider key from the credential store, then the environment. |
| `createJudge` | 140-227 | `ctx: PluginContext, configOf: () => ConfigShape` | Create the judge closure for one plugin mount. |
| `createJudge.judge` | 142-225 | `tool: string, state: string, questions: Questions, signal?: AbortSignal, overrides: { model?: string } = {}` | Judge one state for one tool, recording the outcome. |

### `live.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isPlainObject` | 34-36 | `value: unknown` | Whether a value is a plain object whose keys can be merged. |
| `merge` | 45-53 | `base: unknown, live: unknown` | Merge the live value over the base section by section. |
| `liveConfig` | 63-87 | `ctx: PluginContext, ns: string, fallback: T` | Read the effective configuration, merging live settings over the fallback. |
| `resetLiveConfig` | 90-92 | none | Clear the cache (tests only). |

### `log.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `day` | 14-16 | none | Current UTC date as YYYY-MM-DD, the log file name stem. |
| `makeRecorder` | 25-38 | `dir: string, enabled: boolean` | Build a recorder that appends one entry to the daily JSONL file. |
| `makeRecorder.record` | 27-36 | `entry: Record<string, unknown>` | Append one entry to the daily JSONL file, never throwing into the turn. |
| `stateHash` | 46-48 | `state: string` | Hash one state text for the audit log. |
| `logDirOf` | 56-61 | `config: { log?: { dir?: unknown } }` | Where the audit log goes when the configuration leaves the directory empty. |

### `plain.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `plain` | 22-30 | `value: T` | Resolve every volatile reference inside a parsed configuration value. |

### `policy.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `pct` | 12-14 | `value: number` | Format a 0..1 probability as a percentage with one decimal. |
| `certaintyOf` | 22-32 | `answer: ProviderAnswer \| undefined` | Confidence of one answer, 0..1. |
| `lowConfidence` | 40-47 | `options: { certainty: number; askBelow: number; onLowConfidence: 'ask' \| 'allow' \| 'deny' \| 'log'; }` | Decision for a low-certainty answer. |
| `yesOf` | 55-57 | `answer: ProviderAnswer \| undefined` | Read a `noul` probability of "yes". |
| `choiceOf` | 66-69 | `answer: ProviderAnswer \| undefined, criterion: string` | Read a `choice` probability for one criterion. |
| `scoreOf` | 77-79 | `answer: ProviderAnswer \| undefined` | Read a `score` value, keeping the decimals the model returned. |
| `clamp` | 82-84 | `value: number` | Clamp a number to the 0..1 probability range. |

### `rate-limit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `admit` | 19-37 | `key: string, perMinute: number` | Admit one call, or refuse it when the per-minute ceiling is reached. |
| `resetWindows` | 40-42 | none | Clear the window table (tests only). |

### `route.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `send` | 75-82 | `res: HttpResponseLike, status: number, payload: unknown` | Send one JSON response without caching. |
| `trusted` | 85-98 | `req: HttpRequestLike` | Whether the request comes from the same origin as the host page. |
| `pageOf` | 106-110 | `value: string \| null` | Parse a 1-based page query value, defaulting to 1. |
| `defaultAuditPayload` | 118-129 | `serviceOf: ((name: string) => unknown) \| undefined` | Build the plugin audit payload for the active profile. |
| `endpointKey` | 132-134 | `config: ConfigShape` | Cache key for one provider configuration. |
| `knownIds` | 137-140 | `config: ConfigShape` | Adapter ids known without asking the provider. |
| `modelsPayload` | 143-197 | `options: { config: ConfigShape; secret: string \| undefined; version: string; }` | Query the provider and assemble the model list payload. |
| `createRouteHandler` | 205-283 | `deps: { configOf: () => ConfigShape; apiKey: () => Promise<string \| undefined>; version: string; serviceOf?: (name: string) => unknown; auditPayload?: () => unknown; }` | Build the route handler for the model list endpoint. |
| `createRouteHandler.handler` | 213-281 | `rawReq: unknown, rawRes: unknown` | Handle one HTTP request for the /systemone-tools prefix. |
| `resetRouteCache` | 286-288 | none | Clear the route cache (tests only). |

### `session.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `describeError` | 13-15 | `error: unknown` | Format an unknown thrown value as one message line. |
| `eventsOf` | 24-32 | `agent: AgentLike \| undefined, logger?: Logger` | Session events, bounded to the recent tail. |
| `finalAssistantText` | 41-52 | `events: readonly SessionEvent[], turn: number` | The last assistant text of one turn, raw. |
| `cwdOf` | 61-68 | `agent: AgentLike \| undefined, logger?: Logger` | Working directory of an agent session. |
| `isSubagent` | 82-92 | `agent: AgentLike \| undefined, logger?: Logger` | Whether an agent drives a subagent session. |

### `skill.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `registerSystemoneSkill` | 29-44 | `ctx: PluginContext, logger?: Logger` | Register the embedded skill on a context that carries `skills`. |

### `state.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isToolIncluded` | 44-52 | `name: string, includeTools: readonly string[] \| undefined, excludeTools: readonly string[] \| undefined` | Whether a tool output counts as evidence under the include/exclude lists. |
| `collect` | 63-100 | `events: readonly SessionEvent[], turn: number, includeTools: readonly string[] \| undefined, excludeTools: readonly string[] \| undefined` | Collect the tool calls, results and final assistant text of one turn. |
| `turnEvidence` | 115-154 | `options: { events: readonly SessionEvent[]; turn: number; budget: number; includeTools: readonly string[]; excludeTools?: readonly string[]; }` | Evidence of the current turn together with the previous turn's tool output. |
| `approvedPlanRequest` | 164-180 | `argumentsValue: unknown, command: string \| undefined, maxChars: number` | Build the request text for an approved plan. |
| `answerRequest` | 190-248 | `argumentsValue: unknown, resultText: string, maxChars: number` | Build the request text for an answer to `ask_user_question`. |
| `requestContext` | 263-307 | `options: { events: readonly SessionEvent[]; command?: string; maxChars?: number; }` | The human input that gives a command its scope. |
| `planReviewDismissed` | 323-349 | `options: { events: readonly SessionEvent[]; turn: number }` | Whether the current turn ended with a dismissed plan review. |
| `safeJSON` | 357-363 | `value: unknown` | Serialize tool arguments without throwing on circular values. |

### `tool-audit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `summarize` | 29-32 | `report: AuditReport` | Drop evidence rows from one report for a summary answer. |
| `canonical` | 40-46 | `target: string` | Canonicalize a path when it exists, keeping the resolved form otherwise. |
| `insideRoot` | 55-58 | `candidate: string, root: string` | Whether a candidate path stays inside one root directory. |
| `auditRoots` | 67-69 | `profileDir: string` | Roots a directory audit may read: the profile, the working directory and the temporary directory. |
| `buildAuditToolDefinition` | 77-160 | `deps: AuditToolDependencies` | Build the plugin audit tool definition. |

### `tool-decide.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildDecideToolDefinition` | 16-89 | `deps: Pick<ToolDependencies, 'configOf' \| 'judge' \| 'record'>` | Build the free consultation definition. |

### `tool-definitions.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildToolDefinitions` | 25-33 | `deps: ToolDependencies` | Build the eight tool definitions. |

### `tool-fit-tools.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildFitToolDefinitions` | 23-223 | `deps: Pick<ToolDependencies, 'configOf' \| 'judge' \| 'record' \| 'listTools' \| 'skillsOf'>` | Build the tool fit and skill fit definitions. |

### `tool-gates.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildGateToolDefinitions` | 22-185 | `deps: Pick<ToolDependencies, 'configOf' \| 'judge'>` | Build the command risk, conclusion check and injection scan definitions. |

### `tool-support.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `jsonSafe` | 35-48 | `value: unknown` | Recursively drop undefined fields so the result satisfies the JSON schema. |
| `round` | 51-53 | `value: number` | Round a number to three decimals for the wire. |
| `renderJson` | 56-58 | `_args: unknown, value: JsonValue` | Render a tool result value as pretty JSON text. |
| `agentOf` | 61-63 | `exec: { agent?: unknown }` | Cast the harness agent into the narrow structural view the tools use. |

### `tool-web-search.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `statusOf` | 83-89 | `deps: WebSearchConfigToolDependencies` | Read registry status without letting a disposed handle break the tool. |
| `refreshWebSearch` | 92-98 | `deps: WebSearchConfigToolDependencies` | Ask the live registry to reconcile after a write. |
| `contextOf` | 101-108 | `config: ConfigShape, deps: WebSearchConfigToolDependencies` | Read the effective configuration, overlay and settings for one action. |
| `adapterCatalog` | 111-120 | none | Build the adapter catalog with defaults an agent needs to configure one. |
| `mergeErrors` | 123-136 | `configErrors: readonly WebSearchConfigError[], registryErrors: readonly WebSearchConfigError[]` | Merge config, overlay and registry errors, removing exact duplicates. |
| `normalizedEntryOf` | 139-148 | `id: string, entry: WebSearchProviderEntryConfig` | Normalize one built entry in isolation for its response summary. |
| `summarizeEntry` | 160-184 | `id: string, raw: WebSearchProviderEntryConfig, normalized: NormalizedSearchProviderConfig \| undefined, deps: WebSearchConfigToolDependencies, status: WebSearchStatus` | Build the provider summary for one effective entry. |
| `listAction` | 187-206 | `config: ConfigShape, deps: WebSearchConfigToolDependencies` | Build the list response with providers, adapters, selection and errors. |
| `invalid` | 209-209 | `reason: string` | Build a validation failure response. |
| `unavailable` | 212-212 | `reason: string` | Build an unavailable response. |
| `overlayWriteFailure` | 215-217 | `error: unknown` | Build an error response for a failed overlay write without echoing its path. |
| `overlayReadProblem` | 220-223 | `context: ActionContext` | Return the first overlay read error, when the file could not be parsed. |
| `setAction` | 226-294 | `args: WebSearchConfigArgs, config: ConfigShape, deps: WebSearchConfigToolDependencies` | Handle action set: validate, persist overlay and settings, optionally select. |
| `removeAction` | 297-320 | `args: WebSearchConfigArgs, config: ConfigShape, deps: WebSearchConfigToolDependencies` | Handle action remove: drop one overlay-managed custom provider. |
| `selectAction` | 323-345 | `args: WebSearchConfigArgs, config: ConfigShape, deps: WebSearchConfigToolDependencies` | Handle action select: point web.searchProvider at one existing provider. |
| `buildWebSearchConfigToolDefinition` | 353-399 | `deps: WebSearchConfigToolDependencies` | Build the web search configuration tool definition. |
<!-- agents-index:end -->

<!-- folder-indexes:begin -->
## Folder indexes

- [src/adapters/AGENTS.md](adapters/AGENTS.md)
- [src/clean-fetch/AGENTS.md](clean-fetch/AGENTS.md)
- [src/client/AGENTS.md](client/AGENTS.md)
- [src/gates/AGENTS.md](gates/AGENTS.md)
- [src/plugin-audit/AGENTS.md](plugin-audit/AGENTS.md)
- [src/tools/AGENTS.md](tools/AGENTS.md)
- [src/web-search/AGENTS.md](web-search/AGENTS.md)
- [src/web-search/adapters/AGENTS.md](web-search/adapters/AGENTS.md)
<!-- folder-indexes:end -->
