# plugin-audit

<!-- agents-index:begin -->
## Index

### `collect.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `limitsOf` | 41-43 | `options: AuditOptions \| undefined` | Resolve effective scan limits from options or the immutable constants. |
| `isSkillPath` | 51-56 | `relative: string` | Whether a relative path looks like shipped instruction text. |
| `collectFiles` | 66-154 | `dir: string, manifest: Record<string, unknown>, limits: AuditLimits` | Collect scannable files from one package directory. |
| `collectFiles.take` | 79-108 | `absolute: string` | Read one file into the code or skill bucket when it fits the budget. |
| `collectFiles.walk` | 111-133 | `rootAbs: string` | Walk one root depth-first in sorted order. |
| `readManifest` | 163-175 | `dir: string, notes: string[]` | Read and parse a package manifest, noting any failure instead of throwing. |

### `profile.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isProfileName` | 34-37 | `name: string` | Whether a name is usable as a DSH profile name. |
| `hostProfile` | 45-53 | `value: unknown` | Read a host-published `{ name, dir }` pair, or undefined when unusable. |
| `resolveProfileDir` | 62-65 | `profile: string, env: NodeJS.ProcessEnv = process.env` | Resolve the directory of a named profile under the DSH home. |
| `argvProfile` | 73-78 | `argv: readonly string[]` | Read the `--profile` value from an argument list. |
| `currentOf` | 87-91 | `get: (name: string) => unknown, serviceName: string` | Read the `current` field of a host profile service payload. |
| `resolveActiveProfile` | 104-115 | `get: (name: string) => unknown, argv: readonly string[] = process.argv, env: NodeJS.ProcessEnv = process.env` | Resolve the profile this host process serves. |
| `readInstalled` | 124-143 | `profileDir: string` | List the community plugins a profile declares, name to install spec. |

### `rules.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `stripComments` | 62-116 | `content: string` | Strip line and block comments while preserving line numbers and strings. |
| `clipSnippet` | 125-128 | `line: string, maxChars: number` | Clip one evidence snippet to its ceiling. |
| `scanCapabilities` | 138-156 | `file: string, stripped: string, maxSnippetChars: number` | Scan one stripped source file for capability evidence. |
| `scanPromptRegistrations` | 165-179 | `file: string, stripped: string` | Find prompt registrations in one stripped source file. |
| `isLocalOrDocumentationHost` | 187-192 | `host: string` | Whether a host name only ever names this machine or documentation space. |
| `isPrivateOrLoopbackIpv4` | 200-211 | `ip: string` | Whether an IPv4 literal is loopback, private or otherwise not a public peer. |
| `scanDestinations` | 220-245 | `file: string, stripped: string` | Find literal destinations in one stripped source file. |
| `scanSecretTouches` | 254-279 | `file: string, stripped: string` | Find secret touches in one stripped source file. |
| `isPinnedSpec` | 287-299 | `spec: string` | Whether an install spec pins an exact build instead of a moving range. |
| `repositoryHref` | 307-319 | `repository: unknown` | Normalize a manifest `repository` field into a browsable URL. |

### `scan.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `scanPatch` | 56-111 | `dir: string, manifest: Record<string, unknown>` | Scan the package `cordis.patch.yml` for bundle overrides and disables. |
| `capEvidence` | 120-129 | `evidence: readonly AuditEvidence[], limit: number` | Sort evidence by the capability risk order, then keep the fairest rows. |
| `capEvidence.rank` | 122-125 | `capability: Capability` | Rank one capability by the risk order, unknown capabilities last. |
| `auditPluginDir` | 140-270 | `dir: string, spec: string, options?: AuditOptions` | Statically audit one unpacked plugin package directory. |
| `auditProfileDir` | 279-321 | `profileDir: string, options?: AuditOptions` | Statically audit every installed plugin of one profile. |
<!-- agents-index:end -->
