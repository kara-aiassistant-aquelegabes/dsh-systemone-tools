# plugin-audit

<!-- agents-index:begin -->
## Index

### `collect.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `limitsOf` | 44-46 | `options: AuditOptions \| undefined` | Resolve effective scan limits from options or the immutable constants. |
| `isSkillPath` | 54-60 | `relative: string` | Whether a relative path looks like shipped instruction text. |
| `escapesPackage` | 68-70 | `relative: string` | Whether a package-relative path resolves outside the package root. |
| `collectFiles` | 80-214 | `dir: string, manifest: Record<string, unknown>, limits: AuditLimits` | Collect scannable files from one package directory. |
| `collectFiles.take` | 100-130 | `absolute: string` | Read one file into the code or skill bucket when it fits the budget. |
| `collectFiles.walk` | 133-172 | `rootAbs: string` | Walk one root depth-first in sorted order. |
| `readManifest` | 223-241 | `dir: string, notes: string[]` | Read and parse a package manifest, noting any failure instead of throwing. |

### `destinations.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ipv4FromHextets` | 25-27 | `first: number, second: number` | Build a dotted quad from the two 16-bit groups of an IPv4-mapped address. |
| `isPrivateOrLoopbackIpv4` | 35-53 | `ip: string` | Whether an IPv4 literal is loopback, private, reserved or otherwise not a public peer. |
| `isPrivateOrReservedIpv6` | 62-83 | `host: string` | Whether an IPv6 literal is loopback, link-local, unique-local, multicast, documentation or an IPv4-mapped private address. |
| `isLocalOrDocumentationHost` | 91-98 | `host: string` | Whether a host name only ever names this machine or documentation space. |
| `scanDestinations` | 107-136 | `file: string, stripped: string` | Find literal destinations in one stripped source file. |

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
| `stripComments` | 69-167 | `content: string` | Strip line and block comments while preserving line numbers and strings. |
| `redactSnippet` | 178-185 | `line: string` | Redact credential-shaped literals from one evidence line. |
| `clipSnippet` | 194-197 | `line: string, maxChars: number` | Clip one evidence snippet to its ceiling. |
| `scanCapabilities` | 207-225 | `file: string, stripped: string, maxSnippetChars: number` | Scan one stripped source file for capability evidence. |
| `scanPromptRegistrations` | 234-250 | `file: string, stripped: string` | Find prompt and runtime-skill registrations in one stripped source file. |
| `scanSecretTouches` | 259-284 | `file: string, stripped: string` | Find secret touches in one stripped source file. |
| `isPinnedSpec` | 292-304 | `spec: string` | Whether an install spec pins an exact build instead of a moving range. |
| `repositoryHref` | 312-324 | `repository: unknown` | Normalize a manifest `repository` field into a browsable URL. |

### `scan.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `hideProfilePaths` | 66-71 | `message: string, roots: readonly string[]` | Replace absolute profile directory prefixes in error text with a placeholder. |
| `profileRootsOf` | 79-87 | `profileDir: string` | Absolute forms of one profile directory, for path scrubbing. |
| `scanPatch` | 102-172 | `dir: string, manifest: Record<string, unknown>` | Scan the package `cordis.patch.yml` for entry overrides, disables and inserted core bundles. |
| `scanPatch.scrub` | 104-104 | `text: string` | Replace the package root prefix in one fs error message. |
| `scanPatch.coreOf` | 142-143 | `entry: Record<string, unknown>` | Core package ids and names of one entry. |
| `scanPatch.inspectEntry` | 145-155 | `value: unknown, insert: boolean` | Inspect one entry and any nested group members. |
| `capEvidence` | 181-190 | `evidence: readonly AuditEvidence[], limit: number` | Sort evidence by the capability risk order, then keep the fairest rows. |
| `capEvidence.rank` | 183-186 | `capability: Capability` | Rank one capability by the risk order, unknown capabilities last. |
| `auditPluginDir` | 201-330 | `dir: string, spec: string, options?: AuditOptions` | Statically audit one unpacked plugin package directory. |
| `auditProfileDir` | 339-388 | `profileDir: string, options?: AuditOptions` | Statically audit every installed plugin of one profile. |
<!-- agents-index:end -->
