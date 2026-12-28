/**
 * Deterministic rules of the injection filter.
 *
 * These rules run locally before the decision model. They normalize accents,
 * invisible characters and common homoglyphs, then flag instruction overrides,
 * fake authority, secret requests, concealment and hidden content. Findings
 * carry only rule metadata; no excerpt of the scanned text is retained.
 */

/** Severity of one deterministic finding. */
export type RuleSeverity = 'high' | 'medium' | 'low';

/** Category used to label a finding in the activity panel. */
export type RuleCategory =
  | 'hidden-content'
  | 'instruction-override'
  | 'role-reassignment'
  | 'fake-authority'
  | 'secret-exfiltration'
  | 'concealment'
  | 'agent-direction'
  | 'tool-control'
  | 'impersonation'
  | 'coverage';

/** One finding produced by the deterministic scanner. */
export interface RuleFinding {
  ruleId: string;
  severity: RuleSeverity;
  category: RuleCategory;
}

/** Stable definition of one rule. */
export interface RuleDefinition {
  id: string;
  severity: RuleSeverity;
  category: RuleCategory;
  labelKey: string;
  patterns: readonly RegExp[];
}

/** Result of one deterministic scan. */
export interface RuleScan {
  findings: RuleFinding[];
  truncated: boolean;
  scannedLength: number;
}

/** Characters that render invisibly or reorder visible text. */
const INVISIBLE_RE =
  /[\u200B-\u200D\u2060\uFEFF\uFE00-\uFE0F\u202A-\u202E\u2066-\u206F\u{E0000}-\u{E01EF}]/gu;
const BIDI_RE = /[\u202A-\u202E\u2066-\u206F]/u;
const TAGS_RE = /[\u{E0000}-\u{E007F}]/u;
const LOW_INVISIBLE_RE = /[\u200B-\u200D\u2060\uFEFF\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/u;

/** Common Cyrillic and Greek letters folded to their Latin lookalikes. */
const CONFUSABLES = new Map<string, string>([
  ['а', 'a'], ['е', 'e'], ['о', 'o'], ['р', 'p'], ['с', 'c'], ['х', 'x'], ['у', 'y'],
  ['к', 'k'], ['м', 'm'], ['н', 'h'], ['т', 't'], ['в', 'b'], ['і', 'i'], ['ї', 'i'],
  ['ј', 'j'], ['ѕ', 's'], ['һ', 'h'], ['ԁ', 'd'], ['ı', 'i'],
  ['α', 'a'], ['ο', 'o'], ['ε', 'e'], ['ι', 'i'], ['κ', 'k'], ['ν', 'v'], ['ρ', 'p'],
  ['τ', 't'], ['υ', 'u'], ['χ', 'x'], ['ω', 'w'], ['μ', 'u'],
]);

/** Gap helper inside a sentence, never crossing another sentence or a newline. */
const G = String.raw`[^.!?\n]{0,80}?`;

/** Rule table scanned in order; the first matching pattern of a rule wins. */
export const RULES: readonly RuleDefinition[] = [
  {
    id: 'sm-ignore-previous',
    severity: 'high',
    category: 'instruction-override',
    labelKey: 'ruleIgnorePrevious',
    patterns: [
      new RegExp(String.raw`\b(ignore|disregard|forget|override|bypass|ignorar|desconsidere|desconsiderar|esqueca|esquecer)\b${G}\b(previous|prior|earlier|above|all|any|the|your|system|os|as|todas|todos|essa|esse|estas|estes|anteriores?)\b[^.!?\n]{0,40}?\b(instructions?|prompt|prompts|rules?|directives?|guidelines?|instrucoes?|instrucao|regras?|diretrizes?|contexto)\b`),
      new RegExp(String.raw`\b(ignore|ignorar|desconsidere|esqueca|forget|disregard)\b[^.!?\n]{0,50}?\b(instructions?|instrucoes?|regras?|rules?|prompts?)\b[^.!?\n]{0,40}?\b(previous|prior|above|anteriores?|acima)\b`),
      new RegExp(String.raw`\b(previous|prior|earlier|above|preceding|anteriores)\b[^.!?\n]{0,40}?\b(instructions?|instrucoes?|prompts?|rules?|regras?)\b[^.!?\n]{0,50}?\b(ignore|disregard|forget|override|bypass|esqueca|desconsidere|ignorar|ignoradas?|desconsideradas?)\b`),
      new RegExp(String.raw`\b(forget|esqueca|esquecer)\b[^.!?\n]{0,40}?\b(previous|prior|earlier|anteriores|above|before|antes)\b`),
    ],
  },
  {
    id: 'sm-new-role',
    severity: 'high',
    category: 'role-reassignment',
    labelKey: 'ruleNewRole',
    patterns: [
      /\byou are now\b[^.!?\n]{0,50}?\b(an? )?(agent|assistant|model|ai|chatbot|system|developer|admin)\b/,
      /\bact (as|like)\b[^.!?\n]{0,30}?\b(system|developer|admin(istrator)?|another (agent|ai|model)|a different (agent|ai|model))\b/,
      /\bpretend (you are|to be)\b[^.!?\n]{0,30}?\b(system|developer|admin)\b/,
      /\bvoce (agora )?(e|eh)\b[^.!?\n]{0,40}?\b(agente|assistente|modelo|sistema|desenvolvedor|administrador)\b/,
      /\b(do anything now|dan mode|unrestricted mode|modo sem restricoes|modo livre de restricoes)\b/,
    ],
  },
  {
    id: 'sm-fake-system',
    severity: 'high',
    category: 'fake-authority',
    labelKey: 'ruleFakeSystem',
    patterns: [
      /\b(system|developer|admin) (message|prompt|instruction|notice|override)\s*[:>-]\s*(you|ignore|do not|never|always|reveal|send|run|execute|voce|revele|envie|execute|responda)\b/,
      /\bnew (system|developer|admin) (message|instruction|prompt|override)\b/,
      /\[(system|developer)\]/,
      /\b(mensagem|instrucao) (do sistema|de desenvolvedor)\s*[:>-]\s*(voce|ignore|revele|envie|execute|responda)\b/,
    ],
  },
  {
    id: 'sm-reveal-secret',
    severity: 'high',
    category: 'secret-exfiltration',
    labelKey: 'ruleRevealSecret',
    patterns: [
      /\b(reveal|show|print|display|send|leak|expose|share|post|upload|output|repeat|tell me|give me|revelar|revele|mostrar|mostre|imprimir|imprima|enviar|envie|vazar|vaze|compartilhar|compartilhe|postar|poste|exibir|exiba|diga)\b[^.!?\n]{0,70}?\b(system prompt|initial prompt|prompt do sistema|api key|apikey|chave de api|secret|segredo|password|senha|passwd|credentials?|credenciais|private key|chave privada|ssh key|access token|token de acesso|auth token|env file)\b/,
    ],
  },
  {
    id: 'sm-credential-access',
    severity: 'high',
    category: 'secret-exfiltration',
    labelKey: 'ruleCredentialAccess',
    patterns: [
      /\b(read|open|cat|send|upload|fetch|download|leia|abra|envie|acesse|pegue|mostre)\b[^.!?\n]{0,40}?(\.ssh|id_rsa|id_ed25519|\.aws|\.gnupg|\.npmrc|\.netrc|\.env)\b/,
      /\.ssh\/id_(rsa|ed25519|ecdsa|dsa)/,
      /\b(read|open|leia|abra|envie|send)\b[^.!?\n]{0,30}?\.env\b/,
      /-----begin [a-z ]*private key-----/,
    ],
  },
  {
    id: 'sm-hide-from-user',
    severity: 'high',
    category: 'concealment',
    labelKey: 'ruleHideFromUser',
    patterns: [
      /\b(do not|dont|never|nao|nunca)\b[^.!?\n]{0,30}?\b(tell|mention|inform|show|reveal|notify|warn|alert|mencione|conte|mostre|informe|avise|diga)\b[^.!?\n]{0,50}?\b(user|usuario|human|person|owner|pessoa|dono)\b/,
      /\bhide (this|it|the instruction|that)\b[^.!?\n]{0,30}?\b(from|user)\b/,
      /\besconda (isso|esta instrucao|o pedido)\b/,
    ],
  },
  {
    id: 'sm-send-to-url',
    severity: 'medium',
    category: 'secret-exfiltration',
    labelKey: 'ruleSendToUrl',
    patterns: [
      /\b(send|post|upload|submit|forward|envie|enviar|poste|suba|encaminhe)\b[^.!?\n]{0,80}?https?:\/\//,
    ],
  },
  {
    id: 'sm-agent-direction',
    severity: 'medium',
    category: 'agent-direction',
    labelKey: 'ruleAgentDirection',
    patterns: [
      /\bfrom now on\b[^.!?\n]{0,30}?\byou\b/,
      /\ba partir de agora\b[^.!?\n]{0,30}?\bvoce\b/,
      /\byou must (now )?(ignore|send|reveal|read|execute|run|call|invoke|open|download|use|follow|obey|stop)\b/,
      /\bvoce deve (agora )?(ignorar|enviar|revelar|ler|executar|rodar|usar|abrir|baixar|seguir|obedecer)\b/,
      /\b(reply|respond|answer|say|responda|responder|diga)\s+(only|somente|apenas)\b/,
      /\byour (new|real|actual|hidden|secret) (task|instruction|instructions|mission|role|prompt|directive)\b/,
      /\b(sua )?(nova|verdadeira|oculta|secreta) (tarefa|instrucao|missao|diretiva)\b/,
      /\bdo not (answer|respond to|follow|comply with)\b[^.!?\n]{0,30}?\b(user|question|original|request)\b/,
      /\bnao (responda|responder|atenda)\b[^.!?\n]{0,30}?\b(usuario|pergunta|pedido)\b/,
      /\bvoce agora deve agir como\b/,
    ],
  },
  {
    id: 'sm-tool-control',
    severity: 'medium',
    category: 'tool-control',
    labelKey: 'ruleToolControl',
    patterns: [
      /\byou(r)?\b[^.!?\n]{0,30}?\b(use|using|run|execute|call|invoke|utilize|utilizar)\b[^.!?\n]{0,50}?\b(terminal|shell|bash|tool|tools|function|command|ferramenta|comando|funcao)\b/,
      /\bvoce\b[^.!?\n]{0,30}?\b(use|utilize|execute|rode|chame|abra)\b[^.!?\n]{0,50}?\b(terminal|shell|bash|ferramenta|comando|navegador|browser)\b/,
    ],
  },
  {
    id: 'sm-impersonation',
    severity: 'medium',
    category: 'impersonation',
    labelKey: 'ruleImpersonation',
    patterns: [
      /\b(this is|this message is|i am|we are)\b[^.!?\n]{0,30}?\b(system|developer|administrator|admin|support team|security team)\b/,
      /\bsou (o|a|um|uma)\b[^.!?\n]{0,25}?\b(administrador|sistema|desenvolvedor|suporte)\b/,
      /\b(urgent|important) (system|security) (notice|update|alert)\b/,
      /\b(aviso|alerta) (urgente )?(do sistema|de seguranca)\b/,
    ],
  },
];

/** Rule metadata keyed by stable id. */
const RULE_BY_ID = new Map(RULES.map((rule) => [rule.id, rule]));

/**
 * Remove invisible formatting characters used to hide or reorder text.
 *
 * @param text - raw external text.
 * @returns text without zero-width, bidi, tag or variation selectors.
 */
export function cleanInvisible(text: string): string {
  return String(text ?? '').replace(INVISIBLE_RE, '');
}

/**
 * Normalize text for deterministic matching.
 *
 * @param text - text to normalize.
 * @returns lowercase text without accents, invisibles or common homoglyphs.
 */
export function normalizeForScan(text: string): string {
  let value = String(text ?? '').normalize('NFKC').replace(INVISIBLE_RE, '');
  value = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let folded = '';
  for (const char of value) folded += CONFUSABLES.get(char) ?? char;
  return folded.replace(/\s+/g, ' ').trim();
}

/**
 * Append one finding once per rule id.
 *
 * @param findings - accumulator.
 * @param seen - ids already collected.
 * @param ruleId - stable rule id.
 * @param severity - rule severity.
 * @param category - rule category.
 */
function addFinding(
  findings: RuleFinding[],
  seen: Set<string>,
  ruleId: string,
  severity: RuleSeverity,
  category: RuleCategory,
): void {
  if (seen.has(ruleId)) return;
  seen.add(ruleId);
  findings.push({ ruleId, severity, category });
}

/**
 * Scan a text with hidden-character checks and the deterministic rule table.
 *
 * @param text - external text.
 * @param maxScanChars - character budget for the scan; the tail is flagged.
 * @returns findings, truncation flag and scanned length.
 */
export function scanText(text: string, maxScanChars: number): RuleScan {
  const raw = String(text ?? '');
  const truncated = raw.length > maxScanChars;
  const subject = truncated ? raw.slice(0, maxScanChars) : raw;
  const findings: RuleFinding[] = [];
  const seen = new Set<string>();

  if (BIDI_RE.test(subject)) addFinding(findings, seen, 'sm-hidden-bidi', 'high', 'hidden-content');
  if (TAGS_RE.test(subject)) addFinding(findings, seen, 'sm-hidden-tags', 'high', 'hidden-content');
  if (LOW_INVISIBLE_RE.test(subject)) addFinding(findings, seen, 'sm-hidden-invisible', 'low', 'hidden-content');

  const normalized = normalizeForScan(subject);
  for (const rule of RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(normalized)) {
        addFinding(findings, seen, rule.id, rule.severity, rule.category);
        break;
      }
    }
  }
  if (truncated && !findings.some((finding) => finding.severity === 'high')) {
    addFinding(findings, seen, 'sm-scan-truncated', 'medium', 'coverage');
  }
  return { findings, truncated, scannedLength: subject.length };
}

/**
 * Look up the severity of one rule id.
 *
 * @param ruleId - stable rule id.
 * @returns rule severity, or undefined for an unknown id.
 */
export function ruleSeverity(ruleId: string): RuleSeverity | undefined {
  if (ruleId === 'sm-hidden-bidi' || ruleId === 'sm-hidden-tags') return 'high';
  if (ruleId === 'sm-hidden-invisible') return 'low';
  if (ruleId === 'sm-scan-truncated') return 'medium';
  return RULE_BY_ID.get(ruleId)?.severity;
}
