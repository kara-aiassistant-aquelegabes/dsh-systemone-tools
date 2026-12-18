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
| `fail` | 61-63 | `path: string, expectation: string` | Fail with the full config path so a bad edit names the offending key. |
| `objectAt` | 66-72 | `record: UnknownRecord, key: string` | Read one nested object and fail when the key is missing or not an object. |
| `positiveInteger` | 75-81 | `record: UnknownRecord, key: string, path: string` | Require a positive integer at one nested config path. |
| `parseConfig` | 84-130 | `raw: unknown` | Validate the parsed JSON document once at startup. |

### `config-sections.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildGatesSection` | 14-29 | none | Build the master gate switches section. |
| `buildSkillFitSection` | 37-90 | `defaults: { fitAbove: number; maxSkills: number; maxCatalogChars: number; }` | Build the skill fit gate section. |

### `exposed.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `registerTools` | 29-75 | `ctx: PluginContext, gates: RegisterToolsDependencies` | Register the tools on `ctx.tools` and return the sync and dispose handles. |
| `registerTools.sync` | 41-60 | none | Register or remove tools so the registry matches the visibility switches. |
| `registerTools.dispose` | 63-72 | none | Remove every registered tool. |

### `guard.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `privateMarker` | 18-26 | `state: string, markers: readonly string[]` | Find the first private marker present in a state text. |

### `index.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `apply` | 65-203 | `ctx: PluginContext, applied?: unknown` | Mount the five gates, the embedded skill, the model route and the on-demand tools. |
| `apply.configOf` | 68-68 | none | Read the effective configuration, resolving live overrides each time. |
| `apply.syncTools` | 72-72 | none | Reconcile registered tools with the visibility switches; replaced on mount. |
| `apply.recordDecision` | 106-109 | `entry: Record<string, unknown>` | Audit recorder for a decision the caller owns, not a gate. |
| `apply.mount` | 137-144 | none | Register the read-only models route and return its disposer. |
| `apply.listTools` | 166-166 | `agent?: AgentLike` | The tools are optional to this plugin. |
| `apply.mountTools` | 168-180 | `toolsCtx: PluginContext` | Mount the tools on an injected scope and return its disposer. |
| `apply.mountSkills` | 192-196 | `skillsCtx: PluginContext` | The embedded skill is optional to this plugin in the same way as the tool registry: without a skill service the gates and tools still mount, and the skill fit gate simply has no catalog to score. |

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
| `send` | 66-73 | `res: HttpResponseLike, status: number, payload: unknown` | Send one JSON response without caching. |
| `trusted` | 76-89 | `req: HttpRequestLike` | Whether the request comes from the same origin as the host page. |
| `endpointKey` | 92-94 | `config: ConfigShape` | Cache key for one provider configuration. |
| `knownIds` | 97-100 | `config: ConfigShape` | Adapter ids known without asking the provider. |
| `modelsPayload` | 103-157 | `options: { config: ConfigShape; secret: string \| undefined; version: string; }` | Query the provider and assemble the model list payload. |
| `createRouteHandler` | 165-211 | `deps: { configOf: () => ConfigShape; apiKey: () => Promise<string \| undefined>; version: string; }` | Build the route handler for the model list endpoint. |
| `createRouteHandler.handler` | 171-209 | `rawReq: unknown, rawRes: unknown` | Handle one HTTP request for the /systemone-tools prefix. |
| `resetRouteCache` | 214-216 | none | Clear the route cache (tests only). |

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
| `registerSystemoneSkill` | 28-43 | `ctx: PluginContext, logger?: Logger` | Register the embedded skill on a context that carries `skills`. |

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

### `tool-decide.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildDecideToolDefinition` | 16-89 | `deps: Pick<ToolDependencies, 'configOf' \| 'judge' \| 'record'>` | Build the free consultation definition. |

### `tool-definitions.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildToolDefinitions` | 23-29 | `deps: ToolDependencies` | Build the six tool definitions. |

### `tool-fit-tools.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildFitToolDefinitions` | 23-223 | `deps: Pick<ToolDependencies, 'configOf' \| 'judge' \| 'record' \| 'listTools' \| 'skillsOf'>` | Build the tool fit and skill fit definitions. |

### `tool-gates.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildGateToolDefinitions` | 22-157 | `deps: Pick<ToolDependencies, 'configOf' \| 'judge'>` | Build the command risk, conclusion check and injection scan definitions. |

### `tool-support.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `jsonSafe` | 25-38 | `value: unknown` | Recursively drop undefined fields so the result satisfies the JSON schema. |
| `round` | 41-43 | `value: number` | Round a number to three decimals for the wire. |
| `renderJson` | 46-48 | `_args: unknown, value: JsonValue` | Render a tool result value as pretty JSON text. |
| `agentOf` | 51-53 | `exec: { agent?: unknown }` | Cast the harness agent into the narrow structural view the tools use. |
<!-- agents-index:end -->
