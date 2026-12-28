/**
 * Destination classification and literal URL/IP scanning for the plugin audit.
 *
 * Literal hosts and addresses are reported with a coarse class; loopback,
 * private, reserved, multicast and documentation ranges are grouped as local,
 * while any other literal IPv4 or IPv6 address is a public peer.
 *
 * @module @kara/dsh-systemone-tools/plugin-audit/destinations
 */
import type { Destination } from './types.js';
/**
 * Whether an IPv4 literal is loopback, private, reserved or otherwise not a public peer.
 *
 * @param ip - the dotted quad.
 * @returns true when the address is not a public unicast destination.
 */
export declare function isPrivateOrLoopbackIpv4(ip: string): boolean;
/**
 * Whether a host name only ever names this machine or documentation space.
 *
 * @param host - the literal host from a URL.
 * @returns true for loopback, private, local and documentation hosts.
 */
export declare function isLocalOrDocumentationHost(host: string): boolean;
/**
 * Find literal destinations in one stripped source file.
 *
 * @param file - path relative to the package root.
 * @param stripped - comment-stripped source text.
 * @returns one destination finding per literal occurrence.
 */
export declare function scanDestinations(file: string, stripped: string): Destination[];
