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
export const MARKER_ATTRIBUTES = [
    'class',
    'id',
    'data-component',
    'data-testid',
    'data-track',
    'aria-label',
    'role',
];
/**
 * Boolean-style attributes that only ad markup carries.
 *
 * Their mere presence names a promotional block even when the value itself
 * is an opaque slot id; only an explicit `false` opts out. Besides the
 * fixed names below, every attribute named `data-ad` or `data-ad-*`
 * (client, region, unit, ...) matches by name, bare or valued.
 */
export const AD_BOOLEAN_ATTRIBUTES = [
    'data-ad',
    'data-ad-slot',
    'data-ad-unit',
    'data-advertisement',
    'data-advertising',
    'data-sponsored',
];
/** Attribute-name shape of the data-ad family: `data-ad` and `data-ad-*`. */
export const AD_ATTRIBUTE_NAME_PATTERN = /^data-ad(?:-[a-z0-9_.-]+)?$/i;
/** Fixed boolean ad attribute names, checked before the data-ad prefix rule. */
const AD_BOOLEAN_ATTRIBUTE_NAMES = new Set(AD_BOOLEAN_ATTRIBUTES);
/**
 * Whether an attribute name belongs to the boolean ad attribute family.
 *
 * @param name - attribute name, in any case.
 * @returns true for the fixed names and for `data-ad` or `data-ad-*`.
 */
export function isBooleanAdAttributeName(name) {
    const normalized = name.toLowerCase();
    return AD_BOOLEAN_ATTRIBUTE_NAMES.has(normalized) || AD_ATTRIBUTE_NAME_PATTERN.test(normalized);
}
/**
 * Promotional tokens, matched as whole words inside a class or id.
 *
 * Words that look promotional but appear inside ordinary layout classes are
 * left out on purpose: `promo` matched a headline class on BBC News and
 * `banner` matched a site's own masthead. A missed advertisement costs one
 * paragraph; a false positive deletes the article.
 */
export const PROMOTIONAL_TOKENS = [
    'ads',
    'adslot',
    'adbox',
    'adunit',
    'advert',
    'adverts',
    'advertisement',
    'advertisements',
    'advertising',
    'advertorial',
    'publicidade',
    'publicitario',
    'patrocinado',
    'patrocinio',
    'sponsor',
    'sponsored',
    'adsense',
    'adsbygoogle',
    'googlesyndication',
    'doubleclick',
    'adserver',
    'taboola',
    'outbrain',
    'revcontent',
    'mgid',
    'zemanta',
    'plista',
    'paywall',
    'newsletter',
];
/**
 * The bare token `ad` needs a companion word that only appears in ad markup:
 * alone it matched the class of the G1 `main` element, and removing that
 * deletes the whole home page.
 */
export const AD_WITH_COMPANION = /(?:^|[-_ ])ad(?:[-_ ](?:slot|box|unit|container|wrapper|wrap|banner|area|zone|block|placement|label|space|holder|frame)s?(?:$|[-_ ]))/;
/** Text that marks a whole block as a call to action rather than reporting. */
export const CALLOUT_PATTERNS = [
    /^\s*(?:✅\s*)?clique aqui\b/iu,
    /^\s*click here\b/iu,
    /^\s*baixe o app\b/iu,
    /^\s*download (?:our |the )?app\b/iu,
    /^\s*get (?:the|our) app\b/iu,
    /^\s*agora no g1\s*$/iu,
    /^\s*📲/u,
    /^\s*📱/u,
    /^\s*🗒️/u,
    /^\s*siga o canal\b/iu,
    /^\s*siga-nos\b/iu,
    /^\s*entre no canal\b/iu,
    /^\s*inscreva-se\b/iu,
    /^\s*assine\b/iu,
    /^\s*cadastre-se\b/iu,
    /^\s*receba (?:as )?not[íi]cias\b/iu,
    /^\s*subscribe\b/iu,
    /^\s*sign up\b/iu,
    /^\s*veja (?:o )?v[íi]deo\b/iu,
    /^\s*veja tamb[ée]m\b/iu,
    /^\s*ou[çc]a\b/iu,
    /^\s*leia (?:tamb[ée]m|mais)\s*$/iu,
    /^\s*read more\s*$/iu,
    /^\s*conte[úu]do patrocinado\b/iu,
    /^\s*continue (?:lendo|ap[óo]s)\b/iu,
    /^\s*continue ap[óo]s (?:a )?publicidade\b/iu,
    /^\s*follow us\b/iu,
    /^\s*share (?:this|on)\b/iu,
    /^\s*(?:watch|listen) now\b/iu,
];
