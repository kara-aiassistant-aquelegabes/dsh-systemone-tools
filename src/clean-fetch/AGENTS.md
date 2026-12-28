# clean-fetch

<!-- agents-index:begin -->
## Index

### `clean-html.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `readAttribute` | 112-116 | `attributes: string, name: string` | Read one attribute value from a raw attribute string. |
| `segmentsOf` | 124-126 | `value: string` | Split a class/id value into its word segments, lowercased. |
| `isPromotionalValue` | 134-155 | `attributes: string` | Whether one attribute value names a promotional block. |
| `textOf` | 163-174 | `fragment: string` | Strip tags from a fragment to inspect its visible text. |
| `isCallout` | 182-187 | `fragment: string` | Whether a fragment is a short call to action rather than reporting. |
| `countProseSentences` | 195-200 | `fragment: string` | Count sentence-like prose inside a fragment, ignoring URLs and numbers. |
| `findElementEnd` | 210-232 | `html: string, tagName: string, startIndex: number` | Find the end index of the element opened at `startIndex`, counting nesting. |
| `stripNonContent` | 242-251 | `html: string` | Remove markup that never becomes readable text: scripts, styles, embedded objects, inline SVG, templates and comments. |
| `collapseWhitespace` | 259-264 | `html: string` | Collapse the blank space left behind by removals, without touching prose. |
| `shouldRemove` | 275-289 | `attributes: string, inner: string, pageTextLength: number, tagName: string` | Decide whether one candidate block is safe to remove. |
| `cleanHtml` | 303-344 | `html: string` | Remove promotional containers and call-to-action blocks from an HTML body. |

### `provider.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `defaultFetch` | 86-86 | `input, init` | Default fetch backed by the global `fetch`, narrowed to the used shape. |
| `resolveCleanFetchLimits` | 125-141 | `input: CleanFetchLimitsInput \| undefined` | Merge a partial configuration section over the default limits. |
| `CleanFetchProvider.constructor` | 173-177 | `options: CleanFetchProviderOptions` | Create one provider with resolved limits and an optional switch reader. |
| `CleanFetchProvider.available` | 180-182 | none | Usable only while the clean fetch switch is on. |
| `CleanFetchProvider.fetch` | 191-206 | `request: { readonly url: string }, signal?: AbortSignal` | Retrieve one URL, cleaning an HTML body. |
| `CleanFetchProvider.fetch.forwardAbort` | 194-194 | none | Abort the combined controller when the caller signal fires. |
| `CleanFetchProvider.followAndRead` | 215-254 | `initialUrl: string, signal: AbortSignal` | Follow same-origin redirects, then read the final response. |
| `CleanFetchProvider.validateUrl` | 262-271 | `raw: string` | Reject anything that is not a public HTTP(S) destination. |
| `CleanFetchProvider.assertPublicUrl` | 278-287 | `url: URL` | Reject non-HTTP(S) schemes and private destinations. |
| `CleanFetchProvider.readBody` | 300-337 | `response: FetchResponseLike, finalUrl: URL` | Read, cap, and decode the body; clean it when it is HTML. |
<!-- agents-index:end -->
