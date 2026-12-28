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

/** One literal URL in source, with scheme and host (or bracketed IPv6) captured. */
const URL_LITERAL = /\b(https?):\/\/(\[[^\]\s]+\]|[A-Za-z0-9.\-]+(?::\d+)?)/gi;

/** One literal IPv4 address in source. */
const IPV4_LITERAL = /\b(\d{1,3}(?:\.\d{1,3}){3})\b/g;

/**
 * Build a dotted quad from the two 16-bit groups of an IPv4-mapped address.
 *
 * @param first - high 16 bits.
 * @param second - low 16 bits.
 * @returns the dotted quad.
 */
function ipv4FromHextets(first: number, second: number): string {
  return `${first >> 8}.${first & 0xff}.${second >> 8}.${second & 0xff}`;
}

/**
 * Whether an IPv4 literal is loopback, private, reserved or otherwise not a public peer.
 *
 * @param ip - the dotted quad.
 * @returns true when the address is not a public unicast destination.
 */
export function isPrivateOrLoopbackIpv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)) return false;
  const first = Number(parts[0]);
  const second = Number(parts[1]);
  const third = Number(parts[2]);
  if (first === 0 || first === 10 || first === 127) return true;
  if (first === 100 && second >= 64 && second <= 127) return true;
  if (first === 169 && second === 254) return true;
  if (first === 172 && second >= 16 && second <= 31) return true;
  if (first === 192 && second === 168) return true;
  if (first === 192 && second === 0 && (third === 0 || third === 2)) return true;
  if (first === 192 && second === 88 && third === 99) return true;
  if (first === 198 && (second === 18 || second === 19)) return true;
  if (first === 198 && second === 51 && third === 100) return true;
  if (first === 203 && second === 0 && third === 113) return true;
  if (first >= 224) return true;
  return false;
}

/**
 * Whether an IPv6 literal is loopback, link-local, unique-local, multicast,
 * documentation or an IPv4-mapped private address.
 *
 * @param host - lowercased IPv6 host without brackets.
 * @returns true when the address is not a public unicast destination.
 */
function isPrivateOrReservedIpv6(host: string): boolean {
  if (host === '::1' || host === '::' || host === '0:0:0:0:0:0:0:1' || host === '0:0:0:0:0:0:0:0') return true;
  if (host.startsWith('::ffff:')) {
    const mapped = host.slice('::ffff:'.length);
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(mapped)) return isPrivateOrLoopbackIpv4(mapped);
    const groups = mapped.split(':');
    if (groups.length === 2 && groups.every((group) => /^[0-9a-f]{1,4}$/i.test(group))) {
      const first = Number.parseInt(groups[0] ?? '', 16);
      const second = Number.parseInt(groups[1] ?? '', 16);
      return isPrivateOrLoopbackIpv4(ipv4FromHextets(first, second));
    }
    return false;
  }
  if (host.startsWith('2001:db8:')) return true;
  const firstGroup = host.split(':')[0] ?? '';
  if (!/^[0-9a-f]{1,4}$/i.test(firstGroup)) return false;
  const first = Number.parseInt(firstGroup, 16);
  if (first >= 0xfe80 && first <= 0xfebf) return true;
  if (first >= 0xfc00 && first <= 0xfdff) return true;
  if (first >= 0xff00 && first <= 0xffff) return true;
  return false;
}

/**
 * Whether a host name only ever names this machine or documentation space.
 *
 * @param host - the literal host from a URL.
 * @returns true for loopback, private, local and documentation hosts.
 */
export function isLocalOrDocumentationHost(host: string): boolean {
  const lower = host.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (lower === 'localhost' || lower === 'localdomain') return true;
  if (lower.endsWith('.localhost') || lower.endsWith('.local') || lower.endsWith('.localdomain')) return true;
  if (/\.(example|invalid|test)$/.test(lower)) return true;
  if (lower.includes(':')) return isPrivateOrReservedIpv6(lower);
  return isPrivateOrLoopbackIpv4(lower);
}

/**
 * Find literal destinations in one stripped source file.
 *
 * @param file - path relative to the package root.
 * @param stripped - comment-stripped source text.
 * @returns one destination finding per literal occurrence.
 */
export function scanDestinations(file: string, stripped: string): Destination[] {
  const findings: Destination[] = [];
  const lines = stripped.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    URL_LITERAL.lastIndex = 0;
    for (let match = URL_LITERAL.exec(line); match !== null; match = URL_LITERAL.exec(line)) {
      const scheme = match[1] ?? 'https';
      const hostPort = match[2] ?? '';
      const bracketed = hostPort.startsWith('[');
      const host = (bracketed ? hostPort.slice(1, hostPort.indexOf(']')) : hostPort.split(':')[0] ?? hostPort).toLowerCase();
      const isIpv6 = bracketed || host.includes(':');
      const kind: Destination['kind'] = isLocalOrDocumentationHost(host)
        ? 'loopback'
        : isIpv6
          ? 'ip'
          : scheme === 'http'
            ? 'http-host'
            : 'https-host';
      findings.push({ kind, value: host, file, line: index + 1 });
    }
    IPV4_LITERAL.lastIndex = 0;
    for (let match = IPV4_LITERAL.exec(line); match !== null; match = IPV4_LITERAL.exec(line)) {
      const ip = match[1] ?? '';
      if (!/^\d+\.\d+\.\d+\.\d+$/.test(ip)) continue;
      findings.push({ kind: isPrivateOrLoopbackIpv4(ip) ? 'private-ip' : 'ip', value: ip, file, line: index + 1 });
    }
  }
  return findings;
}
