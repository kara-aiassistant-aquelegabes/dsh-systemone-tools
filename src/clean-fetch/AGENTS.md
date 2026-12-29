# clean-fetch

<!-- agents-index:begin -->
## Index

### `clean-html.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `readAttribute` | 64-71 | `attributes: string, name: string` | Read one attribute value from a raw attribute string. |
| `segmentsOf` | 79-81 | `value: string` | Split a class/id value into its word segments, lowercased. |
| `hasBooleanAdAttribute` | 92-101 | `attributes: string` | Whether a raw attribute string carries a boolean ad attribute. |
| `isPromotionalValue` | 112-137 | `attributes: string` | Whether one attribute value names a promotional block. |
| `textOf` | 145-156 | `fragment: string` | Strip tags from a fragment to inspect its visible text. |
| `isCallout` | 167-172 | `fragment: string` | Whether a fragment is a short call to action rather than reporting. |
| `countProseSentences` | 180-185 | `fragment: string` | Count sentence-like prose inside a fragment, ignoring URLs and numbers. |
| `findElementEnd` | 195-217 | `html: string, tagName: string, startIndex: number` | Find the end index of the element opened at `startIndex`, counting nesting. |
| `stripNonContent` | 227-236 | `html: string` | Remove markup that never becomes readable text: scripts, styles, embedded objects, inline SVG, templates and comments. |
| `collapseWhitespace` | 244-249 | `html: string` | Collapse the blank space left behind by removals, without touching prose. |
| `shouldRemove` | 260-274 | `attributes: string, inner: string, pageTextLength: number, tagName: string` | Decide whether one candidate block is safe to remove. |
| `cleanHtml` | 288-336 | `html: string` | Remove promotional containers and call-to-action blocks from an HTML body. |

### `provider.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `defaultFetch` | 95-95 | `input, init` | Default fetch backed by the global `fetch`, narrowed to the used shape. |
| `resolveCleanFetchLimits` | 116-132 | `input: CleanFetchLimitsInput \| undefined` | Merge a partial configuration section over the default limits. |
| `CleanFetchProvider.constructor` | 159-163 | `options: CleanFetchProviderOptions` | Create one provider with resolved limits and an optional switch reader. |
| `CleanFetchProvider.available` | 166-168 | none | Usable only while the clean fetch switch is on. |
| `CleanFetchProvider.fetch` | 177-192 | `request: { readonly url: string }, signal?: AbortSignal` | Retrieve one URL, cleaning an HTML body. |
| `CleanFetchProvider.fetch.forwardAbort` | 180-180 | none | Abort the combined controller when the caller signal fires. |
| `CleanFetchProvider.followAndRead` | 201-240 | `initialUrl: string, signal: AbortSignal` | Follow same-origin redirects, then read the final response. |
| `CleanFetchProvider.readCappedBody` | 253-284 | `response: FetchResponseLike` | Read the response body under the byte cap, streaming when possible. |
| `CleanFetchProvider.readBody` | 297-331 | `response: FetchResponseLike, finalUrl: URL` | Read, cap, and decode the body; clean it when it is HTML. |

### `public-url.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ipv4Octets` | 26-37 | `host: string` | Parse an IPv4 dotted quad into octets. |
| `isBlockedIpv4` | 45-59 | `octets: readonly number[]` | Whether an IPv4 literal is not a public unicast destination. |
| `isBlockedIpv6` | 71-79 | `host: string` | Whether an IPv6 literal is not a public unicast destination. |
| `isBlockedHost` | 87-95 | `rawHost: string` | Whether a hostname or literal address is local or non-public. |
| `assertPublicUrl` | 102-115 | `url: URL` | Reject non-HTTP(S) schemes, embedded credentials, oversized URLs and non-public destinations. |
| `validatePublicUrl` | 123-135 | `raw: string` | Parse and validate one request URL. |

### `rules.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isBooleanAdAttributeName` | 53-56 | `name: string` | Whether an attribute name belongs to the boolean ad attribute family. |
<!-- agents-index:end -->
