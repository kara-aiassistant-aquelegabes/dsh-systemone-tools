# client

<!-- agents-index:begin -->
## Index

### `activity-data.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `numberAt` | 91-93 | `value: unknown` | Read a non-negative number from an untrusted payload. |
| `stringAt` | 102-107 | `value: unknown, max: number` | Read a string from an untrusted payload. |
| `rulesAt` | 115-127 | `value: unknown` | Read the rule id list of one event or excerpt. |
| `excerptsAt` | 135-150 | `value: unknown` | Validate the excerpt list of one event. |
| `eventAt` | 158-186 | `raw: unknown` | Validate one event from the route payload. |
| `paginationAt` | 195-209 | `raw: unknown, fallbackTotal: number` | Validate the pagination block, falling back to one page for older payloads. |
| `parseActivityPayload` | 217-245 | `raw: unknown` | Validate the activity route payload. |
| `ruleLabel` | 254-257 | `ruleId: string, t: Translate` | Localize one rule id; unknown ids stay readable. |
| `formatWhen` | 265-271 | `at: string` | Format a timestamp in local time. |
| `formatWhen.pad` | 269-269 | `value: number` | Pad one local time component to two digits. |
| `riskLabel` | 280-285 | `risk: InjectionRisk, t: Translate` | Localized risk label. |
| `riskTone` | 293-298 | `risk: InjectionRisk` | Native Tag tone for one risk grade. |
| `measureLabels` | 307-316 | `event: InjectionActivityEvent, t: Translate` | Build the localized measures applied to one event. |
| `activityEventKey` | 326-328 | `event: InjectionActivityEvent, index: number, page: number` | Stable key of one event row within the current page. |
| `excerptLogText` | 337-348 | `event: InjectionActivityEvent, t: Translate` | Render the excerpt text shown in the resizable log viewer. |

### `activity-view.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `eventRow` | 45-125 | `event: InjectionActivityEvent, index: number, page: number, expandedKey: string, onToggleExcerpt: (key: string) => void, t: Translate` | Render one event row with optional excerpt disclosure. |
| `renderActivityEvents` | 133-140 | `props: ActivityEventsProps` | Render the events of the current page. |
| `renderActivityPagination` | 155-190 | `props: ActivityPaginationProps` | Render previous and next page controls when more than one page exists. |

### `activity.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `InjectionActivity` | 45-166 | `{ t }: InjectionActivityProps` | Render the injection activity section shown in the Gates tab. |
| `InjectionActivity.changePage` | 83-86 | `next: number` | Move to another page and close any open excerpt from the previous page. |

### `entry.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `apply` | 38-53 | `ctx: ClientContext` | Register the dictionaries and the row configuration slot. |

### `fields.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useModels` | 31-86 | none | Model list for the selector. |
| `modelHintText` | 96-100 | `models: ModelsState, t: Translate` | Format the hint below the model selector: count while healthy, localized error otherwise. |
| `renderModelField` | 120-179 | `props: ModelFieldProps` | Render the model selector with searchable select and Input fallback. |
| `renderNumberField` | 197-218 | `props: NumberFieldProps` | Render the numeric Input and the unit printed below it. |
| `renderBooleanField` | 237-270 | `props: BooleanFieldProps` | Render the boolean switch row with its label and linked description. |

### `page.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `RowConfigPage` | 36-255 | `props: RowConfigProps` | Render the row configuration page. |
| `RowConfigPage.setField` | 60-64 | `key: string, value: boolean \| string` | Update one draft field and clear the previous save status. |
| `RowConfigPage.runMutation` | 67-81 | `ops: FieldOperation[]` | Submit one mutation and keep the failure detail when it rejects. |
| `RowConfigPage.save` | 84-88 | none | Save every field whose draft differs from the Host snapshot. |
| `RowConfigPage.reset` | 91-93 | none | Remove every override written by the form so schema defaults apply. |
| `RowConfigPage.renderField` | 96-139 | `field: FieldDefinition` | Render one field descriptor through its matching control. |

### `plugin-audit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `recordAt` | 82-86 | `value: unknown` | Narrow an unknown value to a record, or undefined. |
| `stringAt` | 95-98 | `record: Record<string, unknown>, key: string` | Read a string field from an untrusted record. |
| `stringsAt` | 107-110 | `record: Record<string, unknown>, key: string` | Read a list of strings from an untrusted record field. |
| `verdictAt` | 118-120 | `value: unknown` | Validate one verdict value from the payload. |
| `pluginAt` | 128-172 | `value: unknown` | Validate one plugin report from the payload. |
| `parsePluginAuditPayload` | 180-197 | `raw: unknown` | Validate the audit route payload. |
| `verdictLabel` | 206-211 | `verdict: AuditVerdict, t: Translate` | Localized label of one verdict grade. |
| `detailLine` | 221-228 | `label: string, value: string, t: Translate` | Render one labeled detail line of an expanded plugin card. |
| `pluginDetail` | 237-260 | `plugin: PluginAuditPlugin, t: Translate` | Render the expanded detail of one plugin card. |
| `PluginAudit` | 268-399 | `{ t }: PluginAuditProps` | Render the plugin audit section shown in the Plugins tab. |

### `resizable-log.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ResizableLog` | 29-109 | `{ text, label, growLabel, shrinkLabel, initialHeight = 240, minHeight = 120, maxHeight = 600, }: ResizableLogProps` | Render a read-only log area with vertical resize and height actions. |
| `ResizableLog.clampHeight` | 41-43 | `next: number` | Clamp a proposed height into the configured range. |

### `schema.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `readPath` | 249-256 | `value: unknown, path: readonly string[]` | Read a nested value without trusting intermediate objects. |
| `readDraft` | 264-283 | `state: FormState \| undefined` | Convert a snapshot into draft input values. |
| `toConfigValue` | 292-303 | `field: FieldDefinition, raw: unknown` | Convert one draft input back to a config value, clamped to the bounds. |
| `collectChanges` | 312-324 | `draft: Draft, state: FormState \| undefined` | Build the set operations for every field whose draft differs from the snapshot. |
| `buildModelOptions` | 340-364 | `field: ModelFieldDefinition, value: unknown, ids: readonly string[], t: Translate` | Model options for one selector. |
| `modelErrorText` | 377-397 | `error: unknown, t: Translate` | Localized text for a model-list error. |

### `ui.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `filterOptions` | 33-37 | `options: readonly ModelOption[], query: string` | Filter model options by a diacritic-insensitive substring match. |
| `normalizeText` | 45-50 | `value: unknown` | Normalize text for search by stripping diacritics and lowercasing. |
| `createSearchableSelect` | 58-149 | `deps: { React: typeof React; Menu: typeof Menu; Button: typeof Button; }` | Searchable single-select field, adapted from the plugin standards asset. |
| `createSearchableSelect.SearchableSelect` | 69-146 | `props: SearchableSelectProps` | Searchable single-select component backed by the native Menu and Button. |
| `createSearchableSelect.SearchableSelect.close` | 93-96 | none | Close the menu and reset the filter text. |
<!-- agents-index:end -->
