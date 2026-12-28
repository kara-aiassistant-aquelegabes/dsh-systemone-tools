/**
 * Response doubles and fake answer extraction for the route tests.
 */
import type { RouteAnswer, RouteTestResponse } from './harness-types.ts';

/**
 * Drive the route handler with request and response doubles.
 *
 * @param handler - route handler.
 * @param pathname - request URL path and query.
 * @returns status and parsed JSON body.
 */
export function callRoute(
  handler: (req: unknown, res: unknown) => Promise<void>,
  pathname: string,
  method = 'GET',
): Promise<RouteAnswer> {
  return new Promise((resolve, reject) => {
    const req = { url: pathname, method, headers: { host: 'localhost' } };
    const res: RouteTestResponse = {
      statusCode: 0,
      headers: {},
      setHeader(name: string, value: string) {
        res.headers[name.toLowerCase()] = value;
      },
      end(body: string) {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(body) as Record<string, unknown> });
        } catch (error) {
          reject(error);
        }
      },
    };
    Promise.resolve(handler(req, res)).catch(reject);
  });
}

/**
 * Pull the JSON object that follows `#fake:` out of a state, brace-balanced.
 *
 * @param text - state sent to the provider.
 * @returns declared answer map or undefined.
 */
export function extractFake(text: string): Record<string, unknown> | undefined {
  const start = text.indexOf('#fake:');
  if (start === -1) return undefined;
  const open = text.indexOf('{', start);
  if (open === -1) return undefined;
  let depth = 0;
  let inString = false;
  for (let index = open; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (char === '\\') index += 1;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(open, index + 1)) as Record<string, unknown>;
        } catch {
          return undefined;
        }
      }
    }
  }
  return undefined;
}
