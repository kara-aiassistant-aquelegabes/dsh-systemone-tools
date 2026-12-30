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
export declare function isRecord(value: unknown): value is Record<string, unknown>;
/**
 * Trim a text value, omitting empty input and clipping at a character cap.
 *
 * @param value - candidate text.
 * @param max - maximum kept characters; defaults to no practical cap.
 * @returns the trimmed text, or undefined when empty or not a string.
 */
export declare function clipSearchText(value: unknown, max?: number): string | undefined;
/**
 * Normalize a provider publication date to ISO 8601.
 *
 * @param value - candidate date string.
 * @returns the ISO 8601 timestamp, or undefined when the value is not a parseable date.
 */
export declare function normalizePublishedAt(value: unknown): string | undefined;
/**
 * Append one validated source to a result list, skipping invalid and duplicate URLs.
 *
 * @param sources - destination source list, mutated in place.
 * @param seen - exact URLs already present in the destination list.
 * @param input - raw source fields from the provider response.
 * @returns true when the source was appended.
 */
export declare function pushSource(sources: WebSearchSourceLike[], seen: Set<string>, input: WebSearchSourceInput): boolean;
