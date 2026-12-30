/**
 * Client registration, locale and metadata checks.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ROOT, applyClient, loadClient } from './client-harness.ts';

test('the client registers the row config slot and the four locale dictionaries', () => {
  const client = loadClient();
  assert.equal(client.registration.id, '@kara/dsh-systemone-tools');
  assert.deepEqual(client.module.inject, ['slots', 'locale']);
  assert.ok(client.requested.includes('react'));
  assert.ok(client.requested.includes('@deepseek-ai/dsh-client-ui-primitives/client'));

  const applied = applyClient(client.module);
  assert.deepEqual(applied.slotInjectNames, ['plugins.row.config']);
  assert.equal(applied.registrations.length, 1);
  const registration = applied.registrations[0];
  assert.ok(registration);
  assert.equal(registration.options.name, 'plugins.row.config');
  assert.equal(registration.options.key, '@kara/dsh-systemone-tools#systemone-tools');
  assert.equal(registration.options.locale, 'systemone-tools');
  assert.equal(typeof registration.component, 'function');

  assert.equal(applied.dictionaries.length, 1);
  const dictionaryRegistration = applied.dictionaries[0];
  assert.ok(dictionaryRegistration);
  assert.equal(dictionaryRegistration.ns, 'systemone-tools');
  const dictionaries = dictionaryRegistration.dicts;
  assert.deepEqual(Object.keys(dictionaries).sort(), ['en', 'es', 'pt', 'zh']);
  assert.equal('pt-BR' in dictionaries, false);
  assert.equal(applied.effects.length, 1);
});

test('dictionaries keep key and placeholder parity across en, pt, es and zh', () => {
  const client = loadClient();
  const registration = applyClient(client.module).dictionaries[0];
  assert.ok(registration);
  const dictionaries = registration.dicts;
  const keys = Object.keys(dictionaries.en).sort();
  const required = [
    'tabsLabel',
    'tabTools',
    'tabGates',
    'tabThresholds',
    'tabFree',
    'sectionGates',
    'sectionSubagents',
    'sectionModelTools',
    'toolsEnabled',
    'gatesEnabled',
    'gatesSubagents',
    'toolFitEnabled',
    'toolFitSubagents',
    'skillFitEnabled',
    'skillFitSubagents',
    'toolFitAbove',
    'toolFitMaxTools',
    'skillFitAbove',
    'skillFitMaxSkills',
    'toolCommandRisk',
    'toolCommandRiskDescription',
    'toolConclusionCheck',
    'toolConclusionCheckDescription',
    'toolInjectionScan',
    'toolInjectionScanDescription',
    'toolDecide',
    'toolDecideDescription',
    'toolToolFit',
    'toolToolFitDescription',
    'toolSkillFit',
    'toolSkillFitDescription',
    'toolWebSearchConfig',
    'toolWebSearchConfigDescription',
    'webSearchTavilyEnabled',
    'webSearchTavilyEnabledDescription',
    'webSearchExaEnabled',
    'webSearchExaEnabledDescription',
    'modelSearchLabel',
    'modelSearchEmpty',
    'modelSearchClear',
    'modelsHint',
    'modelsError',
    'modelsErrorNoKey',
    'modelsErrorEmpty',
    'modelsErrorBadRequest',
    'modelsErrorForbidden',
    'modelsErrorNotFound',
    'modelsErrorMethod',
  ];
  for (const key of required) assert.ok(keys.includes(key), `missing key ${key}`);

  /** Collect placeholders of a localized string. */
  const placeholders = (value: unknown): string[] =>
    [...String(value).matchAll(/\{[^}]+\}/g)].map((match) => match[0]).sort();
  for (const locale of ['pt', 'es', 'zh'] as const) {
    assert.deepEqual(Object.keys(dictionaries[locale]).sort(), keys, `${locale} key parity`);
  }
  for (const key of keys) {
    const english = dictionaries.en[key];
    assert.equal(typeof english, 'string', `en.${key}`);
    assert.ok(english !== undefined && english.length > 0, `en.${key} is empty`);
    const expected = placeholders(english);
    for (const locale of ['pt', 'es', 'zh'] as const) {
      const value = dictionaries[locale][key];
      assert.equal(typeof value, 'string', `${locale}.${key}`);
      assert.ok(value !== undefined && value.length > 0, `${locale}.${key} is empty`);
      assert.deepEqual(placeholders(value), expected, `${locale}.${key} placeholders`);
    }
  }
  for (const locale of ['en', 'pt', 'es', 'zh'] as const) {
    assert.match(dictionaries[locale].modelsHint ?? '', /\{n\}/, `${locale} keeps {n}`);
  }
  assert.match(dictionaries.pt.modelsError ?? '', /não está disponível/);
  assert.match(dictionaries.pt.summary ?? '', /portões/);
  assert.match(dictionaries.es.modelsError ?? '', /no está disponible/);
  assert.match(dictionaries.zh.summary ?? '', /[\u4e00-\u9fff]/);
  assert.equal(dictionaries.en.tabsLabel, 'Settings categories');
  assert.equal(dictionaries.en.tabTools, 'Tools');
  assert.equal(dictionaries.en.tabThresholds, 'Thresholds');
  assert.equal(dictionaries.en.tabFree, 'Free consultation');
  assert.equal(dictionaries.en.toolToolFitDescription?.includes('user request'), true);
});

test('locale metadata files cover en, pt, es and zh and pt-BR is gone', () => {
  for (const locale of ['en', 'pt', 'es', 'zh']) {
    const file = path.join(ROOT, 'locale', `${locale}.json`);
    assert.ok(fs.existsSync(file), `${locale}.json must exist`);
    const data = JSON.parse(fs.readFileSync(file, 'utf8')) as {
      meta?: { title?: unknown; description?: unknown };
    };
    assert.equal(typeof data.meta?.title, 'string', `${locale} title`);
    assert.ok(typeof data.meta?.title === 'string' && data.meta.title.length > 0, `${locale} title is empty`);
    assert.equal(typeof data.meta?.description, 'string', `${locale} description`);
    assert.ok(
      typeof data.meta?.description === 'string' && data.meta.description.length > 20,
      `${locale} description is short`,
    );
  }
  assert.equal(fs.existsSync(path.join(ROOT, 'locale', 'pt-BR.json')), false);
  const pt = JSON.parse(fs.readFileSync(path.join(ROOT, 'locale', 'pt.json'), 'utf8')) as {
    meta: { title: string };
  };
  assert.match(pt.meta.title, /Ferramentas de Decisão/);
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
    version: string;
    exports: Record<string, unknown>;
  };
  assert.equal(manifest.version, '1.14.0');
  assert.equal(manifest.exports['./locale/*.json'], './locale/*.json');
});
