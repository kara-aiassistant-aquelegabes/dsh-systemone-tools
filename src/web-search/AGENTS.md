# web-search

<!-- agents-index:begin -->
## Index

### `manage.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `failure` | 58-60 | `reason: string` | Build a failed validation result with one reason. |
| `describeError` | 63-66 | `error: unknown` | Format an unknown thrown value as one bounded message line. |
| `isBuiltinProvider` | 69-71 | `id: string` | Whether one provider id belongs to the built-in defaults. |
| `currentProvider` | 74-82 | `config: WebSearchConfig \| undefined, id: string` | Read one raw provider entry from a web search config section. |
| `resolvedEntries` | 85-91 | `config: WebSearchConfig \| undefined` | Normalize the entries of a config section, tolerating a malformed input. |
| `normalizeOptions` | 94-105 | `adapter: WebSearchAdapter, options: Record<string, unknown>` | Normalize merged options through the adapter, returning a failure on rejection. |
| `checkOptionKeys` | 108-113 | `adapter: WebSearchAdapter, options: Record<string, unknown>` | Validate a provided options object against the adapter option keys. |
| `checkApiKeyEnv` | 116-120 | `adapter: WebSearchAdapter, apiKeyEnv: string` | Validate a credential name against the syntax and the agent restriction. |
| `existingAdapterKind` | 123-128 | `id: string, raw: WebSearchProviderEntryConfig \| undefined` | Resolve the adapter kind of an existing entry, falling back to its defaults. |
| `buildSetPlan` | 139-256 | `idInput: string, input: SetInput, config: WebSearchConfig \| undefined` | Validate a set request and build the resulting entry, settings operations and overlay entry. |
| `buildRemovePlan` | 266-282 | `idInput: string, config: WebSearchConfig \| undefined, overlayProviders: Record<string, Record<string, unknown>>` | Validate a remove request for one overlay-managed custom provider. |

### `overlay.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 40-42 | `value: unknown` | Whether a value is a plain object whose keys can be read. |
| `defaultWebSearchFile` | 45-50 | none | Resolve the default overlay path from `$DSH_HOME` or the user home. |
| `webSearchFilePath` | 53-57 | `config: { readonly webSearch?: { readonly file?: unknown } } \| undefined` | Resolve the overlay file path from the effective configuration. |
| `readWebSearchOverlay` | 69-102 | `filePath: string` | Read the overlay file without throwing. |
| `writeWebSearchOverlay` | 110-118 | `filePath: string, providers: Record<string, Record<string, unknown>>` | Write the overlay file atomically. |
| `mergeEntry` | 121-134 | `base: Record<string, unknown>, overlay: Record<string, unknown>` | Merge two raw provider entries, preserving nested option objects for the same adapter. |
| `mergeWebSearchConfig` | 148-187 | `config: WebSearchConfig \| undefined, overlayProviders: Record<string, Record<string, unknown>>` | Merge the Host configuration and overlay provider entries. |
| `effectiveWebSearchConfig` | 196-206 | `config: WebSearchConfig \| undefined, filePath: string` | Read the overlay and merge it with the Host configuration. |

### `provider.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errorMessage` | 47-51 | `error: unknown` | Format an unknown thrown value as one message line. |
| `clampMaxResults` | 59-62 | `value: unknown` | Clamp a requested result limit into the accepted 1..20 range. |
| `numberLimit` | 72-76 | `value: unknown, adapterDefault: unknown, hardDefault: number` | Read a numeric transport limit from normalized options with fallbacks. |
| `ConfiguredSearchProvider.constructor` | 96-102 | `options: ConfiguredSearchProviderOptions` | Create one provider bound to an id, an adapter and a live entry reader. |
| `ConfiguredSearchProvider.get title` | 105-107 | none | Display title from the live normalized entry, falling back to the adapter title. |
| `ConfiguredSearchProvider.get description` | 110-112 | none | Localized description supplied by the adapter. |
| `ConfiguredSearchProvider.available` | 115-118 | none | Usable only while the live entry is enabled with a valid base URL; never resolves the key. |
| `ConfiguredSearchProvider.ready` | 121-130 | `_llmProvider?: string` | Ready when enabled, valid and the resolved key is non-empty; never touches the network. |
| `ConfiguredSearchProvider.search` | 139-203 | `request: WebSearchRequestLike, signal?: AbortSignal` | Run one search through the adapter and the shared JSON POST transport. |
| `ConfiguredSearchProvider.liveEntry` | 210-219 | none | Normalize the live entry when it is valid for the bound adapter. |
| `ConfiguredSearchProvider.readRawEntry` | 226-232 | none | Read the raw entry without letting a configuration reader failure escape. |

### `registry.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isValidProviderId` | 38-40 | `value: unknown` | Whether a value is a valid provider configuration id. |
| `isValidApiKeyEnvName` | 43-45 | `value: unknown` | Whether a value is a valid API key environment variable name. |
| `errorMessage` | 64-68 | `error: unknown` | Format an unknown thrown value as one message line. |
| `nonEmptyString` | 71-75 | `value: unknown` | Read a non-empty trimmed string, or undefined for missing, empty or non-string input. |
| `resolveTitle` | 78-84 | `rawTitle: unknown, defaultEntry: WebSearchProviderEntryConfig \| undefined, adapter: NonNullable<ReturnType<typeof getWebSearchAdapter>>` | Resolve the title of one provider entry with defaults. |
| `resolveApiKeyEnv` | 87-101 | `id: string, rawValue: unknown, defaultEntry: WebSearchProviderEntryConfig \| undefined, adapter: NonNullable<ReturnType<typeof getWebSearchAdapter>>` | Resolve and validate the API key environment variable name of one entry. |
| `resolveBaseURL` | 104-118 | `id: string, rawValue: unknown, defaultEntry: WebSearchProviderEntryConfig \| undefined, adapter: NonNullable<ReturnType<typeof getWebSearchAdapter>>` | Resolve the base URL of one entry, falling back on empty input and leaving HTTPS validation to the provider. |
| `resolveOptions` | 121-143 | `id: string, rawValue: unknown, defaultEntry: WebSearchProviderEntryConfig \| undefined, adapter: NonNullable<ReturnType<typeof getWebSearchAdapter>>` | Merge adapter, default entry and raw options, then validate them through the adapter. |
| `normalizeProviderEntry` | 146-176 | `id: string, raw: unknown, defaults: Record<string, WebSearchProviderEntryConfig> = WEB_SEARCH_PROVIDER_DEFAULTS` | Normalize one provider entry with defaults applied, throwing clear validation errors. |
| `resolveWebSearchConfig` | 179-209 | `raw: WebSearchConfig \| undefined` | Resolve the raw configuration section into entries and errors, falling back to built-ins when undefined. |
| `WebSearchRegistry.constructor` | 238-245 | `options: WebSearchRegistryOptions` | Create one registry bound to a web service and a live configuration reader. |
| `WebSearchRegistry.sync` | 256-297 | none | Reconcile registrations with the normalized current configuration. |
| `WebSearchRegistry.status` | 304-308 | none | Report registered ids, enabled ids and current configuration or registration errors. |
| `WebSearchRegistry.dispose` | 311-317 | none | Dispose every live registration and clear the recorded registration errors. |
| `WebSearchRegistry.buildStatus` | 326-334 | `resolved: ResolvedWebSearchConfig, registrationErrors: readonly WebSearchConfigError[], extraErrors: readonly WebSearchConfigError[] = []` | Build the status snapshot for one resolved configuration. |
| `WebSearchRegistry.disposeRegistration` | 341-348 | `registration: Registration` | Dispose one registration without letting a failing disposer escape. |
| `WebSearchRegistry.rawEntryOf` | 356-360 | `id: string` | Read the raw configuration entry of one provider id. |
| `WebSearchRegistry.effective` | 367-369 | none | Read the effective configuration after merging the overlay file. |
| `WebSearchRegistry.configSection` | 376-379 | none | Read the raw web search section from the live configuration. |
| `WebSearchRegistry.warn` | 386-392 | `message: string` | Send one warning line to the logger when present. |

### `settings.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isPlainObject` | 28-30 | `value: unknown` | Whether a value is a plain object whose keys can be inspected. |
| `buildSelectOp` | 33-35 | `id: string` | Build the settings operation that selects one search provider. |
| `readNamespaceDescriptor` | 45-68 | `settings: SettingsService \| undefined, ns: string` | Read one settings namespace descriptor from `describe`, supporting both the host array shape and the remote `{ namespaces }` wrapper. |
| `settingsServiceOf` | 71-83 | `serviceOf: ((name: string) => unknown) \| undefined` | Resolve the settings service through the host service reader. |
| `settingsProblem` | 86-91 | `settings: SettingsService \| undefined` | Return why settings writes are unavailable, or undefined when they are available. |
| `applySettingsOps` | 101-122 | `settings: SettingsService \| undefined, ns: string, ops: readonly SettingsPathOp[]` | Apply path operations to one settings namespace using its current revision. |
| `selectedProviderOf` | 125-128 | `settings: SettingsService \| undefined` | Read the selected search provider from the web settings namespace. |
| `keyReadyOf` | 131-142 | `keyReady: ((envName: string) => Promise<boolean>) \| undefined, envName: string` | Check one credential name through the optional readiness probe. |
| `selectionWarnings` | 152-170 | `id: string, entry: { enabled: boolean; apiKeyEnv: string }, keyReady: ((envName: string) => Promise<boolean>) \| undefined` | Build the warnings of selecting a provider that is disabled or lacks a key. |

### `transport.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `defaultSearchFetch` | 14-14 | `input, init` | Default fetch backed by the global `fetch`, narrowed to the used shape. |
| `abortedError` | 37-41 | `providerName: string` | Build the abort error reported when the caller signal cancels a search. |
| `timeoutError` | 50-52 | `providerName: string, timeoutMs: number` | Build the timeout error reported when the request deadline expires. |
| `oversizedError` | 61-63 | `providerName: string, maxResponseBytes: number` | Build the byte cap error reported for oversized search responses. |
| `isSuccessStatus` | 71-73 | `status: number` | Whether an HTTP status is a successful 2xx response. |
| `cancelBody` | 80-86 | `response: SearchFetchResponseLike` | Cancel a response body without letting cleanup failures mask the outcome. |
| `readCappedBytes` | 100-137 | `response: SearchFetchResponseLike, maxResponseBytes: number, providerName: string` | Read the response bytes, enforcing the byte cap while streaming. |
| `postJson` | 145-208 | `options: SearchPostJsonOptions` | POST one JSON body and parse the JSON response under fixed safety limits. |
| `postJson.callerAborted` | 149-149 | none | Report whether the caller signal has been aborted, without narrowing across awaits. |
| `postJson.forwardAbort` | 156-156 | none | Forward caller cancellation into the combined request controller. |
| `postJson.deadlineExpired` | 165-165 | none | Report whether the deadline timer has fired, without narrowing across awaits. |

### `url.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `parseSearchBaseUrl` | 23-38 | `value: unknown` | Parse and validate one provider base URL. |
| `isValidSearchBaseUrl` | 46-48 | `value: unknown` | Whether a value is an acceptable provider base URL. |
| `searchEndpoint` | 58-66 | `baseURL: unknown` | Resolve the search endpoint of one provider from its base URL. |

### `values.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 26-28 | `value: unknown` | Whether a value is a plain object whose string keys can be read. |
| `clipSearchText` | 37-43 | `value: unknown, max: number = Number.MAX_SAFE_INTEGER` | Trim a text value, omitting empty input and clipping at a character cap. |
| `normalizePublishedAt` | 51-58 | `value: unknown` | Normalize a provider publication date to ISO 8601. |
| `normalizeSourceUrl` | 66-78 | `value: unknown` | Normalize one HTTP(S) source URL. |
| `pushSource` | 88-109 | `sources: WebSearchSourceLike[], seen: Set<string>, input: WebSearchSourceInput` | Append one validated source to a result list, skipping invalid and duplicate URLs. |
<!-- agents-index:end -->

<!-- folder-indexes:begin -->
## Folder indexes

- [src/web-search/adapters/AGENTS.md](adapters/AGENTS.md)
<!-- folder-indexes:end -->
