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
/** Attributes whose value is checked for promotional markers. */
const MARKER_ATTRIBUTES = ['class', 'id', 'data-component', 'data-testid', 'data-track', 'aria-label', 'role'];
/**
 * Promotional tokens, matched as whole words inside a class or id.
 *
 * Words that look promotional but appear inside ordinary layout classes are
 * left out on purpose: `promo` matched a headline class on BBC News and
 * `banner` matched a site's own masthead. A missed advertisement costs one
 * paragraph; a false positive deletes the article.
 */
const PROMOTIONAL_TOKENS = [
    'ads',
    'adslot',
    'adbox',
    'adunit',
    'advert',
    'adverts',
    'advertisement',
    'advertisements',
    'advertising',
    'publicidade',
    'publicitario',
    'patrocinado',
    'patrocinio',
    'sponsor',
    'sponsored',
    'adsense',
    'taboola',
    'outbrain',
    'paywall',
    'newsletter',
];
/**
 * The bare token `ad` needs a companion word that only appears in ad markup:
 * alone it matched the class of the G1 `main` element, and removing that
 * deletes the whole home page.
 */
const AD_WITH_COMPANION = /(?:^|[-_ ])ad(?:[-_ ](?:slot|box|unit|container|wrapper|wrap|banner|area|zone|block|placement|label|space|holder|frame)s?(?:$|[-_ ]))/;
/** Text that marks a whole block as a call to action rather than reporting. */
const CALLOUT_PATTERNS = [
    /^\s*(?:✅\s*)?clique aqui\b/iu,
    /^\s*click here\b/iu,
    /^\s*baixe o app\b/iu,
    /^\s*download (?:our |the )?app\b/iu,
    /^\s*agora no g1\s*$/iu,
    /^\s*📲/u,
    /^\s*📱/u,
    /^\s*🗒️/u,
    /^\s*siga o canal\b/iu,
    /^\s*entre no canal\b/iu,
    /^\s*inscreva-se\b/iu,
    /^\s*subscribe\b/iu,
    /^\s*veja (?:o )?v[íi]deo\b/iu,
    /^\s*leia (?:tamb[ée]m|mais)\s*$/iu,
    /^\s*conte[úu]do patrocinado\b/iu,
    /^\s*continue (?:lendo|ap[óo]s)\b/iu,
    /^\s*follow us\b/iu,
    /^\s*share (?:this|on)\b/iu,
];
/**
 * Structural landmarks that wrap the page or its content. Removing one of
 * these deletes everything inside it, so they are never removal candidates.
 */
const STRUCTURAL_TAGS = new Set(['html', 'body', 'main', 'article', 'nav', 'header', 'footer']);
/** Tags that never have a closing partner and are never scanned for removal. */
const VOID_TAGS = new Set([
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);
/** One opening tag with its raw attribute string. */
const TAG_PATTERN = /<([a-zA-Z][a-zA-Z0-9:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
/** A block holding more than this share of the page's words is structure. */
const MAX_REMOVABLE_TEXT_SHARE = 0.1;
/** A block under this many visible characters may be removed even on a small page. */
const MAX_REMOVABLE_ABSOLUTE_CHARS = 400;
/** A block containing this many prose sentences is content, never removed. */
const MAX_PROSE_SENTENCES = 2;
/**
 * Read one attribute value from a raw attribute string.
 *
 * @param attributes - the element's raw attribute string.
 * @param name - attribute name to read.
 * @returns the value, or undefined when absent.
 */
function readAttribute(attributes, name) {
    const match = new RegExp(`(?:^|\\s)${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(attributes);
    if (!match)
        return undefined;
    return match[2] ?? match[3] ?? match[4];
}
/**
 * Split a class/id value into its word segments, lowercased.
 *
 * @param value - the attribute value.
 * @returns lowercase word segments.
 */
function segmentsOf(value) {
    return value.toLowerCase().split(/[^a-z0-9\u00c0-\u024f]+/u).filter((segment) => segment !== '');
}
/**
 * Whether one attribute value names a promotional block.
 *
 * @param attributes - the element's raw attribute string.
 * @returns true when a promotional token or shape matches.
 */
function isPromotionalValue(attributes) {
    const role = readAttribute(attributes, 'role');
    if (role !== undefined && /^(?:main|banner|navigation|contentinfo)$/i.test(role.trim()))
        return false;
    const values = MARKER_ATTRIBUTES
        .map((name) => readAttribute(attributes, name))
        .filter((value) => typeof value === 'string');
    if (values.length === 0)
        return false;
    const joined = values.join(' ').toLowerCase();
    if (AD_WITH_COMPANION.test(joined))
        return true;
    for (const value of values) {
        for (const segment of segmentsOf(value)) {
            if (PROMOTIONAL_TOKENS.includes(segment))
                return true;
        }
    }
    if (/\b(?:newsletter|sponsor|paywall)[-_ ]?(?:box|banner|slot|form|wrap|widget)\b/.test(joined))
        return true;
    if (/\b(?:ad|ads)(?:slot|box|unit|container|wrapper|banner)\b/.test(joined))
        return true;
    return false;
}
/**
 * Strip tags from a fragment to inspect its visible text.
 *
 * @param fragment - the HTML fragment.
 * @returns its visible text with entities for space, quote and angle folded.
 */
function textOf(fragment) {
    return fragment
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&#x27;/gi, "'")
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/\s+/g, ' ')
        .trim();
}
/**
 * Whether a fragment is a short call to action rather than reporting.
 *
 * @param fragment - the element's inner HTML.
 * @returns true when the visible text is one short known callout line.
 */
function isCallout(fragment) {
    const text = textOf(fragment);
    if (text === '' || text.length > 160)
        return false;
    if (/[.!?]\s+\S/.test(text))
        return false;
    if (/[.!?]\s*$/.test(text))
        return false;
    return CALLOUT_PATTERNS.some((pattern) => pattern.test(text));
}
/**
 * Count sentence-like prose inside a fragment, ignoring URLs and numbers.
 *
 * @param fragment - the element's inner HTML.
 * @returns the number of long prose sentences found.
 */
function countProseSentences(fragment) {
    const text = textOf(fragment);
    if (text.length < 120)
        return 0;
    const matches = text.match(/[^.!?]{40,}[.!?](?=\s|$)/g);
    return matches === null ? 0 : matches.length;
}
/**
 * Find the end index of the element opened at `startIndex`, counting nesting.
 *
 * @param html - the full HTML source.
 * @param tagName - the opening tag name, lowercased.
 * @param startIndex - index where the opening tag starts.
 * @returns the index just past the closing tag, or -1 when unbalanced.
 */
function findElementEnd(html, tagName, startIndex) {
    const open = new RegExp(`<${tagName}\\b`, 'gi');
    const close = new RegExp(`</${tagName}\\s*>`, 'gi');
    const openTagEnd = html.indexOf('>', startIndex);
    if (openTagEnd === -1)
        return -1;
    let depth = 0;
    let cursor = openTagEnd + 1;
    for (;;) {
        open.lastIndex = cursor;
        close.lastIndex = cursor;
        const nextOpen = open.exec(html);
        const nextClose = close.exec(html);
        if (!nextClose)
            return -1;
        if (nextOpen && nextOpen.index < nextClose.index) {
            depth += 1;
            cursor = nextOpen.index + nextOpen[0].length;
            continue;
        }
        if (depth === 0)
            return nextClose.index + nextClose[0].length;
        depth -= 1;
        cursor = nextClose.index + nextClose[0].length;
    }
}
/**
 * Remove markup that never becomes readable text: scripts, styles, embedded
 * objects, inline SVG, templates and comments. Dropping them before any
 * character cap lets the article fit the budget.
 *
 * @param html - decoded HTML source.
 * @returns the source with non-content elements removed.
 */
export function stripNonContent(html) {
    return html
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, ' ')
        .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, ' ')
        .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript\s*>/gi, ' ')
        .replace(/<template\b[^>]*>[\s\S]*?<\/template\s*>/gi, ' ')
        .replace(/<svg\b[^>]*>[\s\S]*?<\/svg\s*>/gi, ' ')
        .replace(/<(?:iframe|object|embed)\b[^>]*>[\s\S]*?<\/(?:iframe|object|embed)\s*>/gi, ' ');
}
/**
 * Collapse the blank space left behind by removals, without touching prose.
 *
 * @param html - the cleaned HTML source.
 * @returns the source with leftover blank runs collapsed.
 */
function collapseWhitespace(html) {
    return html
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/>\s{4,}</g, '><');
}
/**
 * Decide whether one candidate block is safe to remove.
 *
 * @param attributes - the element's raw attribute string.
 * @param inner - the element's inner HTML.
 * @param pageTextLength - visible text length of the whole page.
 * @param tagName - the element's tag name, lowercased.
 * @returns true only when the block is promotional and safely small.
 */
function shouldRemove(attributes, inner, pageTextLength, tagName) {
    if (STRUCTURAL_TAGS.has(tagName))
        return false;
    const promotional = isPromotionalValue(attributes);
    const callout = !promotional && isCallout(inner);
    if (!promotional && !callout)
        return false;
    const innerTextLength = textOf(inner).length;
    const tooLargeForPage = innerTextLength > pageTextLength * MAX_REMOVABLE_TEXT_SHARE;
    if (tooLargeForPage && innerTextLength > MAX_REMOVABLE_ABSOLUTE_CHARS)
        return false;
    if (countProseSentences(inner) > MAX_PROSE_SENTENCES)
        return false;
    return true;
}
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
export function cleanHtml(html) {
    const input = html;
    try {
        if (typeof input !== 'string' || input === '')
            return html;
        const source = stripNonContent(input);
        const pageTextLength = Math.max(1, textOf(source).length);
        // Deep nesting makes the per-tag scans quadratic, and the synchronous
        // loop would otherwise stall the host past any fetch timeout. Past the
        // budget the rest of the page simply stays uncleaned.
        const deadline = Date.now() + 1500;
        let examined = 0;
        let result = '';
        let flush = 0;
        let scan = 0;
        for (;;) {
            TAG_PATTERN.lastIndex = scan;
            const match = TAG_PATTERN.exec(source);
            if (!match)
                break;
            examined += 1;
            if ((examined & 31) === 0 && Date.now() > deadline)
                break;
            const tagName = (match[1] ?? '').toLowerCase();
            const startIndex = match.index;
            const innerStart = startIndex + match[0].length;
            if (VOID_TAGS.has(tagName) || /\/\s*$/.test(match[2] ?? '')) {
                scan = innerStart;
                continue;
            }
            const endIndex = findElementEnd(source, tagName, startIndex);
            if (endIndex === -1) {
                scan = innerStart;
                continue;
            }
            const closeStart = source.lastIndexOf('</', endIndex - 1);
            const inner = closeStart === -1 ? '' : source.slice(innerStart, closeStart);
            if (!shouldRemove(match[2] ?? '', inner, pageTextLength, tagName)) {
                scan = innerStart;
                continue;
            }
            result += source.slice(flush, startIndex);
            flush = endIndex;
            scan = endIndex;
        }
        return collapseWhitespace(result + source.slice(flush));
    }
    catch {
        return html;
    }
}
/** Exported for tests: the token lists and guards in use. */
export const internals = { PROMOTIONAL_TOKENS, CALLOUT_PATTERNS, MAX_REMOVABLE_TEXT_SHARE, MAX_PROSE_SENTENCES };
