# gates

<!-- agents-index:begin -->
## Index

### `bash-risk.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `mountBashRiskGate` | 22-79 | `ctx: PluginContext, deps: { configOf: () => ConfigShape; judge: JudgeFn }` | Mount the shell risk gate listener on one plugin context. |

### `conclusion.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `corrective` | 30-41 | `text: string` | Build the corrective user message the loop consumes at its next step. |
| `prune` | 44-50 | none | Keep the per-session maps bounded. |
| `mountConclusionGate` | 58-125 | `ctx: PluginContext, deps: { configOf: () => ConfigShape; judge: JudgeFn }` | Mount the conclusion checker listener on one plugin context. |

### `injection.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `sourceOf` | 41-51 | `args: unknown` | Read the origin of a tool call for the injection state sent to the model. |
| `originHostOf` | 59-70 | `exec: ToolHookPayload` | Read only the host of the source URL for the activity log. |
| `auditExcerptText` | 79-86 | `text: string, maxChars: number` | Collapse whitespace and clip one flagged paragraph for the audit log. |
| `auditExcerpts` | 97-118 | `paragraphs: readonly InjectionParagraph[], verdicts: readonly InjectionVerdict[], maxCount: number, maxChars: number` | Build the bounded flag excerpts the activity panel can display. |
| `mountInjectionGate` | 126-245 | `ctx: PluginContext, deps: { configOf: () => ConfigShape; judge: JudgeFn }` | Mount the injection filter listener on one plugin context. |

### `request.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `humanRequestOf` | 23-43 | `messages: readonly PreStepMessage[] \| undefined` | Extract user-authored text from the claimed messages, ignoring notices. |

### `skill-fit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `skillFitNotice` | 33-46 | `selected: readonly ScoredSkill[]` | Build the advisory notice appended to the accepted step. |
| `mountSkillFitGate` | 54-133 | `ctx: PluginContext, deps: { configOf: () => ConfigShape; judge: JudgeFn; skillsOf: () => SkillRegistryService \| undefined; }` | Mount the skill fit gate listener on one plugin context. |

### `switch.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `gateEnabled` | 21-24 | `config: ConfigShape, name: GateName` | Whether a gate is enabled by the master switch and its own switch. |
| `gateApplies` | 38-47 | `config: ConfigShape, name: GateName, agent: AgentLike \| undefined, logger?: Logger` | Whether a gate applies to one agent call. |

### `tool-fit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `toolFitNotice` | 32-45 | `selected: readonly ScoredTool[]` | Build the advisory notice appended to the accepted step. |
| `mountToolFitGate` | 53-121 | `ctx: PluginContext, deps: { configOf: () => ConfigShape; judge: JudgeFn; toolsOf: () => ToolRegistryService \| undefined; }` | Mount the tool fit gate listener on one plugin context. |
<!-- agents-index:end -->
