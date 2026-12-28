# client

<!-- agents-index:begin -->
## Index

### `activity.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `numberAt` | 82-84 | `value: unknown` | Read a non-negative number from an untrusted payload. |
| `stringAt` | 93-98 | `value: unknown, max: number` | Read a string from an untrusted payload. |
| `eventAt` | 106-139 | `raw: unknown` | Validate one event from the route payload. |
| `parseActivityPayload` | 147-174 | `raw: unknown` | Validate the activity route payload. |
| `ruleLabel` | 183-186 | `ruleId: string, t: Translate` | Localize one rule id; unknown ids stay readable. |
| `formatWhen` | 194-200 | `at: string` | Format a timestamp in local time. |
| `formatWhen.pad` | 198-198 | `value: number` | Pad one local time component to two digits. |
| `riskLabel` | 209-214 | `risk: InjectionRisk, t: Translate` | Localized risk label. |
| `riskTone` | 222-227 | `risk: InjectionRisk` | Native Tag tone for one risk grade. |
| `measureLabels` | 236-245 | `event: InjectionActivityEvent, t: Translate` | Build the localized measures applied to one event. |
| `InjectionActivity` | 258-385 | `{ t }: InjectionActivityProps` | Render the injection activity section shown in the Gates tab. |

### `entry.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `apply` | 37-52 | `ctx: ClientContext` | Register the dictionaries and the row configuration slot. |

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
| `RowConfigPage` | 33-232 | `props: RowConfigProps` | Render the row configuration page. |
| `RowConfigPage.setField` | 57-61 | `key: string, value: boolean \| string` | Update one draft field and clear the previous save status. |
| `RowConfigPage.runMutation` | 64-78 | `ops: FieldOperation[]` | Submit one mutation and keep the failure detail when it rejects. |
| `RowConfigPage.save` | 81-85 | none | Save every field whose draft differs from the Host snapshot. |
| `RowConfigPage.reset` | 88-90 | none | Remove every override written by the form so schema defaults apply. |
| `RowConfigPage.renderField` | 93-136 | `field: FieldDefinition` | Render one field descriptor through its matching control. |

### `schema.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `readPath` | 222-229 | `value: unknown, path: readonly string[]` | Read a nested value without trusting intermediate objects. |
| `readDraft` | 237-256 | `state: FormState \| undefined` | Convert a snapshot into draft input values. |
| `toConfigValue` | 265-276 | `field: FieldDefinition, raw: unknown` | Convert one draft input back to a config value, clamped to the bounds. |
| `collectChanges` | 285-297 | `draft: Draft, state: FormState \| undefined` | Build the set operations for every field whose draft differs from the snapshot. |
| `buildModelOptions` | 313-337 | `field: ModelFieldDefinition, value: unknown, ids: readonly string[], t: Translate` | Model options for one selector. |
| `modelErrorText` | 350-370 | `error: unknown, t: Translate` | Localized text for a model-list error. |

### `ui.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `filterOptions` | 33-37 | `options: readonly ModelOption[], query: string` | Filter model options by a diacritic-insensitive substring match. |
| `normalizeText` | 45-50 | `value: unknown` | Normalize text for search by stripping diacritics and lowercasing. |
| `createSearchableSelect` | 58-149 | `deps: { React: typeof React; Menu: typeof Menu; Button: typeof Button; }` | Searchable single-select field, adapted from the plugin standards asset. |
| `createSearchableSelect.SearchableSelect` | 69-146 | `props: SearchableSelectProps` | Searchable single-select component backed by the native Menu and Button. |
| `createSearchableSelect.SearchableSelect.close` | 93-96 | none | Close the menu and reset the filter text. |
<!-- agents-index:end -->
