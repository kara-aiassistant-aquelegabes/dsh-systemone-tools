/**
 * Fake DSH skill registry for the Host selftest.
 */
import type { FakeSkill, FakeSkills } from './harness-types.ts';

/**
 * Build a fake DSH skill registry service for one test context.
 *
 * @param catalog - skills returned by `list`.
 * @returns fake skill registry with registration tracking.
 */
export function createFakeSkills(catalog: FakeSkill[] = []): FakeSkills {
  const registered = new Map<string, Record<string, unknown>>();
  const fake: FakeSkills = {
    catalog,
    registered,
    registerCalls: 0,
    fail: false,
    lastListOptions: undefined,
    async list(options) {
      fake.lastListOptions = options;
      if (fake.fail) throw new Error('skill registry boom');
      return fake.catalog;
    },
    register(skill) {
      fake.registerCalls += 1;
      const name = typeof skill.name === 'string' ? skill.name : '';
      registered.set(name, skill);
      return () => {
        registered.delete(name);
      };
    },
  };
  return fake;
}
