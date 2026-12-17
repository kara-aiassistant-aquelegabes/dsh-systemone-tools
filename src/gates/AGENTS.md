# gates

<!-- agents-index:begin -->
## Index

### `bash-risk.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `mountBashRiskGate` | 21-79 | `ctx: PluginContext, deps: { configOf: () => ConfigShape; judge: JudgeFn }` | Mount the shell risk gate listener on one plugin context. |

### `conclusion.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `corrective` | 29-40 | `text: string` | Build the corrective user message the loop consumes at its next step. |
| `prune` | 43-49 | none | Keep the per-session maps bounded. |
| `mountConclusionGate` | 57-125 | `ctx: PluginContext, deps: { configOf: () => ConfigShape; judge: JudgeFn }` | Mount the conclusion checker listener on one plugin context. |

### `injection.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `sourceOf` | 21-31 | `args: unknown` | Read the origin of a tool call for the injection state. |
| `mountInjectionGate` | 39-90 | `ctx: PluginContext, deps: { configOf: () => ConfigShape; judge: JudgeFn }` | Mount the injection filter listener on one plugin context. |

### `tool-fit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `humanRequestOf` | 39-59 | `messages: readonly PreStepMessage[] \| undefined` | Extract user-authored text from the claimed messages, ignoring notices. |
| `toolFitNotice` | 67-80 | `selected: readonly ScoredTool[]` | Build the advisory notice appended to the accepted step. |
| `mountToolFitGate` | 88-157 | `ctx: PluginContext, deps: { configOf: () => ConfigShape; judge: JudgeFn; toolsOf: () => ToolRegistryService \| undefined; }` | Mount the tool fit gate listener on one plugin context. |
<!-- agents-index:end -->
