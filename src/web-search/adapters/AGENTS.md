# adapters

<!-- agents-index:begin -->
## Index

### `exa.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `normalizeExaOptions` | 50-91 | `input: unknown` | Validate and fill the Exa adapter options. |
| `exaHighlightsSnippet` | 99-108 | `highlights: unknown` | Join non-empty highlight strings of one Exa result into a capped snippet. |
| `buildExaRequest` | 116-136 | `options: WebSearchBuildRequestOptions` | Build the Exa POST /search request. |
| `mapExaResponse` | 145-162 | `payload: unknown, _options: Record<string, unknown>` | Map one Exa response payload into the web seam result vocabulary. |

### `index.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `getWebSearchAdapter` | 19-21 | `kind: string` | Resolve one built-in search adapter by its kind. |
| `listWebSearchAdapters` | 28-30 | none | List every built-in search adapter. |

### `tavily.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `normalizeTavilyOptions` | 40-72 | `input: unknown` | Validate and fill the Tavily adapter options. |
| `buildTavilyRequest` | 80-96 | `options: WebSearchBuildRequestOptions` | Build the Tavily POST /search request. |
| `mapTavilyResponse` | 105-126 | `payload: unknown, options: Record<string, unknown>` | Map one Tavily response payload into the web seam result vocabulary. |
<!-- agents-index:end -->
