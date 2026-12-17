/**
 * Volatile references to ordinary values.
 *
 * The settings service only projects fields declared `.volatile()` into an
 * editable form, and schemastery then parses those fields into a reference read
 * with `.get()`. The gates compare numbers, so every consumer reads through
 * `plain()` and never sees the wrapper.
 *
 * Duck-typed on purpose: schemastery exports only `Schema` as default, so there
 * is no `isVolatile` to import. No section of this Config is an object with a
 * `get` key, which keeps the check unambiguous.
 *
 * @module @kara/dsh-systemone-tools/plain
 */

/**
 * Resolve every volatile reference inside a parsed configuration value.
 *
 * @param value - parsed Config value, possibly holding volatile refs.
 * @returns the same shape with every reference resolved.
 */
export function plain<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => plain(item)) as unknown as T;
  if (value === null || typeof value !== 'object') return value;
  const maybeReference = value as { get?: unknown };
  if (typeof maybeReference.get === 'function') return plain((maybeReference.get as () => unknown)()) as T;
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) result[key] = plain(child);
  return result as T;
}
