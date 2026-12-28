/**
 * Promotional markers the clean fetch filter recognizes on any site.
 *
 * Matching is by whole token, never by bare substring: a `promo-` prefix
 * matches `promo-text`, which on the BBC is the class of every headline.
 * Every token and pattern here names advertising, newsletter or app
 * furniture and nothing else; the companion guards in `clean-html.ts`
 * then decide whether a marked block is safe to remove.
 *
 * @module @kara/dsh-systemone-tools/clean-fetch/rules
 */
/** Attributes whose value is checked for promotional markers. */
export declare const MARKER_ATTRIBUTES: readonly ["class", "id", "data-component", "data-testid", "data-track", "aria-label", "role"];
/**
 * Boolean-style attributes that only ad markup carries.
 *
 * Their mere presence names a promotional block even when the value itself
 * is an opaque slot id; only an explicit `false` opts out. Besides the
 * fixed names below, every attribute named `data-ad` or `data-ad-*`
 * (client, region, unit, ...) matches by name, bare or valued.
 */
export declare const AD_BOOLEAN_ATTRIBUTES: readonly ["data-ad", "data-ad-slot", "data-ad-unit", "data-advertisement", "data-advertising", "data-sponsored"];
/** Attribute-name shape of the data-ad family: `data-ad` and `data-ad-*`. */
export declare const AD_ATTRIBUTE_NAME_PATTERN: RegExp;
/**
 * Whether an attribute name belongs to the boolean ad attribute family.
 *
 * @param name - attribute name, in any case.
 * @returns true for the fixed names and for `data-ad` or `data-ad-*`.
 */
export declare function isBooleanAdAttributeName(name: string): boolean;
/**
 * Promotional tokens, matched as whole words inside a class or id.
 *
 * Words that look promotional but appear inside ordinary layout classes are
 * left out on purpose: `promo` matched a headline class on BBC News and
 * `banner` matched a site's own masthead. A missed advertisement costs one
 * paragraph; a false positive deletes the article.
 */
export declare const PROMOTIONAL_TOKENS: readonly string[];
/**
 * The bare token `ad` needs a companion word that only appears in ad markup:
 * alone it matched the class of the G1 `main` element, and removing that
 * deletes the whole home page.
 */
export declare const AD_WITH_COMPANION: RegExp;
/** Text that marks a whole block as a call to action rather than reporting. */
export declare const CALLOUT_PATTERNS: readonly RegExp[];
