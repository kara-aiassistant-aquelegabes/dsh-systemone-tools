# test

<!-- agents-index:begin -->
## Index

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
| `sameDeps` | 149-153 | `a: unknown, b: unknown` | Compare two dependency lists for hook caching. |
| `createHarness` | 160-229 | none | Build a React stub with hook state and a render entry. |
| `createHarness.set` | 176-179 | `next: T \| ((prev: T) => T)` | Store the next state value or apply a functional update. |
| `createHarness.render` | 217-220 | `component: (props: P) => unknown, props: P` | Render a component with a fresh hook cursor. |
| `createHarness.reset` | 223-226 | none | Clear hook storage between renders of a component. |
| `createNativeStubs` | 236-259 | none | Build the native primitive stubs. |
| `createNativeStubs.SegmentedTabs` | 239-241 | none | Stub for the native SegmentedTabs atom. |
| `createNativeStubs.Menu` | 243-245 | none | Stub for the native Menu atom. |
| `createNativeStubs.Input` | 247-249 | none | Stub for the native Input atom. |
| `createNativeStubs.Button` | 251-253 | none | Stub for the native Button atom. |
| `createNativeStubs.Switch` | 255-257 | none | Stub for the native Switch atom. |
| `loadClient` | 267-299 | `options: { fetchImpl?: FetchStub } = {}` | Execute dist/client.js and return its registration and exports. |
| `loadClient.restore` | 295-297 | none | Restore the global fetch after one test. |
| `applyClient` | 308-350 | `module: ClientModule, boundT: (key: string) => string = (key) => key` | Apply the client module to a context double and record registrations. |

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
| `createFakeContext` | 69-135 | none | Create a fresh plugin context double. |
| `chainHandlers` | 143-160 | `list: Handler[]` | Chain waterfall hook listeners in registration order for the fake context. |
| `chainHandlers.dispatch` | 147-157 | `position: number` | Run one listener and hand the continuation to the next listener. |
| `applyPlugin` | 168-170 | `ctx: FakeContext, config: unknown` | Apply the plugin to a fake context. |
| `fakeAgent` | 179-189 | `events: unknown[], header: Record<string, unknown> = {}` | Build an agent double around a fixed event list. |
| `allow` | 192-192 | none | Continuation callback that lets the action through. |
| `preHook` | 202-213 | `hookCtx: FakeContext, agent: FakeAgent \| undefined, command: string` | Run the pre-execute hook for one bash command. |
| `postHook` | 223-234 | `hookCtx: FakeContext, agent: FakeAgent, id: string` | Run the post-execute hook for one web_fetch result. |
| `turnHook` | 244-249 | `hookCtx: FakeContext, agent: FakeAgent, turn: number` | Run the turn-stopping hook and return the number of steered messages. |
| `preStepHook` | 261-283 | `hookCtx: FakeContext, agent: FakeAgent, messages: unknown[], turn = 1, step = 1` | Run the pre-step hook with the given messages. |
| `preStepHook.next` | 271-271 | none | Continue the pre-step chain with the claimed messages. |
| `conclusionEvents` | 291-303 | `turn: number` | Build one tool call, its result and a closing assistant message. |
| `runCase` | 311-356 | `ctx: FakeContext, testCase: TestCase` | Execute one JSONL case against the mounted context. |
| `check` | 365-374 | `observed: Record<string, unknown>, expected: Record<string, unknown> \| undefined` | Compare observed values with expected values by JSON equality. |

### `route-tools.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `callRoute` | 13-35 | `handler: (req: unknown, res: unknown) => Promise<void>, pathname: string` | Drive the route handler with request and response doubles. |
| `extractFake` | 43-71 | `text: string` | Pull the JSON object that follows `#fake:` out of a state, brace-balanced. |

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
