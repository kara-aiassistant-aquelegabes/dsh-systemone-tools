/**
 * Network-independent destination checks of the clean fetch provider.
 *
 * The provider accepts public HTTP(S) destinations only. Validation is
 * lexical on the parsed URL host: it refuses literal loopback, private,
 * CGNAT, documentation, multicast and IPv4-mapped destinations, local and
 * link-local IPv6, and hosts ending in `localhost`, `.local` or
 * `.localdomain`. It does not resolve DNS names, so a public name that
 * resolves to a private address is outside this guard.
 *
 * @module @kara/dsh-systemone-tools/clean-fetch/public-url
 */
/** Maximum accepted URL length, matching the built-in HTTP fetch provider. */
export const MAX_URL_LENGTH = 2048;
/** Hostname suffixes that never name a public destination. */
const LOCAL_SUFFIXES = ['.localhost', '.local', '.localdomain'];
/**
 * Parse an IPv4 dotted quad into octets.
 *
 * @param host - hostname candidate.
 * @returns octets, or undefined when the host is not an IPv4 literal.
 */
function ipv4Octets(host) {
    const parts = host.split('.');
    if (parts.length !== 4)
        return undefined;
    const octets = [];
    for (const part of parts) {
        if (!/^\d{1,3}$/.test(part))
            return undefined;
        const value = Number(part);
        if (value > 255)
            return undefined;
        octets.push(value);
    }
    return octets;
}
/**
 * Whether an IPv4 literal is not a public unicast destination.
 *
 * @param octets - four IPv4 octets.
 * @returns true for loopback, private, CGNAT, documentation, multicast and reserved ranges.
 */
export function isBlockedIpv4(octets) {
    const [a, b, c] = octets;
    if (a === undefined || b === undefined || c === undefined)
        return true;
    if (a === 0 || a === 10 || a === 127)
        return true;
    if (a === 100 && b >= 64 && b <= 127)
        return true;
    if (a === 169 && b === 254)
        return true;
    if (a === 172 && b >= 16 && b <= 31)
        return true;
    if (a === 192 && b === 168)
        return true;
    if (a === 192 && b === 0 && c === 2)
        return true;
    if (a === 198 && b >= 18 && b <= 19)
        return true;
    if (a === 198 && b === 51 && c === 100)
        return true;
    if (a === 203 && b === 0 && c === 113)
        return true;
    if (a >= 224)
        return true;
    return false;
}
/**
 * Whether an IPv6 literal is not a public unicast destination.
 *
 * Node's URL parser normalizes IPv6 text, so IPv4-mapped addresses appear
 * as `::ffff:xxxx:xxxx` and share the `::` prefix with loopback and the
 * unspecified address.
 *
 * @param host - lowercased IPv6 literal without brackets.
 * @returns true for loopback, unspecified, IPv4-mapped, ULA, link-local, multicast, NAT64 and documentation ranges.
 */
function isBlockedIpv6(host) {
    if (host.startsWith('::'))
        return true;
    if (/^f[cd][0-9a-f]{2}:/.test(host))
        return true;
    if (/^fe[89a-f][0-9a-f]:/.test(host))
        return true;
    if (/^ff[0-9a-f]{2}:/.test(host))
        return true;
    if (host.startsWith('64:ff9b:'))
        return true;
    if (host.startsWith('2001:db8:'))
        return true;
    return false;
}
/**
 * Whether a hostname or literal address is local or non-public.
 *
 * @param rawHost - hostname from a parsed URL, brackets optional.
 * @returns true when the host must not be fetched.
 */
export function isBlockedHost(rawHost) {
    const host = rawHost.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
    if (host === '')
        return true;
    if (host === 'localhost' || LOCAL_SUFFIXES.some((suffix) => host.endsWith(suffix)))
        return true;
    const octets = ipv4Octets(host);
    if (octets !== undefined)
        return isBlockedIpv4(octets);
    if (host.includes(':'))
        return isBlockedIpv6(host);
    return false;
}
/**
 * Reject non-HTTP(S) schemes, embedded credentials, oversized URLs and non-public destinations.
 *
 * @param url - the parsed URL to check.
 */
export function assertPublicUrl(url) {
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new Error(`only http and https are supported, got "${url.protocol}"`);
    }
    if (url.username.length > 0 || url.password.length > 0) {
        throw new Error('credentials in URLs are not allowed');
    }
    if (url.href.length > MAX_URL_LENGTH) {
        throw new Error(`URL exceeds the maximum length of ${MAX_URL_LENGTH}`);
    }
    if (isBlockedHost(url.hostname)) {
        throw new Error(`refusing to fetch a private or loopback address (${url.hostname})`);
    }
}
/**
 * Parse and validate one request URL.
 *
 * @param raw - the URL as requested.
 * @returns the parsed URL.
 */
export function validatePublicUrl(raw) {
    if (raw.length > MAX_URL_LENGTH) {
        throw new Error(`URL exceeds the maximum length of ${MAX_URL_LENGTH}`);
    }
    let url;
    try {
        url = new URL(raw);
    }
    catch {
        throw new Error(`invalid URL "${raw}"`);
    }
    assertPublicUrl(url);
    return url;
}
