# test

<!-- agents-index:begin -->
## Index

### `client-activity-fixtures.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `activityPayload` | 9-89 | none | Build one route payload with three events and excerpts on the flagged rows. |
| `emptyPayload` | 97-106 | `enabled: boolean` | Build one empty route payload. |
| `pagedPayload` | 114-140 | `page: number` | Build one paginated route payload for a given page. |
| `buttonByText` | 150-154 | `tree: TestNode, button: unknown, label: string` | Find one native Button by its visible label. |
| `refreshButton` | 163-170 | `tree: TestNode, button: unknown` | Find the icon-only refresh action in a tree. |

### `client-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `baseState` | 10-25 | none | Base config snapshot used by the page tests. |
| `setup` | 33-69 | `options: { fetchImpl?: FetchStub; bindT?: (key: string) => string; t?: (key: string) => string; mutate?: (ops: unknown[], revision: number \| undefined) => unknown; } = {}` | Wire the loaded client with appliers and a render helper. |
| `setup.render` | 50-67 | `props: RenderOptions = {}` | Render the page with the given form options. |
| `walk` | 77-89 | `node: unknown, visit: (node: TestNode) => void` | Visit every rendered node depth-first. |
| `findAll` | 98-104 | `root: unknown, predicate: (node: TestNode) => boolean` | Find every rendered node matching a predicate. |
| `settle` | 107-109 | none | Wait one turn of the event loop so fetch promises settle. |
| `fieldKeys` | 117-121 | `root: unknown` | Read the `data-field` keys of the rendered tree in order. |
| `nativeInput` | 131-133 | `root: unknown, natives: NativeStubs, id: string` | Find one native Input stub by id. |

### `client-model.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `t` | 223-223 | `key: string` | Translate a key by echoing it with a test prefix-free form. |

### `client-plugin-audit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `auditPayload` | 9-43 | none | Audit route payload with one red and one review plugin. |
| `routedFetch` | 46-51 | `input: unknown` | Fetch stub answering the models route and the audit route by URL. |
| `textOf` | 54-60 | `root: unknown` | Read the joined text of every descendant of one node. |
| `panelComponent` | 68-71 | `client: ReturnType<typeof setup>` | Render the audit panel component directly, as the activity tests do. |
| `renderPanel` | 74-81 | `client: ReturnType<typeof setup>` | Render the audit panel twice so its fetch effect settles into state. |

### `client-registration.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `placeholders` | 96-97 | `value: unknown` | Collect placeholders of a localized string. |

### `client-runtime.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `sameDeps` | 153-157 | `a: unknown, b: unknown` | Compare two dependency lists for hook caching. |
| `createHarness` | 164-233 | none | Build a React stub with hook state and a render entry. |
| `createHarness.set` | 180-183 | `next: T \| ((prev: T) => T)` | Store the next state value or apply a functional update. |
| `createHarness.render` | 221-224 | `component: (props: P) => unknown, props: P` | Render a component with a fresh hook cursor. |
| `createHarness.reset` | 227-230 | none | Clear hook storage between renders of a component. |
| `createNativeStubs` | 240-275 | none | Build the native primitive stubs. |
| `createNativeStubs.SegmentedTabs` | 243-245 | none | Stub for the native SegmentedTabs atom. |
| `createNativeStubs.Menu` | 247-249 | none | Stub for the native Menu atom. |
| `createNativeStubs.Input` | 251-253 | none | Stub for the native Input atom. |
| `createNativeStubs.Button` | 255-257 | none | Stub for the native Button atom. |
| `createNativeStubs.Tooltip` | 259-261 | none | Stub for the native Tooltip atom. |
| `createNativeStubs.IconRefreshOutlineRegular` | 263-265 | none | Stub for the native refresh icon. |
| `createNativeStubs.Switch` | 267-269 | none | Stub for the native Switch atom. |
| `createNativeStubs.Tag` | 271-273 | none | Stub for the native Tag atom. |
| `loadClient` | 283-315 | `options: { fetchImpl?: FetchStub } = {}` | Execute dist/client.js and return its registration and exports. |
| `loadClient.restore` | 311-313 | none | Restore the global fetch after one test. |
| `applyClient` | 324-366 | `module: ClientModule, boundT: (key: string) => string = (key) => key` | Apply the client module to a context double and record registrations. |

### `client-source.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `clientSource` | 12-20 | none | Concatenated hand-written client source files. |
| `assertNoAny` | 23-25 | `file: string, text: string` | Reject TypeScript `any` annotations in a source file. |
| `metaAt` | 58-64 | `fieldPath: readonly string[]` | Resolve one field path to the schema node metadata. |
| `walkFolder` | 83-102 | `dir: string` | Walk one folder collecting TypeScript and JavaScript sources. |

### `client-switches.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `mutate` | 11-14 | `ops: unknown[], revision: number \| undefined` | Record one form mutation for later assertions. |
| `byLabel` | 44-44 | `label: string` | Find one switch by its accessible label. |
| `mutate` | 174-177 | `ops: unknown[], revision: number \| undefined` | Record one form mutation for later assertions. |
| `mutate` | 268-268 | none | Reject the form mutation to exercise the failure path. |

### `client-web-search.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `mutate` | 18-21 | `ops: unknown[], revision: number \| undefined` | Record one form mutation for later assertions. |

### `fake-skills.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createFakeSkills` | 12-35 | `catalog: FakeSkill[] = []` | Build a fake DSH skill registry service for one test context. |

### `harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `startFake` | 29-62 | none | A fake decision endpoint answering the probability set a case declared. |
| `createFakeContext` | 69-158 | none | Create a fresh plugin context double. |
| `createFakeContext.runner` | 140-140 | none | Run the disposer returned by the effect callback. |
| `chainHandlers` | 166-183 | `list: Handler[]` | Chain waterfall hook listeners in registration order for the fake context. |
| `chainHandlers.dispatch` | 170-180 | `position: number` | Run one listener and hand the continuation to the next listener. |
| `applyPlugin` | 191-193 | `ctx: FakeContext, config: unknown` | Apply the plugin to a fake context. |
| `fakeAgent` | 202-212 | `events: unknown[], header: Record<string, unknown> = {}` | Build an agent double around a fixed event list. |
| `allow` | 215-215 | none | Continuation callback that lets the action through. |
| `preHook` | 225-236 | `hookCtx: FakeContext, agent: FakeAgent \| undefined, command: string` | Run the pre-execute hook for one bash command. |
| `postHook` | 246-257 | `hookCtx: FakeContext, agent: FakeAgent, id: string` | Run the post-execute hook for one web_fetch result. |
| `turnHook` | 267-272 | `hookCtx: FakeContext, agent: FakeAgent, turn: number` | Run the turn-stopping hook and return the number of steered messages. |
| `preStepHook` | 284-306 | `hookCtx: FakeContext, agent: FakeAgent, messages: unknown[], turn = 1, step = 1` | Run the pre-step hook with the given messages. |
| `preStepHook.next` | 294-294 | none | Continue the pre-step chain with the claimed messages. |
| `conclusionEvents` | 314-326 | `turn: number` | Build one tool call, its result and a closing assistant message. |
| `runCase` | 334-379 | `ctx: FakeContext, testCase: TestCase` | Execute one JSONL case against the mounted context. |
| `check` | 388-397 | `observed: Record<string, unknown>, expected: Record<string, unknown> \| undefined` | Compare observed values with expected values by JSON equality. |

### `route-tools.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `callRoute` | 13-36 | `handler: (req: unknown, res: unknown) => Promise<void>, pathname: string, method = 'GET'` | Drive the route handler with request and response doubles. |
| `extractFake` | 44-72 | `text: string` | Pull the JSON object that follows `#fake:` out of a state, brace-balanced. |

### `selftest-bash.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runBashChecks` | 19-173 | `env: SelftestEnv` | Run the shell risk gate and privacy checks. |

### `selftest-clean-fetch-sites.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fakeResponse` | 26-40 | `status: number, body: string, headers: Record<string, string>` | Build one fake response from a body text and headers. |
| `fakeFetchOf` | 43-54 | `responder: (url: string, call: number) => FakeResponseLike` | Wrap a responder in a fetch function that counts its calls. |
| `fakeFetchOf.fetchFn` | 49-52 | `input` | Count one call and answer it through the responder. |
| `runCleanFetchSiteChecks` | 139-238 | `env: Pick<SelftestEnv, 'failures'>` | Run the wider-sites clean fetch checks. |
| `runCleanFetchSiteChecks.check` | 142-144 | `name: string, condition: boolean, detail = ''` | Record one failed assertion. |

### `selftest-clean-fetch.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fakeResponse` | 31-45 | `status: number, body: string \| Uint8Array, headers: Record<string, string>` | Build one fake response from a body text and headers. |
| `fakeFetchOf` | 48-56 | `responder: (url: string, call: number) => FakeResponseLike` | Wrap a responder in a fetch function that counts its calls. |
| `fakeFetchOf.fetchFn` | 51-54 | `input` | Count one call and answer it through the responder. |
| `runCleanFetchChecks` | 86-342 | `env: Pick<SelftestEnv, 'failures'>` | Run the clean fetch checks. |
| `runCleanFetchChecks.check` | 89-91 | `name: string, condition: boolean, detail = ''` | Record one failed assertion. |
| `runCleanFetchChecks.slowFetch` | 272-276 | `_input, init` | The timeout aborts a slow fetch. |
| `runCleanFetchChecks.streamFetch` | 292-318 | none | Answer with a chunked reader body that refuses buffering. |

### `selftest-conclusion.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `planReviewEvents` | 39-47 | `turn: number, callId: string, text: string, isError = false` | Build the tool call and result events of one exit_plan_mode call. |
| `runConclusionChecks` | 54-317 | `env: SelftestEnv` | Run the conclusion, evidence and request-context checks. |

### `selftest-gates.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runGateMasterChecks` | 25-179 | `env: SelftestEnv` | Run the master gate switch checks. |

### `selftest-injection-log.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `writeLog` | 22-24 | `dir: string, stem: string, lines: string[]` | Write one JSONL file in a temporary log directory. |
| `runInjectionLogChecks` | 31-319 | `env: Pick<SelftestEnv, 'failures'>` | Run the activity log reader and route checks. |
| `runInjectionLogChecks.check` | 35-37 | `name: string, condition: boolean, detail: string` | Record one failed assertion. |

### `selftest-injection-module.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runInjectionModuleChecks` | 34-186 | `env: Pick<SelftestEnv, 'failures'>` | Run deterministic injection module checks. |
| `runInjectionModuleChecks.check` | 37-39 | `name: string, condition: boolean, detail: string` | Record one failed module assertion. |
| `runInjectionModuleChecks.ids` | 41-41 | `findings: readonly { ruleId: string }[]` | Rule ids of a finding list. |

### `selftest-injection.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runPost` | 29-38 | `ctx: FakeContext, exec: Record<string, unknown>, result: Record<string, unknown>, next: () => Promise<unknown> = async () => ({ kind: 'accept' })` | Run one post-execute call through the fake handler chain. |
| `webExec` | 46-53 | `id: string` | Build a web_fetch tool call payload. |
| `textResult` | 62-64 | `text: string, extra: unknown[] = []` | Build a text tool result. |
| `contentText` | 72-81 | `decision: PostDecision` | Read the concatenated text of a post-execute content array. |
| `runInjectionChecks` | 88-351 | `env: SelftestEnv` | Run injection gate, tool, prompt and audit checks. |
| `runInjectionChecks.check` | 92-94 | `name: string, condition: boolean, detail: string` | Record one failed gate assertion. |
| `runInjectionChecks.fresh` | 96-111 | `extra: Record<string, unknown> = {}` | Fresh plugin context bound to the fake provider and log directory. |
| `runInjectionChecks.errorNext` | 225-225 | none | Continuation that allows the hook unchanged. |

### `selftest-live.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runLiveChecks` | 16-97 | `env: SelftestEnv` | Run the live switch, circuit breaker and log checks. |
| `runLiveChecks.syncSwitch` | 39-42 | none | Apply a live settings value and fire the volatile update hook. |

### `selftest-plugin-audit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `writeFixture` | 25-29 | `root: string, relative: string, content: string` | Write one fixture file, creating parent folders as needed. |
| `pluginDir` | 32-37 | `root: string, name: string, files: Record<string, string>` | Create one synthetic plugin directory with the given files. |
| `runPluginAuditChecks` | 44-387 | `env: Pick<SelftestEnv, 'failures'>` | Run the plugin audit checks. |
| `runPluginAuditChecks.check` | 47-49 | `name: string, condition: boolean, detail = ''` | Record one failed assertion. |
| `runPluginAuditChecks.serviceOf` | 341-342 | `name: string` | The tool audits a directory and can summarize without evidence rows. |
| `runPluginAuditChecks.leakService` | 360-361 | `name: string` | Tool and route payload errors hide the absolute profile directory. |

### `selftest-route.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runRouteChecks` | 22-207 | `env: SelftestEnv` | Run the route, rate-limit and consultation checks. |

### `selftest-settings.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runSettingsChecks` | 23-265 | `env: SelftestEnv` | Run the partial settings, gate switch and subagent checks. |
| `runSettingsChecks.baseConfig` | 26-27 | none | Fresh configuration bound to the fake provider and log directory. |

### `selftest-skill-fit-module.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runSkillFitModuleChecks` | 12-131 | `env: SelftestEnv` | Run the skill fit module checks. |

### `selftest-skill-fit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fitHuman` | 27-34 | `text: string` | Build one claimed human message for the pre-step hook. |
| `messageText` | 42-46 | `message: PreStepMessage \| undefined` | Extract the text of the first content block of a message. |
| `runSkillFitChecks` | 53-366 | `env: SelftestEnv` | Run the skill fit module, gate, tool, registration and rate limit checks. |

### `selftest-tool-fit-module.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runToolFitModuleChecks` | 12-120 | `env: SelftestEnv` | Run the tool fit module checks. |

### `selftest-tool-fit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fitHuman` | 26-33 | `text: string` | Build one claimed human message for the pre-step hook. |
| `messageText` | 41-45 | `message: PreStepMessage \| undefined` | Extract the text of the first content block of a message. |
| `runToolFitChecks` | 52-336 | `env: SelftestEnv` | Run the tool fit module, gate and tool checks. |

### `selftest-web-search-extra.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fakeResponse` | 29-40 | `status: number, body: unknown` | Build one fake response from text, bytes or a JSON value. |
| `failureOf` | 43-50 | `action: () => unknown` | Return the error message of a failed action, or an empty string. |
| `fakeWeb` | 53-78 | `failDispose = false` | Build one mutable fake web search service. |
| `configWith` | 81-83 | `entries: Record<string, unknown>` | Wrap raw provider entries into a configuration section. |
| `enabledEntry` | 86-95 | `kind: 'tavily' \| 'exa', overrides: Record<string, unknown> = {}` | Build one enabled provider entry for a kind. |
| `runWebSearchExtraChecks` | 102-391 | `env: Pick<SelftestEnv, 'failures'>` | Run the transport and registry checks. |
| `runWebSearchExtraChecks.check` | 105-107 | `name: string, condition: boolean, detail = ''` | Record one failed assertion. |
| `runWebSearchExtraChecks.baseOptions` | 114-122 | `fetchFn: SearchFetchFn` | Build the common transport options for one fake fetch. |
| `runWebSearchExtraChecks.successFetch` | 126-130 | `input, init` | Capture the request and answer a small JSON object. |
| `runWebSearchExtraChecks.errorFetch` | 141-151 | none | Answer an error status with a marked body. |
| `runWebSearchExtraChecks.invalidJsonFetch` | 160-163 | none | Answer one invalid JSON body. |
| `runWebSearchExtraChecks.oversizedFetch` | 168-171 | none | Answer one body above the byte cap. |
| `runWebSearchExtraChecks.streamFetch` | 178-205 | none | Answer a chunked reader body that refuses buffering. |
| `runWebSearchExtraChecks.slowFetch` | 212-217 | `_input, init` | Hang until the request signal aborts. |
| `runWebSearchExtraChecks.abortedFetch` | 222-225 | none | Count calls for an already-aborted request. |
| `runWebSearchExtraChecks.abortDuringFetch` | 233-238 | `_input, init` | Hang until the caller aborts the request. |
| `runWebSearchExtraChecks.networkFetch` | 245-248 | none | Fail as a network error carrying secret markers. |
| `runWebSearchExtraChecks.noOverlay` | 289-289 | none | Point registry tests at an overlay path that never exists. |

### `selftest-web-search-settings.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ClassSettingsService.constructor` | 38-41 | `inner: FakeSettings` | Wrap one fake settings service in a class instance. |
| `ClassSettingsService.describe` | 44-46 | `options: { redactSecrets: boolean }` | Delegate namespace description to the wrapped service. |
| `ClassSettingsService.mutate` | 49-52 | `ns: string, ops: readonly SettingsPathOp[], expectedRevision?: number` | Delegate one namespace mutation to the wrapped service. |
| `installSearchWeb` | 56-68 | `ctx: FakeContext` | Attach search provider registration to a fresh fake context. |
| `applyOps` | 71-89 | `target: Record<string, unknown>, ops: readonly SettingsPathOp[]` | Apply path operations to a plain settings value tree. |
| `createFakeSettings` | 92-117 | `initial: Record<string, Record<string, unknown>>, options: { writable?: boolean } = {}` | Build an in-memory settings service with revisions and recorded mutation calls. |
| `runTool` | 120-123 | `tool: FakeTool \| undefined, args: Record<string, unknown>` | Execute one tool call through the fake tool definition. |
| `mountToolContext` | 135-147 | `settings: FakeSettings \| undefined, options: { file?: string; config?: Record<string, unknown> } = {}` | Mount the plugin with a fake web, optional fake settings and a temp overlay file. |
| `cleanupToolContext` | 150-153 | `mounted: MountedToolContext` | Dispose one mounted context and remove its temp overlay directory. |
| `runWebSearchSettingsChecks` | 160-269 | `env: Pick<SelftestEnv, 'failures'>` | Run the web search registry and settings integration checks. |
| `runWebSearchSettingsChecks.check` | 163-165 | `name: string, condition: boolean, detail = ''` | Record one failed assertion. |

### `selftest-web-search-tool.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `providerFrom` | 26-29 | `result: Record<string, unknown>, id: string` | Find one provider summary in a list payload. |
| `valueOf` | 32-34 | `op: SettingsPathOp \| undefined` | Read the value of one recorded set operation. |
| `runWebSearchToolChecks` | 41-150 | `env: Pick<SelftestEnv, 'failures'>` | Run the web search configuration tool checks. |
| `runWebSearchToolChecks.check` | 44-46 | `name: string, condition: boolean, detail = ''` | Record one failed assertion. |

### `selftest-web-search.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fakeResponse` | 31-42 | `status: number, body: unknown, headers: Record<string, string> = {}` | Build one fake search response from a JSON value, string or bytes. |
| `scriptedFetch` | 45-57 | `responder: (call: FetchCall, index: number) => SearchFetchResponseLike` | Wrap a responder in a fetch function that records every call. |
| `scriptedFetch.fetchFn` | 51-55 | `input, init` | Record one call and answer it through the responder. |
| `keysOf` | 60-68 | `read: () => string \| undefined` | Build a key resolver that records every requested environment variable name. |
| `keysOf.resolveKey` | 63-66 | `name` | Record the env name and return the current key. |
| `providerOf` | 71-88 | `kind: 'tavily' \| 'exa', entry: Record<string, unknown>, fetchFn: SearchFetchFn, readKey: () => string \| undefined` | Build one configured provider over a mutable live entry. |
| `jsonBodyOf` | 91-96 | `call: FetchCall \| undefined` | Read the parsed JSON object of one captured request body. |
| `bodyEquals` | 99-101 | `call: FetchCall \| undefined, expected: unknown` | Whether one captured request body equals the expected JSON value. |
| `failureOf` | 104-111 | `action: () => unknown` | Return the error message of a synchronous or asynchronous failure, or an empty string. |
| `enabledEntry` | 114-123 | `kind: 'tavily' \| 'exa', overrides: Record<string, unknown> = {}` | Build one enabled provider entry for a kind. |
| `runWebSearchChecks` | 135-367 | `env: Pick<SelftestEnv, 'failures'>` | Run the web search checks. |
| `runWebSearchChecks.check` | 138-140 | `name: string, condition: boolean, detail = ''` | Record one failed assertion. |
| `runWebSearchChecks.networkFetch` | 345-347 | none | Fail the fetch with an error that carries every secret marker. |
| `runWebSearchChecks.slowFetch` | 352-357 | `_input, init` | Answer a slow request only by rejecting when the request signal aborts. |
<!-- agents-index:end -->
