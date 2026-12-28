# test

<!-- agents-index:begin -->
## Index

### `client-activity.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `activityPayload` | 10-74 | none | Build one route payload with three events. |

### `client-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `baseState` | 10-23 | none | Base config snapshot used by the page tests. |
| `setup` | 31-67 | `options: { fetchImpl?: FetchStub; bindT?: (key: string) => string; t?: (key: string) => string; mutate?: (ops: unknown[], revision: number \| undefined) => unknown; } = {}` | Wire the loaded client with appliers and a render helper. |
| `setup.render` | 48-65 | `props: RenderOptions = {}` | Render the page with the given form options. |
| `walk` | 75-87 | `node: unknown, visit: (node: TestNode) => void` | Visit every rendered node depth-first. |
| `findAll` | 96-102 | `root: unknown, predicate: (node: TestNode) => boolean` | Find every rendered node matching a predicate. |
| `settle` | 105-107 | none | Wait one turn of the event loop so fetch promises settle. |
| `fieldKeys` | 115-119 | `root: unknown` | Read the `data-field` keys of the rendered tree in order. |
| `nativeInput` | 129-131 | `root: unknown, natives: NativeStubs, id: string` | Find one native Input stub by id. |

### `client-model.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `t` | 223-223 | `key: string` | Translate a key by echoing it with a test prefix-free form. |

### `client-registration.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `placeholders` | 90-91 | `value: unknown` | Collect placeholders of a localized string. |

### `client-runtime.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `sameDeps` | 151-155 | `a: unknown, b: unknown` | Compare two dependency lists for hook caching. |
| `createHarness` | 162-231 | none | Build a React stub with hook state and a render entry. |
| `createHarness.set` | 178-181 | `next: T \| ((prev: T) => T)` | Store the next state value or apply a functional update. |
| `createHarness.render` | 219-222 | `component: (props: P) => unknown, props: P` | Render a component with a fresh hook cursor. |
| `createHarness.reset` | 225-228 | none | Clear hook storage between renders of a component. |
| `createNativeStubs` | 238-265 | none | Build the native primitive stubs. |
| `createNativeStubs.SegmentedTabs` | 241-243 | none | Stub for the native SegmentedTabs atom. |
| `createNativeStubs.Menu` | 245-247 | none | Stub for the native Menu atom. |
| `createNativeStubs.Input` | 249-251 | none | Stub for the native Input atom. |
| `createNativeStubs.Button` | 253-255 | none | Stub for the native Button atom. |
| `createNativeStubs.Switch` | 257-259 | none | Stub for the native Switch atom. |
| `createNativeStubs.Tag` | 261-263 | none | Stub for the native Tag atom. |
| `loadClient` | 273-305 | `options: { fetchImpl?: FetchStub } = {}` | Execute dist/client.js and return its registration and exports. |
| `loadClient.restore` | 301-303 | none | Restore the global fetch after one test. |
| `applyClient` | 314-356 | `module: ClientModule, boundT: (key: string) => string = (key) => key` | Apply the client module to a context double and record registrations. |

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
| `mutate` | 153-156 | `ops: unknown[], revision: number \| undefined` | Record one form mutation for later assertions. |
| `mutate` | 232-232 | none | Reject the form mutation to exercise the failure path. |

### `fake-skills.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createFakeSkills` | 12-35 | `catalog: FakeSkill[] = []` | Build a fake DSH skill registry service for one test context. |

### `harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `startFake` | 29-62 | none | A fake decision endpoint answering the probability set a case declared. |
| `createFakeContext` | 69-158 | none | Create a fresh plugin context double. |
| `createFakeContext.runner` | 138-140 | none | Run the disposer returned by the effect callback. |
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
| `runInjectionLogChecks` | 31-195 | `env: Pick<SelftestEnv, 'failures'>` | Run the activity log reader and route checks. |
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
| `runInjectionChecks` | 88-319 | `env: SelftestEnv` | Run injection gate, tool, prompt and audit checks. |
| `runInjectionChecks.check` | 92-94 | `name: string, condition: boolean, detail: string` | Record one failed gate assertion. |
| `runInjectionChecks.fresh` | 96-111 | `extra: Record<string, unknown> = {}` | Fresh plugin context bound to the fake provider and log directory. |
| `runInjectionChecks.errorNext` | 222-222 | none | Continuation that allows the hook unchanged. |

### `selftest-live.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runLiveChecks` | 16-97 | `env: SelftestEnv` | Run the live switch, circuit breaker and log checks. |
| `runLiveChecks.syncSwitch` | 39-42 | none | Apply a live settings value and fire the volatile update hook. |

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
<!-- agents-index:end -->
