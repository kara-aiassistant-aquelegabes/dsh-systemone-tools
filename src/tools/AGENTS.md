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

### `catalog-fit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `round` | 61-61 | `value: number` | Round a number to three decimals for the wire. |
| `splitBatches` | 70-103 | `items: readonly CatalogItem[], options: { maxCatalogChars?: number; perCall: number; defaultMaxCatalogChars: number }` | Split a catalog into provider-call batches bounded by count and characters. |
| `buildState` | 111-131 | `options: { request: string; items: readonly CatalogItem[]; index: number; total: number; maxRequestChars: number; prompt: FitPrompt; }` | Build the state text for one batch. |
| `buildQuestions` | 140-154 | `items: readonly CatalogItem[], prompt: FitPrompt` | Build one probability-of-fit question per item in a batch. |
| `selectFitting` | 165-184 | `answers: AnswerMap, items: readonly CatalogItem[], prompt: FitPrompt, threshold: number` | Select the items whose fit probability crosses the threshold. |
| `mergeSelected` | 193-207 | `lists: readonly (readonly ScoredItem[])[], maxItems: number` | Merge selections from several batches, keeping the best score per item. |
| `scoreCatalog` | 215-300 | `options: { items: readonly CatalogItem[]; request: string; judge: ( tool: string, state: string, questions: Questions, signal?: AbortSignal, ) => Promise<JudgeOutcome>; signal?: AbortSignal; judgeTool: string; prompt: FitPrompt; limits: FitLimits; threshold: number; maxItems: number; maxCatalogChars?: number; }` | Score every catalog item against a request, in bounded parallel batches. |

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

### `injection-content.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `markerText` | 38-40 | `label: string, probability: number` | Marker that replaces a removed excerpt in the rewritten content. |
| `splitParagraphText` | 48-58 | `text: string` | Split text into paragraphs while preserving the exact blank-line separators. |
| `joinParagraphText` | 67-74 | `paragraphs: readonly string[], separators: readonly string[]` | Rejoin paragraphs with the separators captured by `splitParagraphText`. |
| `makeCanary` | 81-83 | none | Generate a fresh canary code for one fence. |
| `escapeFenceMarkers` | 91-96 | `text: string` | Break any fence prefix embedded in external content. |
| `fenceExternal` | 105-109 | `text: string, canary: string = makeCanary()` | Wrap external text in the per-call randomized fence. |
| `rewriteParagraphs` | 118-139 | `text: string, verdicts: readonly InjectionVerdict[]` | Apply remove and note verdicts to paragraph indexes in a text. |
| `textBlocksText` | 147-157 | `content: unknown` | Extract only text blocks, leaving image or other blocks out of the string. |
| `rebuildTextBlocks` | 166-180 | `blocks: readonly ContentBlock[], newText: string` | Put rewritten text into the first text block and preserve every other block. |

### `injection-rules.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `cleanInvisible` | 199-201 | `text: string` | Remove invisible formatting characters used to hide or reorder text. |
| `normalizeForScan` | 209-215 | `text: string` | Normalize text for deterministic matching. |
| `addFinding` | 226-236 | `findings: RuleFinding[], seen: Set<string>, ruleId: string, severity: RuleSeverity, category: RuleCategory` | Append one finding once per rule id. |
| `scanText` | 245-269 | `text: string, maxScanChars: number` | Scan a text with hidden-character checks and the deterministic rule table. |
| `ruleSeverity` | 277-282 | `ruleId: string` | Look up the severity of one rule id. |

### `injection.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `compilePrefilter` | 73-85 | `pattern: string` | Compile the configured lexical prefilter in a way JavaScript accepts. |
| `ruleVerdict` | 94-104 | `index: number, findings: readonly RuleFinding[]` | Deterministic verdict for one paragraph's findings. |
| `actionRank` | 107-111 | `action: InjectionVerdict['action']` | Action ranking used to merge deterministic and model verdicts. |
| `mergeVerdicts` | 121-138 | `index: number, rule: InjectionVerdict \| undefined, model: InjectionVerdict \| undefined` | Merge the deterministic verdict and the model verdict by the worst action. |
| `maxSeverity` | 146-151 | `findings: readonly RuleFinding[]` | Highest deterministic severity in a finding list. |
| `analyze` | 160-226 | `text: string, config: Pick<InjectionConfig, 'prefilter' \| 'maxBlocks' \| 'blockChars'>` | Clean, scan and segment one external text for the gate and the scan tool. |
| `decide` | 235-250 | `answer: AnswerMap, config: Pick<InjectionConfig, 'blockAbove' \| 'noteAbove'>` | Turn one block answer into a keep, note or remove action. |

### `skill-fit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `catalog` | 44-68 | `skills: readonly unknown[], config: Partial<Pick<SkillFitConfig, 'excludeSkills'>> = {}` | Normalize the skills the fitter may recommend. |
| `normalizeText` | 71-75 | `value: unknown` | Collapse whitespace in one skill text field. |
| `scoreSkills` | 89-119 | `options: { skills: readonly unknown[]; request: string; config?: Partial<SkillFitConfig>; judge: ( tool: string, state: string, questions: Questions, signal?: AbortSignal, ) => Promise<JudgeOutcome>; signal?: AbortSignal; judgeTool?: string; }` | Score every available skill against a request, in bounded parallel batches. |

### `tool-fit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `catalog` | 72-96 | `tools: readonly unknown[], config: Partial<Pick<ToolFitConfig, 'excludeTools'>> = {}` | Normalize the tools the fitter may recommend. |
| `splitBatches` | 105-114 | `items: readonly CatalogTool[], config: Partial<Pick<ToolFitConfig, 'maxCatalogChars'>> = {}` | Split a catalog into provider-call batches bounded by count and characters. |
| `buildState` | 122-137 | `options: { request: string; tools: readonly CatalogTool[]; index: number; total: number; maxRequestChars?: number; }` | Build the state text for one batch. |
| `buildQuestions` | 145-147 | `tools: readonly CatalogTool[]` | Build one probability-of-fit question per tool in a batch. |
| `selectFitting` | 157-164 | `answers: AnswerMap, tools: readonly CatalogTool[], config: Partial<Pick<ToolFitConfig, 'fitAbove'>> = {}` | Select the tools whose fit probability crosses the threshold. |
| `mergeSelected` | 173-178 | `lists: readonly (readonly ScoredTool[])[], maxTools: number = DEFAULT_MAX_TOOLS` | Merge selections from several batches, keeping the best score per tool. |
| `scoreTools` | 186-216 | `options: { tools: readonly unknown[]; request: string; config?: Partial<ToolFitConfig>; judge: ( tool: string, state: string, questions: Questions, signal?: AbortSignal, ) => Promise<JudgeOutcome>; signal?: AbortSignal; judgeTool?: string; }` | Score every available tool against a request, in bounded parallel batches. |
<!-- agents-index:end -->
