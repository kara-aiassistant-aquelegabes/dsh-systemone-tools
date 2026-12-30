/**
 * Client source and schema parity checks.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { Config } from '../dist/config.js';
import { ROOT, loadClient } from './client-harness.ts';

/** Concatenated hand-written client source files. */
function clientSource(): string {
  const dir = path.join(ROOT, 'src', 'client');
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.ts'))
    .sort()
    .map((name) => fs.readFileSync(path.join(dir, name), 'utf8'))
    .join('\n');
}

/** Reject TypeScript `any` annotations in a source file. */
function assertNoAny(file: string, text: string): void {
  assert.doesNotMatch(text, /(?::\s*any\b|<any>|as\s+any\b)/, `${file} must not use any`);
}

test('client source uses native primitives and no raw select, button or input element', () => {
  const source = clientSource();
  assert.doesNotMatch(source, /<select\b/);
  assert.doesNotMatch(source, /h\(\s*['"](?:select|button|input)['"]/);
  assert.doesNotMatch(source, /create\(\s*['"](?:select|button|input)['"]/);
  assert.doesNotMatch(source, /pt-BR|ptBR/);
  assert.match(source, /@deepseek-ai\/dsh-client-ui-primitives\/client/);
  assert.match(source, /SegmentedTabs/);
  assert.match(source, /Switch/);
  assert.match(source, /createSearchableSelect/);
  assert.match(source, /NativeMenu/);
  assert.match(source, /NativeButton/);
  for (const token of [
    '--dsw-alias-label-primary',
    '--dsw-alias-label-secondary',
    '--dsw-alias-label-tertiary',
    '--dsw-alias-state-error-primary',
  ]) {
    assert.ok(source.includes(token), token);
  }
});

test('client fields mirror the Host schema bounds and boolean defaults', () => {
  type SchemaMeta = { min?: number; max?: number; default?: unknown };
  interface SchemaNode {
    dict?: Record<string, SchemaNode>;
    inner?: SchemaNode;
    meta?: SchemaMeta;
  }
  const dict = (Config as unknown as { dict: Record<string, SchemaNode> }).dict;
  /** Resolve one field path to the schema node metadata. */
  function metaAt(fieldPath: readonly string[]): SchemaMeta | undefined {
    let node: SchemaNode | undefined = { dict };
    for (const key of fieldPath) {
      node = node?.dict?.[key] ?? node?.inner;
    }
    return node?.meta;
  }
  const fields = loadClient().module.helpers.FIELDS;
  for (const field of fields) {
    const meta = metaAt(field.path);
    assert.ok(meta, `schema path missing for ${field.key}`);
    if (field.kind === 'boolean') {
      assert.equal(field.defaultValue, meta.default, `${field.key} default parity`);
      continue;
    }
    if (field.kind === 'model') continue;
    assert.equal(field.min, meta.min, `${field.key} min parity`);
    assert.equal(field.max, meta.max, `${field.key} max parity`);
  }
});

test('hand-written source files stay within 400 lines and never use any', () => {
  const folders = ['src', 'test', 'scripts'];
  const problems: string[] = [];
  /** Walk one folder collecting TypeScript and JavaScript sources. */
  function walkFolder(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && entry.name !== 'dist') walkFolder(full);
        continue;
      }
      if (!/\.(?:ts|mjs|js)$/.test(entry.name)) continue;
      if (entry.name.endsWith('.d.ts')) continue;
      const text = fs.readFileSync(full, 'utf8');
      const lines = text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length;
      if (lines > 400) problems.push(`${path.relative(ROOT, full)}: ${lines} lines`);
      if (path.basename(full) === 'client-source.ts') continue;
      try {
        assertNoAny(full, text);
      } catch {
        problems.push(`${path.relative(ROOT, full)}: uses any`);
      }
    }
  }
  for (const folder of folders) {
    const abs = path.join(ROOT, folder);
    if (fs.existsSync(abs)) walkFolder(abs);
  }
  assert.deepEqual(problems, []);
});
