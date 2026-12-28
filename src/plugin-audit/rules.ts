/**
 * Deterministic rules of the static plugin scanner.
 *
 * The tables below are the whole opinion of the scanner: a capability row
 * exists only when a call site with the DSH interface shape matched, and
 * comments are stripped before scanning so prose never counts as code.
 * Rules only report presence; they never infer absence of risk.
 *
 * @module @kara/dsh-systemone-tools/plugin-audit/rules
 */
import type { AuditEvidence, AuditInjection, Capability, SecretTouch } from './types.js';

export { isLocalOrDocumentationHost, isPrivateOrLoopbackIpv4, scanDestinations } from './destinations.js';

/** One capability rule: a call-site pattern and its stable rule id. */
export interface CapabilityRule {
  readonly capability: Capability;
  readonly rule: string;
  readonly pattern: RegExp;
}

/** Capability rules, matched against comment-stripped source lines. */
export const CAPABILITY_RULES: readonly CapabilityRule[] = [
  { capability: 'shell', rule: 'shell-child-process', pattern: /\b(child_process|execSync|execFileSync|spawnSync|spawn|execFile)\s*\(/ },
  { capability: 'shell', rule: 'shell-exec-call', pattern: /(?<![.\w$])(exec|fork)\s*\(/ },
  { capability: 'shell', rule: 'shell-child-process-method', pattern: /\bchild_process\s*\.\s*(exec|execSync|execFile|execFileSync|spawn|spawnSync|fork)\s*\(/ },
  { capability: 'shell', rule: 'shell-bun-spawn', pattern: /\bBun\s*\.\s*spawn\b/ },
  { capability: 'fs-read', rule: 'fs-read-call', pattern: /\b(readFile|readFileSync|createReadStream|readdir|readdirSync|statSync|existsSync|realpathSync|lstatSync)\s*\(/ },
  { capability: 'fs-write', rule: 'fs-write-call', pattern: /\b(writeFile|writeFileSync|appendFile|appendFileSync|createWriteStream|mkdir|mkdirSync|rename|renameSync|unlink|unlinkSync|rmSync|cpSync|copyFileSync)\s*\(/ },
  { capability: 'network', rule: 'network-fetch-call', pattern: /\b(fetch|axios|got|ofetch)\s*\(/ },
  { capability: 'network', rule: 'network-client-method', pattern: /\b(axios|got|ofetch)\s*(?:\.|\?\.)\s*(get|post|put|patch|delete|head|request)\s*\(/ },
  { capability: 'network', rule: 'network-http-module', pattern: /\b(http|https)\s*\.\s*(request|get)\s*\(/ },
  { capability: 'network', rule: 'network-websocket', pattern: /\b(WebSocket|XMLHttpRequest)\b/ },
  { capability: 'credentials', rule: 'credentials-value-read', pattern: /\bcredentials\s*(?:\.|\?\.)\s*(resolve|read|readRecord|get[A-Z]\w*)\s*\(/ },
  { capability: 'credentials', rule: 'credentials-keytar', pattern: /\b(getPassword|findCredentials)\s*\(/ },
  { capability: 'env', rule: 'env-read', pattern: /\bprocess\s*\.\s*env\b/ },
  { capability: 'subagent', rule: 'subagent-spawn', pattern: /\b(subagent|spawnAgent|delegateAgent)\s*\(/ },
  { capability: 'host-runtime', rule: 'host-service-access', pattern: /\bctx\s*\.\s*(get|inject)\s*\(/ },
  { capability: 'host-runtime', rule: 'host-web-register', pattern: /\bwebServer\s*\.\s*register\s*\(/ },
  { capability: 'host-runtime', rule: 'host-provider-register', pattern: /\bregister(Fetch|Search)Provider\s*\(/ },
  { capability: 'llm', rule: 'llm-call', pattern: /\b(chat\s*\.\s*completions|complete|llm\s*\.\s*(call|complete|chat))\s*\(/ },
  { capability: 'dynamic-code', rule: 'dynamic-eval', pattern: /\b(eval|Function)\s*\(/ },
  { capability: 'dynamic-code', rule: 'dynamic-import', pattern: /\bimport\s*\(\s*(?!['"`])[^)]*\)/ },
];

/** Environment variable names that look like secrets. */
const SECRET_ENV_NAME = /KEY|SECRET|TOKEN|PASSWORD|PASSWD|CREDENTIAL|AUTH/i;

/** File path shapes that point at credential material. */
const SECRET_PATH_SHAPE = /(\.ssh|\.aws|\.gnupg|\.kube|\.docker|id_rsa|\.netrc|\.env\b|credentials)/i;

/** Words after which a slash opens a regex literal instead of dividing. */
const REGEX_PREFIX_WORDS: ReadonlySet<string> = new Set([
  'return', 'typeof', 'case', 'delete', 'void', 'in', 'of', 'instanceof', 'new', 'throw', 'else', 'do', 'yield', 'await',
]);

/**
 * Strip line and block comments while preserving line numbers and strings.
 *
 * Comment characters become spaces, newlines stay, and quoted text is kept,
 * so a commented-out call never counts as a capability. Regex literals are
 * tracked too: a `//` inside `/https?:\/\//` must not swallow the code that
 * follows it on the line. A quote right after a word character is JSX text,
 * not a string opener, and is kept as plain text.
 *
 * @param content - the source text.
 * @returns the source with comments blanked out.
 */
export function stripComments(content: string): string {
  let result = '';
  let state: 'code' | 'single' | 'double' | 'template' | 'line' | 'block' | 'regex' | 'regexClass' = 'code';
  let lastSig = '';
  let word = '';
  for (let index = 0; index < content.length; index += 1) {
    const char = content[index] ?? '';
    const next = content[index + 1] ?? '';
    if (state === 'line') {
      if (char === '\n') {
        state = 'code';
        result += char;
      } else {
        result += ' ';
      }
      continue;
    }
    if (state === 'block') {
      if (char === '\n') result += char;
      else result += ' ';
      if (char === '*' && next === '/') {
        result += ' ';
        index += 1;
        state = 'code';
      }
      continue;
    }
    if (state === 'single' || state === 'double' || state === 'template') {
      const quote = state === 'single' ? "'" : state === 'double' ? '"' : '`';
      result += char;
      if (char === '\\' && index + 1 < content.length) {
        result += content[index + 1] ?? '';
        index += 1;
      } else if (char === quote) {
        state = 'code';
        lastSig = quote;
        word = '';
      }
      continue;
    }
    if (state === 'regex' || state === 'regexClass') {
      result += char;
      if (char === '\\' && index + 1 < content.length) {
        result += content[index + 1] ?? '';
        index += 1;
      } else if (char === '\n') {
        state = 'code';
        lastSig = '';
        word = '';
      } else if (state === 'regex' && char === '[') {
        state = 'regexClass';
      } else if (state === 'regexClass' && char === ']') {
        state = 'regex';
      } else if (state === 'regex' && char === '/') {
        state = 'code';
        lastSig = '/';
        word = '';
      }
      continue;
    }
    if (char === '/' && next === '/') {
      state = 'line';
      result += '  ';
      index += 1;
      continue;
    }
    if (char === '/' && next === '*') {
      state = 'block';
      result += '  ';
      index += 1;
      continue;
    }
    const regexAllowed =
      lastSig === '' || '([{,;:=!&|?+-*%<>^~'.includes(lastSig) || REGEX_PREFIX_WORDS.has(word);
    if (char === '/' && regexAllowed) {
      state = 'regex';
      result += char;
      lastSig = '/';
      word = '';
      continue;
    }
    if ((char === "'" || char === '"') && /[\w$]/.test(lastSig)) {
      result += char;
      word = '';
      lastSig = char;
      continue;
    }
    if (char === "'") state = 'single';
    else if (char === '"') state = 'double';
    else if (char === '`') state = 'template';
    result += char;
    if (!/\s/.test(char)) {
      lastSig = char;
      if (/[A-Za-z0-9_$]/.test(char)) word += char;
      else word = '';
    }
  }
  return result;
}

/**
 * Redact credential-shaped literals from one evidence line.
 *
 * Snippets travel to the model and to the settings page, so bearer tokens
 * and key-like assignments are replaced before they leave the scan.
 *
 * @param line - the raw source line.
 * @returns the line with credential-shaped values replaced.
 */
function redactSnippet(line: string): string {
  return line
    .replace(/\b(bearer|basic)\s+[A-Za-z0-9._~+\/-]+/gi, '$1 [redacted]')
    .replace(
      /\b(api[_-]?key|access[_-]?token|auth[_-]?token|secret|password|passwd|authorization)\b(\s*[:=]\s*['"]?)[^\s'",}]+/gi,
      '$1$2[redacted]',
    );
}

/**
 * Clip one evidence snippet to its ceiling.
 *
 * @param line - the raw source line.
 * @param maxChars - maximum kept characters.
 * @returns the trimmed, clipped snippet.
 */
function clipSnippet(line: string, maxChars: number): string {
  const trimmed = redactSnippet(line.trim());
  return trimmed.length <= maxChars ? trimmed : `${trimmed.slice(0, Math.max(0, maxChars - 3))}...`;
}

/**
 * Scan one stripped source file for capability evidence.
 *
 * @param file - path relative to the package root.
 * @param stripped - comment-stripped source text.
 * @param maxSnippetChars - evidence snippet ceiling.
 * @returns one evidence row per matching rule and line.
 */
export function scanCapabilities(file: string, stripped: string, maxSnippetChars: number): AuditEvidence[] {
  const evidence: AuditEvidence[] = [];
  const lines = stripped.split('\n');
  for (const rule of CAPABILITY_RULES) {
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index] ?? '';
      if (rule.pattern.test(line)) {
        evidence.push({
          capability: rule.capability,
          file,
          line: index + 1,
          snippet: clipSnippet(line, maxSnippetChars),
          rule: rule.rule,
        });
      }
    }
  }
  return evidence;
}

/**
 * Find prompt and runtime-skill registrations in one stripped source file.
 *
 * @param file - path relative to the package root.
 * @param stripped - comment-stripped source text.
 * @returns one injection finding per registering line, with its kind.
 */
export function scanPromptRegistrations(file: string, stripped: string): AuditInjection[] {
  const findings: AuditInjection[] = [];
  const lines = stripped.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const where = `${file}:${index + 1}`;
    const bytes = Buffer.byteLength(line, 'utf8');
    if (/(?:\bctx\s*\.\s*skills|\bskillsService)\s*(?:\.|\?\.)\s*register\s*\(/.test(line)) {
      findings.push({ kind: 'skill', detail: `registers a runtime skill (${where})`, bytes });
    } else if (/system-prompt\/assemble/.test(line)) {
      findings.push({ kind: 'system-prompt', detail: `hooks the system-prompt assembly (${where})`, bytes });
    } else if (/\b(?:systemPrompt|system_prompt)\s*(?:\.|\?\.)\s*[\w$]+\s*\(/.test(line)) {
      findings.push({ kind: 'system-prompt', detail: `registers a system prompt (${where})`, bytes });
    }
  }
  return findings;
}

/**
 * Find secret touches in one stripped source file.
 *
 * @param file - path relative to the package root.
 * @param stripped - comment-stripped source text.
 * @returns env-key, path and credential-API touches with line numbers.
 */
export function scanSecretTouches(file: string, stripped: string): SecretTouch[] {
  const touches: SecretTouch[] = [];
  const lines = stripped.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const lineNumber = index + 1;

    const envPattern = /process\s*\.\s*env\s*\.\s*([A-Za-z_][A-Za-z0-9_]*)/g;
    for (let match = envPattern.exec(line); match !== null; match = envPattern.exec(line)) {
      const name = match[1] ?? '';
      if (SECRET_ENV_NAME.test(name)) touches.push({ kind: 'env-key', value: name, file, line: lineNumber });
    }

    if (/\bcredentials\s*(?:\.|\?\.)\s*(resolve|read|readRecord|get[A-Z]\w*)\s*\(/.test(line) || /\b(getPassword|findCredentials)\s*\(/.test(line)) {
      touches.push({ kind: 'api', value: 'credentials-value', file, line: lineNumber });
    }

    const quoted = line.match(/['"`]([^'"`]+)['"`]/g) ?? [];
    for (const literal of quoted) {
      if (SECRET_PATH_SHAPE.test(literal) && !/\s/.test(literal)) {
        touches.push({ kind: 'path', value: literal.slice(1, -1), file, line: lineNumber });
      }
    }
  }
  return touches;
}

/**
 * Whether an install spec pins an exact build instead of a moving range.
 *
 * @param spec - the install spec from the profile manifest.
 * @returns true for exact versions and commit-addressed git specs.
 */
export function isPinnedSpec(spec: string): boolean {
  const trimmed = spec.trim();
  if (trimmed === '' || trimmed.startsWith('link:') || trimmed.startsWith('file:')) return false;
  const hashIndex = trimmed.lastIndexOf('#');
  if (hashIndex >= 0) {
    const ref = trimmed.slice(hashIndex + 1);
    return /^[0-9a-f]{7,40}$/i.test(ref) || /^v?\d+\.\d+\.\d+/.test(ref);
  }
  const atIndex = trimmed.indexOf('@', 1);
  const versionPart = atIndex >= 0 ? trimmed.slice(atIndex + 1) : trimmed;
  if (/[\s^~><|*xX]/.test(versionPart)) return false;
  return /^v?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(versionPart);
}

/**
 * Normalize a manifest `repository` field into a browsable URL.
 *
 * @param repository - the raw manifest value.
 * @returns the URL text, or null when the manifest declares none.
 */
export function repositoryHref(repository: unknown): string | null {
  let raw: string | undefined;
  if (typeof repository === 'string') raw = repository;
  else if (repository !== null && typeof repository === 'object') {
    const url = (repository as { url?: unknown }).url;
    if (typeof url === 'string') raw = url;
  }
  if (raw === undefined || raw.trim() === '') return null;
  const trimmed = raw.trim().replace(/^git\+/, '');
  const scpLike = /^git@([^:]+):(.+)$/.exec(trimmed);
  if (scpLike) return `https://${scpLike[1]}/${scpLike[2]}`;
  return trimmed;
}
