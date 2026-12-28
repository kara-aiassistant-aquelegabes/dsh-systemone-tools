# plugin-audit

<!-- agents-index:begin -->
## Index

### `collect.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `limitsOf` | 41-43 | `options: AuditOptions \| undefined` | Resolve effective scan limits from options or the immutable constants. |
| `isSkillPath` | 51-56 | `relative: string` | Whether a relative path looks like shipped instruction text. |
| `collectFiles` | 66-177 | `dir: string, manifest: Record<string, unknown>, limits: AuditLimits` | Collect scannable files from one package directory. |
| `collectFiles.take` | 79-108 | `absolute: string` | Read one file into the code or skill bucket when it fits the budget. |
| `collectFiles.walk` | 111-150 | `rootAbs: string` | Walk one root depth-first in sorted order. |
| `readManifest` | 186-199 | `dir: string, notes: string[]` | Read and parse a package manifest, noting any failure instead of throwing. |

### `profile.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isProfileName` | 36-39 | `name: string` | Whether a name is usable as a DSH profile name. |
| `hostProfile` | 47-55 | `value: unknown` | Read a host-published `{ name, dir }` pair, or undefined when unusable. |
| `resolveProfileDir` | 64-67 | `profile: string, env: NodeJS.ProcessEnv = process.env` | Resolve the directory of a named profile under the DSH home. |
| `argvProfile` | 75-80 | `argv: readonly string[]` | Read the `--profile` value from an argument list. |
| `serviceProfile` | 93-97 | `get: (name: string) => unknown, serviceName: string` | Read the profile a host service publishes. |
| `resolveActiveProfile` | 111-122 | `get: (name: string) => unknown, argv: readonly string[] = process.argv, env: NodeJS.ProcessEnv = process.env` | Resolve the profile this host process serves. |
| `profileLabel` | 130-132 | `profileDir: string` | Short label for a profile directory without exposing its absolute path. |
| `hideProfilePath` | 141-143 | `text: string, profileDir: string` | Replace one profile directory prefix in error text with a placeholder. |
| `readInstalled` | 152-172 | `profileDir: string` | List the community plugins a profile declares, name to install spec. |

### `rules.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `stripComments` | 70-168 | `content: string` | Strip line and block comments while preserving line numbers and strings. |
| `redactSnippet` | 179-186 | `line: string` | Redact credential-shaped literals from one evidence line. |
| `clipSnippet` | 195-198 | `line: string, maxChars: number` | Clip one evidence snippet to its ceiling. |
| `scanCapabilities` | 208-226 | `file: string, stripped: string, maxSnippetChars: number` | Scan one stripped source file for capability evidence. |
| `scanPromptRegistrations` | 235-251 | `file: string, stripped: string` | Find prompt and runtime-skill registrations in one stripped source file. |
| `isLocalOrDocumentationHost` | 259-267 | `host: string` | Whether a host name only ever names this machine or documentation space. |
| `isPrivateOrLoopbackIpv4` | 275-286 | `ip: string` | Whether an IPv4 literal is loopback, private or otherwise not a public peer. |
| `scanDestinations` | 295-324 | `file: string, stripped: string` | Find literal destinations in one stripped source file. |
| `scanSecretTouches` | 333-358 | `file: string, stripped: string` | Find secret touches in one stripped source file. |
| `isPinnedSpec` | 366-378 | `spec: string` | Whether an install spec pins an exact build instead of a moving range. |
| `repositoryHref` | 386-398 | `repository: unknown` | Normalize a manifest `repository` field into a browsable URL. |

### `scan.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `hideProfilePaths` | 56-61 | `message: string, roots: readonly string[]` | Replace absolute profile directory prefixes in error text with a placeholder. |
| `profileRootsOf` | 69-77 | `profileDir: string` | Absolute forms of one profile directory, for path scrubbing. |
| `scanPatch` | 86-143 | `dir: string, manifest: Record<string, unknown>` | Scan the package `cordis.patch.yml` for bundle overrides and disables. |
| `scanPatch.scrub` | 88-88 | `text: string` | Replace the package root prefix in one fs error message. |
| `capEvidence` | 152-161 | `evidence: readonly AuditEvidence[], limit: number` | Sort evidence by the capability risk order, then keep the fairest rows. |
| `capEvidence.rank` | 154-157 | `capability: Capability` | Rank one capability by the risk order, unknown capabilities last. |
| `auditPluginDir` | 172-302 | `dir: string, spec: string, options?: AuditOptions` | Statically audit one unpacked plugin package directory. |
| `auditProfileDir` | 311-360 | `profileDir: string, options?: AuditOptions` | Statically audit every installed plugin of one profile. |
<!-- agents-index:end -->
