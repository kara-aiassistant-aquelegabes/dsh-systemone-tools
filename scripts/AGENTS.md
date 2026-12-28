# scripts

<!-- agents-index:begin -->
## Index

### `build-client.mjs`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `CliError.constructor` | 55-59 | `message, exitCode = 1` | Create the error with its message and process exit code. |
| `parseArgs` | 68-121 | `argv` | Parse the command line arguments. |
| `applyOption` | 124-128 | `options, name, value` | Store one parsed option on the options object. |
| `packageRoot` | 131-140 | `start` | Nearest directory containing package.json, starting from a path. |
| `resolveEsbuild` | 150-178 | `cwd = process.cwd(), entryPath` | Resolve esbuild from the target project of the entry file, cwd, script directory or a sibling dsh-skills checkout. |
| `wrapClient` | 187-202 | `code, id` | Wrap a CommonJS bundle text in the lazy-CJS module loader registration. |
| `renderClientScript` | 205-218 | `{ entry, out, id }` | Render a self-contained copy of this script with embedded defaults. |
| `emitClientScript` | 221-227 | `{ path: scriptPath, entry, out, id, cwd = process.cwd() }` | Write a self-contained client build script with embedded defaults. |
| `packageNameOf` | 230-234 | `specifier` | Package name of an import specifier, keeping the scope. |
| `inputPackage` | 237-244 | `input` | Package name extracted from a metafile input path. |
| `verifyBundle` | 252-294 | `{ wrapped, id, metafile, externals }` | Verify the emitted registration and that configured externals stayed external. |
| `buildClient` | 302-346 | `{ entry, out, id, externals, check, cwd = process.cwd() }` | Build the wrapped client bundle in memory and write or compare it. |
| `main` | 354-396 | `argv = process.argv.slice(2)` | Run the CLI and return the process exit code. |
<!-- agents-index:end -->
