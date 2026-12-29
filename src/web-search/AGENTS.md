# web-search

<!-- agents-index:begin -->
## Index

### `provider.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `defaultFetch` | 87-87 | `input, init` | Default fetch backed by the global `fetch`, narrowed to the used shape. |
| `clampInt` | 105-108 | `value: unknown, min: number, max: number, fallback: number` | Clamp one numeric setting into its range, falling back when not finite. |
| `normalizeBaseURL` | 111-123 | `value: unknown` | Normalize a configured API root, falling back when it is not a clean HTTPS root. |
| `searchEndpoint` | 126-128 | `baseURL: string` | Build the search endpoint from a normalized API root without doubling `/search`. |
| `resolveWebSearchExaConfig` | 131-148 | `input: WebSearchExaConfigInput \| undefined` | Merge a partial configuration section over the defaults, validating every field. |
| `collapsedText` | 151-156 | `value: unknown, cap: number` | Collapse whitespace in one string field and cap it, or return undefined when empty. |
| `snippetFromHighlights` | 159-167 | `value: unknown` | Join Exa highlight strings into one bounded snippet. |
| `publishedAtFrom` | 170-174 | `value: unknown` | Convert an Exa publication date to ISO 8601 when it parses. |
| `sourceUrlFrom` | 177-187 | `value: unknown` | Validate and normalize one result URL, or return undefined when unusable. |
| `sourceFromResult` | 190-206 | `value: unknown, config: WebSearchExaConfig` | Project one Exa result record into a citeable source. |
| `mapExaSearchResponse` | 209-222 | `payload: unknown, config: WebSearchExaConfig` | Map one Exa search response body into the normalized search outcome. |
| `readCappedBody` | 225-253 | `response: FetchResponseLike, cap: number` | Read a response body under the byte cap, streaming when possible. |
| `abortError` | 256-260 | none | Build the cancellation error handed back when the caller aborts. |
| `ExaSearchProvider.constructor` | 295-299 | `options: ExaSearchProviderOptions` | Create one provider from a live config reader and a credential resolver. |
| `ExaSearchProvider.available` | 302-308 | none | Usable only while the Exa web search switch is on. |
| `ExaSearchProvider.ready` | 311-320 | none | Ready only while enabled and a key resolves, with no network call. |
| `ExaSearchProvider.search` | 329-386 | `request: WebSearchRequestLike, signal?: AbortSignal` | Run one Exa search and map its results to citeable sources. |
| `ExaSearchProvider.search.forwardAbort` | 348-348 | none | Abort the combined controller when the caller signal fires. |
<!-- agents-index:end -->
