# tools

<!-- agents-index:begin -->
## Index

### `bash-risk-rules.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `segmentsOf` | 106-110 | `text: string` | Split a shell line into command segments. |
| `normalize` | 113-113 | `value: string` | Lowercase and collapse whitespace in one segment or pattern. |
| `tokensOf` | 116-116 | `segment: string` | Split a normalized segment into lowercase tokens. |
| `commandIndex` | 128-140 | `tokens: readonly string[]` | Index of the command word, after `VAR=value` prefixes and `sudo`. |
| `ghVerbOf` | 148-153 | `segment: string` | The first two words after `gh`, lowercased: the verb and its sub-verb. |
| `classify` | 164-208 | `segment: string, git: { enabled?: boolean; destructive?: readonly string[] }, install: { enabled?: boolean; judged?: readonly string[] }, github: { enabled?: boolean; judged?: readonly string[] }` | Classify one segment under the git, GitHub and install carve-outs. |
| `shouldInspect` | 217-240 | `command: string, config: BashRiskRulesConfig` | Whether a command line deserves a provider call. |

### `bash-risk.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildState` | 68-77 | `options: { command: string; cwd: string; request: string }` | Build the state text sent to the provider for one command. |
| `asPercent` | 85-87 | `value: number` | Format a percentage with one decimal for a denial reason. |
| `decide` | 98-177 | `answer: AnswerMap, config: Pick<BashRiskConfig, 'blockAtRisk' \| 'scopeBelow'>, askBelow: number, onLowConfidence: BashRiskConfig['onLowConfidence']` | Turn the risk and scope answers into a policy decision. |

### `conclusion.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `shouldJudge` | 47-51 | `options: { hadToolCalls: boolean; finalText: string }` | Cheap pre-filter: a turn with no tool call cannot have evidence, and a final message that does not look like a completion claim is not worth a call. |
| `decide` | 61-89 | `answer: AnswerMap, config: Pick<ConclusionConfig, 'blockBelow'>, askBelow: number` | Turn the typed answer into a conclusion policy action. |

### `decision.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `round` | 49-49 | `value: number` | Round a number to three decimals for the wire. |
| `clamp01` | 52-53 | `value: unknown` | Clamp an unknown number into the 0..1 range. |
| `buildQuestions` | 65-90 | `options: { question?: string; options?: readonly DecisionOption[] \| undefined; }` | Build the typed question set the endpoint expects. |
| `buildState` | 98-100 | `options: { state: string; maxChars: number }` | The state is exactly what the caller passed, bounded. |
| `validate` | 112-146 | `args: { state?: unknown; question?: unknown; options?: unknown }, config: Pick<FreeConfig, 'maxOptions'>` | Shape check that runs before any provider call. |
| `decide` | 155-193 | `answers: AnswerMap, options: { question: string; confirmBelow?: number; onLowConfidence?: 'confirm' \| 'return' }` | Turn the typed answer into one decision. |
| `readAnswerShape` | 201-218 | `typed: ProviderAnswer` | Read one typed answer as a label-probability map plus the winning label. |

### `injection.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `MARKER` | 24-25 | `label: string, probability: number` | Marker that replaces a removed excerpt in the rewritten content. |
| `blocks` | 48-71 | `text: string, config: Pick<InjectionConfig, 'prefilter' \| 'maxBlocks' \| 'blockChars'>` | Split a text result into judged candidates. |
| `decide` | 96-111 | `answer: AnswerMap, config: Pick<InjectionConfig, 'blockAbove' \| 'noteAbove'>` | Turn one block answer into a keep, note or remove action. |
| `rewrite` | 121-145 | `text: string, verdicts: readonly InjectionVerdict[], originals: readonly string[]` | Rebuild the text with judged blocks replaced or annotated. |

### `tool-fit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `round` | 61-61 | `value: number` | Round a number to three decimals for the wire. |
| `catalog` | 74-98 | `tools: readonly unknown[], config: Partial<Pick<ToolFitConfig, 'excludeTools'>> = {}` | Normalize the tools the fitter may recommend. |
| `splitBatches` | 107-139 | `items: readonly CatalogTool[], config: Partial<Pick<ToolFitConfig, 'maxCatalogChars'>> = {}` | Split a catalog into provider-call batches bounded by count and characters. |
| `buildState` | 147-167 | `options: { request: string; tools: readonly CatalogTool[]; index: number; total: number; maxRequestChars?: number; }` | Build the state text for one batch. |
| `buildQuestions` | 175-190 | `tools: readonly CatalogTool[]` | Build one probability-of-fit question per tool in a batch. |
| `selectFitting` | 200-219 | `answers: AnswerMap, tools: readonly CatalogTool[], config: Partial<Pick<ToolFitConfig, 'fitAbove'>> = {}` | Select the tools whose fit probability crosses the threshold. |
| `mergeSelected` | 228-249 | `lists: readonly (readonly ScoredTool[])[], maxTools: number = DEFAULT_MAX_TOOLS` | Merge selections from several batches, keeping the best score per tool. |
| `scoreTools` | 257-333 | `options: { tools: readonly unknown[]; request: string; config?: Partial<ToolFitConfig>; judge: ( tool: string, state: string, questions: Questions, signal?: AbortSignal, ) => Promise<JudgeOutcome>; signal?: AbortSignal; judgeTool?: string; }` | Score every available tool against a request, in bounded parallel batches. |
<!-- agents-index:end -->
