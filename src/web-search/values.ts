/**
 * Value normalization shared by the search adapters.
 *
 * Sources keep only HTTP(S) URLs, trimmed non-empty text fields and ISO 8601
 * publication dates; duplicates are dropped with the first occurrence winning.
 *
 * @module @kara/dsh-systemone-tools/web-search/values
 */
import type { WebSearchSourceLike } from './types.js';

/** Raw source fields collected from one provider response entry. */
export interface WebSearchSourceInput {
  readonly url?: unknown;
  readonly title?: unknown;
  readonly snippet?: unknown;
  readonly summary?: unknown;
  readonly publishedAt?: unknown;
}

/**
 * Whether a value is a plain object whose string keys can be read.
 *
 * @param value - candidate object.
 * @returns true for non-null, non-array objects.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Trim a text value, omitting empty input and clipping at a character cap.
 *
 * @param value - candidate text.
 * @param max - maximum kept characters; defaults to no practical cap.
 * @returns the trimmed text, or undefined when empty or not a string.
 */
export function clipSearchText(value: unknown, max: number = Number.MAX_SAFE_INTEGER): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (trimmed === '') return undefined;
  if (trimmed.length <= max) return trimmed;
  return trimmed.slice(0, max).trimEnd();
}

/**
 * Normalize a provider publication date to ISO 8601.
 *
 * @param value - candidate date string.
 * @returns the ISO 8601 timestamp, or undefined when the value is not a parseable date.
 */
export function normalizePublishedAt(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (trimmed === '') return undefined;
  const parsed = Date.parse(trimmed);
  if (!Number.isFinite(parsed)) return undefined;
  return new Date(parsed).toISOString();
}

/**
 * Normalize one HTTP(S) source URL.
 *
 * @param value - candidate URL string.
 * @returns the trimmed URL, or undefined when missing or not HTTP(S).
 */
function normalizeSourceUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (trimmed === '') return undefined;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return undefined;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return undefined;
  return trimmed;
}

/**
 * Append one validated source to a result list, skipping invalid and duplicate URLs.
 *
 * @param sources - destination source list, mutated in place.
 * @param seen - exact URLs already present in the destination list.
 * @param input - raw source fields from the provider response.
 * @returns true when the source was appended.
 */
export function pushSource(
  sources: WebSearchSourceLike[],
  seen: Set<string>,
  input: WebSearchSourceInput,
): boolean {
  const url = normalizeSourceUrl(input.url);
  if (url === undefined || seen.has(url)) return false;
  seen.add(url);
  const title = clipSearchText(input.title);
  const snippet = clipSearchText(input.snippet);
  const summary = clipSearchText(input.summary);
  const publishedAt = normalizePublishedAt(input.publishedAt);
  const source: WebSearchSourceLike = {
    url,
    ...(title === undefined ? {} : { title }),
    ...(snippet === undefined ? {} : { snippet }),
    ...(summary === undefined ? {} : { summary }),
    ...(publishedAt === undefined ? {} : { publishedAt }),
  };
  sources.push(source);
  return true;
}
