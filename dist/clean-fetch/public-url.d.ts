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
export declare const MAX_URL_LENGTH = 2048;
/**
 * Whether an IPv4 literal is not a public unicast destination.
 *
 * @param octets - four IPv4 octets.
 * @returns true for loopback, private, CGNAT, documentation, multicast and reserved ranges.
 */
export declare function isBlockedIpv4(octets: readonly number[]): boolean;
/**
 * Whether a hostname or literal address is local or non-public.
 *
 * @param rawHost - hostname from a parsed URL, brackets optional.
 * @returns true when the host must not be fetched.
 */
export declare function isBlockedHost(rawHost: string): boolean;
/**
 * Reject non-HTTP(S) schemes, embedded credentials, oversized URLs and non-public destinations.
 *
 * @param url - the parsed URL to check.
 */
export declare function assertPublicUrl(url: URL): void;
/**
 * Parse and validate one request URL.
 *
 * @param raw - the URL as requested.
 * @returns the parsed URL.
 */
export declare function validatePublicUrl(raw: string): URL;
