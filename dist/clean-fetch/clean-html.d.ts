/**
 * HTML cleanup that runs before the harness converts a page to markdown.
 *
 * Ported from the standalone clean web fetch plugin, with its measured rules:
 *
 * 1. Match promotion by *token*, not by substring. A bare `promo-` prefix
 *    matches `promo-text`, which on the BBC is the class of every headline.
 * 2. Never remove a block that carries a large share of the page's text. A
 *    promotional rail is small; a container holding a third of the words is
 *    navigation or an article, whatever its class says.
 * 3. Never remove a block that contains headings or paragraphs of real prose.
 *    Advertising uses short labels, not article sentences.
 * 4. Point (1) to (3) only ever *reduce* removal, so the filter favors keeping
 *    content over removing promotion.
 *
 * @module @kara/dsh-systemone-tools/clean-fetch/clean-html
 */
/**
 * Remove markup that never becomes readable text: scripts, styles, embedded
 * objects, inline SVG, templates and comments. Dropping them before any
 * character cap lets the article fit the budget.
 *
 * @param html - decoded HTML source.
 * @returns the source with non-content elements removed.
 */
export declare function stripNonContent(html: string): string;
/**
 * Remove promotional containers and call-to-action blocks from an HTML body.
 *
 * A candidate is removed only when it passes the safety guards: it must not
 * carry a large share of the page's text and must not contain prose
 * sentences. Never throws: an internal failure returns the input unchanged,
 * so a filter bug degrades to the previous behavior instead of breaking
 * the fetch.
 *
 * @param html - decoded HTML source.
 * @returns the cleaned HTML source.
 */
export declare function cleanHtml(html: string): string;
/** Exported for tests: the token lists and guards in use. */
export declare const internals: {
    AD_BOOLEAN_ATTRIBUTES: readonly ["data-ad", "data-ad-slot", "data-ad-unit", "data-advertisement", "data-advertising", "data-sponsored"];
    PROMOTIONAL_TOKENS: readonly string[];
    CALLOUT_PATTERNS: readonly RegExp[];
    MAX_REMOVABLE_TEXT_SHARE: number;
    MAX_PROSE_SENTENCES: number;
};
