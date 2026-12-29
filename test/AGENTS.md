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
| `baseState` | 10-24 | none | Base config snapshot used by the page tests. |
| `setup` | 32-68 | `options: { fetchImpl?: FetchStub; bindT?: (key: string) => string; t?: (key: string) => string; mutate?: (ops: unknown[], revision: number \| undefined) => unknown; } = {}` | Wire the loaded client with appliers and a render helper. |
| `setup.render` | 49-66 | `props: RenderOptions = {}` | Render the page with the given form options. |
| `walk` | 76-88 | `node: unknown, visit: (node: TestNode) => void` | Visit every rendered node depth-first. |
| `findAll` | 97-103 | `root: unknown, predicate: (node: TestNode) => boolean` | Find every rendered node matching a predicate. |
| `settle` | 106-108 | none | Wait one turn of the event loop so fetch promises settle. |
| `fieldKeys` | 116-120 | `root: unknown` | Read the `data-field` keys of the rendered tree in order. |
| `nativeInput` | 130-132 | `root: unknown, natives: NativeStubs, id: string` | Find one native Input stub by id. |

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
| `placeholders` | 90-91 | `value: unknown` | Collect placeholders of a localized string. |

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
| `metaAt` | 57-63 | `fieldPath: readonly string[]` | Resolve one field path to the schema node metadata. |
| `walkFolder` | 82-101 | `dir: string` | Walk one folder collecting TypeScript and JavaScript sources. |

### `client-switches.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `mutate` | 11-14 | `ops: unknown[], revision: number \| undefined` | Record one form mutation for later assertions. |
| `byLabel` | 43-43 | `label: string` | Find one switch by its accessible label. |
| `mutate` | 164-167 | `ops: unknown[], revision: number \| undefined` | Record one form mutation for later assertions. |
| `mutate` | 252-252 | none | Reject the form mutation to exercise the failure path. |

### `fake-skills.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createFakeSkills` | 12-35 | `catalog: FakeSkill[] = []` | Build a fake DSH skill registry service for one test context. |

### `harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `startFake` | 29-62 | none | A fake decision endpoint answering the probability set a case declared. |
| `createFakeContext` | 69-160 | none | Create a fresh plugin context double. |
| `createFakeContext.runner` | 142-142 | none | Run the disposer returned by the effect callback. |
| `chainHandlers` | 168-185 | `list: Handler[]` | Chain waterfall hook listeners in registration order for the fake context. |
| `chainHandlers.dispatch` | 172-182 | `position: number` | Run one listener and hand the continuation to the next listener. |
| `applyPlugin` | 193-195 | `ctx: FakeContext, config: unknown` | Apply the plugin to a fake context. |
| `fakeAgent` | 204-214 | `events: unknown[], header: Record<string, unknown> = {}` | Build an agent double around a fixed event list. |
| `allow` | 217-217 | none | Continuation callback that lets the action through. |
| `preHook` | 227-238 | `hookCtx: FakeContext, agent: FakeAgent \| undefined, command: string` | Run the pre-execute hook for one bash command. |
| `postHook` | 248-259 | `hookCtx: FakeContext, agent: FakeAgent, id: string` | Run the post-execute hook for one web_fetch result. |
| `turnHook` | 269-274 | `hookCtx: FakeContext, agent: FakeAgent, turn: number` | Run the turn-stopping hook and return the number of steered messages. |
| `preStepHook` | 286-308 | `hookCtx: FakeContext, agent: FakeAgent, messages: unknown[], turn = 1, step = 1` | Run the pre-step hook with the given messages. |
| `preStepHook.next` | 296-296 | none | Continue the pre-step chain with the claimed messages. |
| `conclusionEvents` | 316-328 | `turn: number` | Build one tool call, its result and a closing assistant message. |
| `runCase` | 336-381 | `ctx: FakeContext, testCase: TestCase` | Execute one JSONL case against the mounted context. |
| `check` | 390-399 | `observed: Record<string, unknown>, expected: Record<string, unknown> \| undefined` | Compare observed values with expected values by JSON equality. |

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

### `selftest-web-search-exa.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fakeResponse` | 38-50 | `status: number, body: string` | Build one fake response from a body text and status. |
| `fakeFetchOf` | 53-65 | `responder: (call: CapturedCall, callNumber: number) => FakeResponseLike` | Wrap a responder in a fetch function that records every call. |
| `fakeFetchOf.fetchFn` | 59-63 | `input, init` | Record one call and answer it through the responder. |
| `testKeyResolver` | 68-70 | `envName: string` | Resolve the test key only for the default credential reference. |
| `emptyKeyResolver` | 73-75 | none | Resolve no key at all, for the missing-key checks. |
| `makeProvider` | 78-88 | `overrides: Partial<WebSearchExaConfig>, fetchFn: FetchFn, resolveKey: (envName: string) => Promise<string \| undefined> = testKeyResolver` | Build a provider with the test key unless a resolver override is given. |
| `searchError` | 91-98 | `provider: ExaSearchProvider, query: string, signal?: AbortSignal` | Run one search expecting rejection and return the error message. |
| `sentBody` | 101-103 | `call: CapturedCall` | Parse the JSON body captured from one outgoing call. |
| `runWebSearchExaChecks` | 106-249 | `env: Pick<SelftestEnv, 'failures'>` | Run the Exa web search checks. |
| `runWebSearchExaChecks.check` | 109-111 | `name: string, condition: boolean, detail = ''` | Record one failed assertion. |
| `runWebSearchExaChecks.slowFetch` | 230-234 | `_input, init` | A slow upstream is cut by the configured timeout. |
<!-- agents-index:end -->
