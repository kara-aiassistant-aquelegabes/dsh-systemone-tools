#!/usr/bin/env node
/**
 * Bundle the TypeScript client half into dist/client.js.
 *
 * esbuild compiles src/client/entry.ts to CommonJS with react and the shared
 * primitives left external, and this script wraps the output in the lazy-CJS
 * registration the DSH module table expects from a plugin bundle. The result
 * is one generated file; dist/ is committed so tag installs need no build.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'dist');
const OUT_FILE = path.join(OUT_DIR, 'client.js');
const PACKAGE_ID = '@kara/dsh-systemone-tools';

/** Bundle the client entry and write the wrapped registration file. */
async function main() {
  const result = await build({
    entryPoints: [path.join(ROOT, 'src/client/entry.ts')],
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    minify: false,
    write: false,
    external: ['react', '@deepseek-ai/dsh-client-ui-primitives/client'],
    logLevel: 'silent',
  });
  const output = result.outputFiles?.[0];
  if (output === undefined) throw new Error('esbuild produced no output');
  const wrapped = [
    'window.__ModuleLoader__.load({',
    `  id: ${JSON.stringify(PACKAGE_ID)},`,
    '  factory(require) {',
    '    var module = { exports: {} };',
    '    var exports = module.exports;',
    '    (function (module, exports, require) {',
    output.text,
    '    })(module, exports, require);',
    '    return { ...module.exports };',
    '  },',
    '});',
    '',
  ].join('\n');
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_FILE, wrapped, 'utf8');
  console.log(`client bundle: ${path.relative(ROOT, OUT_FILE)} (${wrapped.length} bytes)`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
