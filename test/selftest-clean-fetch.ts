/**
 * Clean fetch checks: HTML filter and fetch provider, all offline.
 *
 * The provider is driven with an injected fake fetch, so no network and no
 * provider credit are spent. The G1-shaped fixture mirrors the page the
 * standalone plugin was built for.
 */
import { cleanHtml, stripNonContent } from '../dist/clean-fetch/clean-html.js';
import {
  CLEAN_FETCH_PROVIDER_ID,
  CleanFetchProvider,
  DEFAULT_CLEAN_FETCH_LIMITS,
  type CleanFetchLimits,
  type FetchFn,
} from '../dist/clean-fetch/provider.js';
import { Config, resetJudgeCache } from '../dist/index.js';
import { resetLiveConfig } from '../dist/live.js';
import type { FetchResponseLike } from '../dist/clean-fetch/provider.js';
import { applyPlugin, createFakeContext } from './harness.ts';
import type { SelftestEnv } from './selftest-conclusion.ts';

/** Minimal response shape the fake fetch returns. */
interface FakeResponseLike {
  status: number;
  headers: { get(name: string): string | null };
  body: { cancel(): Promise<void> };
  arrayBuffer(): Promise<ArrayBuffer>;
}

/** Build one fake response from a body text and headers. */
function fakeResponse(status: number, body: string | Uint8Array, headers: Record<string, string>): FakeResponseLike {
  const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : body;
  return {
    status,
    headers: {
      get(name: string) {
        return headers[name.toLowerCase()] ?? null;
      },
    },
    body: { cancel: async () => {} },
    async arrayBuffer() {
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    },
  };
}

/** Wrap a responder in a fetch function that counts its calls. */
function fakeFetchOf(responder: (url: string, call: number) => FakeResponseLike): { fetchFn: FetchFn; calls: () => number } {
  let calls = 0;
  /** Count one call and answer it through the responder. */
  const fetchFn: FetchFn = async (input) => {
    calls += 1;
    return responder(String(input), calls);
  };
  return { fetchFn, calls: () => calls };
}

/** G1-shaped article page with promotional furniture around the prose. */
const ARTICLE_HTML = `<!doctype html>
<html><head><title>Incêndio em supermercado</title><style>.x{color:red}</style></head>
<body><main class="has-smart-container-ad">
<article>
<h1>Incêndio atinge supermercado em BH</h1>
<p>A Defesa Civil interditou o prédio nesta sexta-feira (4).</p>
<aside class="publicidade"><p>Anuncie aqui</p></aside>
<div class="newsletter-box"><h3>Receba as notícias</h3><p>Inscreva-se na nossa newsletter.</p></div>
<div class="content"><p>Segundo o Corpo de Bombeiros, uma pessoa foi encontrada morta.</p>
<div class="ad-slot"><p>Compre agora</p></div>
<p>Outras 14 pessoas precisaram de atendimento médico.</p></div>
<p><a href="https://wa.me/x">✅Clique aqui e entre no canal do g1 no WhatsApp</a></p>
<p>Agora no g1</p>
<p>A identidade da vítima ainda não foi divulgada.</p>
<div class="promo-app"><p>Baixe o app do g1</p></div>
<script>var tracker = 1;</script>
<!-- comentário qualquer -->
<svg><text>svg text</text></svg>
<footer><p>Copyright Globo</p></footer>
</article>
</main></body></html>`;

/**
 * Run the clean fetch checks.
 *
 * @param env - shared selftest environment; only the failures list is used.
 */
export async function runCleanFetchChecks(env: Pick<SelftestEnv, 'failures'>): Promise<void> {
  const { failures } = env;
  /** Record one failed assertion. */
  const check = (name: string, condition: boolean, detail = ''): void => {
    if (!condition) failures.push({ name, problems: [detail || 'assertion failed'] });
  };

  // The filter removes promotion and keeps the article.
  const cleaned = cleanHtml(ARTICLE_HTML);
  check('clean-html removes the advertising block', !/Anuncie aqui/.test(cleaned));
  check('clean-html removes the newsletter box', !/newsletter-box/i.test(cleaned));
  check('clean-html removes the ad slot', !/ad-slot/i.test(cleaned));
  check('clean-html removes the WhatsApp callout', !/Clique aqui/.test(cleaned));
  check('clean-html removes the Agora no g1 marker', !/Agora no g1/.test(cleaned));
  check('clean-html removes the app bar text', !/Baixe o app/.test(cleaned));
  check('clean-html keeps the headline', /Incêndio atinge supermercado/.test(cleaned));
  check('clean-html keeps the first paragraph', /Defesa Civil interditou/.test(cleaned));
  check('clean-html keeps the middle paragraph', /Outras 14 pessoas/.test(cleaned));
  check('clean-html keeps the last paragraph', /identidade da vítima/.test(cleaned));
  check('clean-html keeps the main landmark', /has-smart-container-ad/.test(cleaned));

  // Non-content markup never becomes text and goes first.
  const stripped = stripNonContent(ARTICLE_HTML);
  check('strip removes scripts', !/tracker/.test(stripped));
  check('strip removes comments', !/comentário qualquer/.test(stripped));
  check('strip removes inline svg', !/svg text/.test(stripped));

  // Guards: a large block or a prose block is structure, never removed.
  const longLabels = Array.from({ length: 30 }, (_, index) => `<span>${'promo '.repeat(20)}${index}</span>`).join('');
  const bigPromo = `<html><body><article><p>${'Texto jornalístico comum sobre o trânsito da cidade nesta manhã. '.repeat(8)}</p><div class="publicidade">${longLabels}</div><p>${'Outro parágrafo com informação útil para o leitor da cidade. '.repeat(8)}</p></article></body></html>`;
  check('clean-html keeps a promo block above the size guard', /promo 29/.test(cleanHtml(bigPromo)));
  const prosePromo = `<html><body><article><p>${'Frase curta. '.repeat(10)}</p><div class="publicidade"><p>Um primeiro fato importante foi confirmado pela assessoria da empresa responsável pelo serviço.</p><p>Um segundo fato relevante foi apurado pela reportagem durante a tarde desta terça-feira.</p><p>Um terceiro detalhe foi acrescentado pelo porta-voz em nota oficial enviada ao jornal.</p></div><p>${'Frase curta. '.repeat(10)}</p></article></body></html>`;
  check('clean-html keeps a block with prose sentences', /porta-voz em nota oficial/.test(cleanHtml(prosePromo)));

  // Attribute-name lookalikes, role protection and closing punctuation guards.
  const lookalikeHtml = `<html><body><article><p>Frase curta de texto comum sobre a cidade.</p><div data-id="newsletter" class="content"><p>Conteúdo legítimo com data-id.</p></div><div data-class="ad-slot"><p>Conteúdo legítimo com data-class.</p></div><div role="main" class="newsletter-box"><p>Conteúdo com role main.</p></div><div class="newsletter-box"><p>Bloco promocional removido.</p></div></article></body></html>`;
  const lookalikeOut = cleanHtml(lookalikeHtml);
  check(
    'clean-html keeps data-id and data-class lookalikes',
    /Conteúdo legítimo com data-id/.test(lookalikeOut) && /Conteúdo legítimo com data-class/.test(lookalikeOut),
  );
  check('clean-html keeps a role main protected block', /Conteúdo com role main/.test(lookalikeOut));
  check('clean-html still removes the real newsletter box', !/Bloco promocional removido/.test(lookalikeOut));
  const sentenceCallout = cleanHtml('<html><body><article><p>Clique aqui para saber mais.</p></article></body></html>');
  check('clean-html keeps a callout-like sentence ending in punctuation', /Clique aqui para saber mais\./.test(sentenceCallout));

  // Robustness: the filter never throws and returns the input on failure.
  check('clean-html of empty text', cleanHtml('') === '');
  check('clean-html of plain text', cleanHtml('apenas texto') === 'apenas texto');
  check('clean-html of unbalanced tag', typeof cleanHtml('<div class="publicidade">sem fim') === 'string');
  check('clean-html of null does not throw', (() => { try { cleanHtml(null as unknown as string); return true; } catch { return false; } })());

  // A hostile deeply nested page must stay within the cleaning time budget.
  const nested = `<html><body><article>${'<div>'.repeat(2000)}<p>DEEPMARKER</p>${'</div>'.repeat(2000)}</article></body></html>`;
  const nestedStart = Date.now();
  const nestedOut = cleanHtml(nested);
  const nestedElapsed = Date.now() - nestedStart;
  check('clean-html stays within its time budget on deep nesting', nestedElapsed < 5000, `${nestedElapsed}ms`);
  check('clean-html keeps the deep marker text', /DEEPMARKER/.test(nestedOut));

  // Provider identity and availability follow the switch.
  const { fetchFn } = fakeFetchOf(() => fakeResponse(200, ARTICLE_HTML, { 'content-type': 'text/html; charset=utf-8' }));
  const offProvider = new CleanFetchProvider({ limits: DEFAULT_CLEAN_FETCH_LIMITS, isEnabled: () => false, fetchFn });
  check('provider id is stable', offProvider.id === CLEAN_FETCH_PROVIDER_ID && offProvider.id === 'systemone-clean-http');
  check('provider unavailable while disabled', offProvider.available() === false);
  const onProvider = new CleanFetchProvider({ limits: DEFAULT_CLEAN_FETCH_LIMITS, isEnabled: () => true, fetchFn });
  check('provider available while enabled', onProvider.available() === true);

  // End to end: HTML is cleaned before it reaches the caller.
  const fetched = await onProvider.fetch({ url: 'https://g1.globo.com/mg/noticia/teste.ghtml' });
  check('provider returns status 200', fetched.statusCode === 200);
  check('provider returns html kind', fetched.body.kind === 'html');
  check('provider keeps the final url', fetched.url.startsWith('https://g1.globo.com/'));
  check('provider body has no promotion', !/Clique aqui|Agora no g1|Baixe o app/.test(fetched.body.content));
  check('provider body keeps the article', /Defesa Civil interditou/.test(fetched.body.content));

  // Charset decoding follows the declared charset.
  const latin1 = new Uint8Array(Buffer.from('café da manhã', 'latin1'));
  const charsetFetch = fakeFetchOf(() => fakeResponse(200, latin1, { 'content-type': 'text/html; charset=iso-8859-1' }));
  const charsetProvider = new CleanFetchProvider({ limits: DEFAULT_CLEAN_FETCH_LIMITS, fetchFn: charsetFetch.fetchFn });
  const charsetResult = await charsetProvider.fetch({ url: 'https://example.test/cafe' });
  check('provider decodes the declared charset', /café da manhã/.test(charsetResult.body.content));

  // Non-textual bodies are refused instead of buffered.
  const binaryFetch = fakeFetchOf(() => fakeResponse(200, 'PNGDATA', { 'content-type': 'image/png' }));
  const binaryProvider = new CleanFetchProvider({ limits: DEFAULT_CLEAN_FETCH_LIMITS, fetchFn: binaryFetch.fetchFn });
  let binaryRefused = false;
  try {
    await binaryProvider.fetch({ url: 'https://example.test/img.png' });
  } catch {
    binaryRefused = true;
  }
  check('provider refuses a non-textual content type', binaryRefused);

  // Byte cap refuses an oversized body.
  const smallLimits: CleanFetchLimits = { ...DEFAULT_CLEAN_FETCH_LIMITS, maxResponseBytes: 64 };
  const smallProvider = new CleanFetchProvider({ limits: smallLimits, fetchFn });
  let oversizedRefused = false;
  try {
    await smallProvider.fetch({ url: 'https://g1.globo.com/big' });
  } catch {
    oversizedRefused = true;
  }
  check('provider refuses a body above the byte cap', oversizedRefused);

  // The character cap applies after cleaning, so promotion does not spend it.
  const truncLimits: CleanFetchLimits = { ...DEFAULT_CLEAN_FETCH_LIMITS, maxBodyChars: 120 };
  const truncProvider = new CleanFetchProvider({ limits: truncLimits, fetchFn });
  const truncated = await truncProvider.fetch({ url: 'https://g1.globo.com/mg/noticia/teste.ghtml' });
  check('truncated flag is set at the char cap', truncated.truncated === true);
  check('char cap keeps article text, not promotion', /Incêndio/.test(truncated.body.content) && !/publicidade|Anuncie/.test(truncated.body.content) && truncated.body.content.length <= 120);

  // Same-origin redirects are followed; cross-origin ones are refused.
  const redirectFetch = fakeFetchOf((_url, call) =>
    call === 1
      ? fakeResponse(302, '', { location: '/nova-pagina' })
      : fakeResponse(200, '<html><body><p>Destino final da notícia.</p></body></html>', { 'content-type': 'text/html' }),
  );
  const redirectProvider = new CleanFetchProvider({ limits: DEFAULT_CLEAN_FETCH_LIMITS, fetchFn: redirectFetch.fetchFn });
  const redirected = await redirectProvider.fetch({ url: 'https://example.test/antiga' });
  check('same-origin redirect is followed', /Destino final/.test(redirected.body.content));
  check('final url after redirect', redirected.url === 'https://example.test/nova-pagina');
  const crossFetch = fakeFetchOf(() => fakeResponse(302, '', { location: 'https://outro.example/x' }));
  const crossProvider = new CleanFetchProvider({ limits: DEFAULT_CLEAN_FETCH_LIMITS, fetchFn: crossFetch.fetchFn });
  let crossRefused = false;
  try {
    await crossProvider.fetch({ url: 'https://example.test/antiga' });
  } catch {
    crossRefused = true;
  }
  check('cross-origin redirect is refused', crossRefused);
  const credentialRedirectFetch = fakeFetchOf(() =>
    fakeResponse(302, '', { location: 'https://user:secret@example.test/destino' }),
  );
  const credentialRedirectProvider = new CleanFetchProvider({
    limits: DEFAULT_CLEAN_FETCH_LIMITS,
    fetchFn: credentialRedirectFetch.fetchFn,
  });
  let credentialRedirectRefused = false;
  try {
    await credentialRedirectProvider.fetch({ url: 'https://example.test/antiga' });
  } catch {
    credentialRedirectRefused = true;
  }
  check('redirect with embedded credentials is refused', credentialRedirectRefused);

  // Private destinations are refused before any request is made.
  for (const [label, badUrl] of [
    ['loopback', 'http://127.0.0.1/'],
    ['localhost', 'http://localhost/'],
    ['trailing dot localhost', 'http://localhost./'],
    ['trailing dot subdomain', 'http://foo.localhost./'],
    ['localdomain', 'http://localhost.localdomain/'],
    ['private network', 'http://192.168.0.1/'],
    ['ipv6 link-local', 'http://[fe80::1]/'],
    ['ipv6 unique local', 'http://[fc00::1]/'],
    ['ipv6 multicast', 'http://[ff02::1]/'],
    ['ipv6 documentation', 'http://[2001:db8::1]/'],
    ['ipv4 mapped ipv6', 'http://[::ffff:127.0.0.1]/'],
    ['cgnat', 'http://100.64.0.1/'],
    ['benchmark range', 'http://198.18.0.1/'],
    ['multicast ipv4', 'http://224.0.0.1/'],
    ['nat64', 'http://[64:ff9b::7f00:1]/'],
    ['subdomain localhost', 'http://foo.localhost/'],
    ['unspecified ipv6', 'http://[::]/'],
    ['embedded credentials', 'https://user:secret@example.test/'],
    ['url above the length cap', `https://example.test/${'a'.repeat(2100)}`],
    ['file scheme', 'file:///etc/passwd'],
    ['invalid url', 'not-a-url'],
  ] as const) {
    const guardFetch = fakeFetchOf(() => fakeResponse(200, 'x', { 'content-type': 'text/html' }));
    const guardProvider = new CleanFetchProvider({ limits: DEFAULT_CLEAN_FETCH_LIMITS, fetchFn: guardFetch.fetchFn });
    let refused = false;
    try {
      await guardProvider.fetch({ url: badUrl });
    } catch {
      refused = true;
    }
    check(`provider refuses ${label}`, refused && guardFetch.calls() === 0);
  }
  const publicV6Fetch = fakeFetchOf(() => fakeResponse(200, '<html><body><p>IPv6 ok</p></body></html>', { 'content-type': 'text/html' }));
  const publicV6Provider = new CleanFetchProvider({ limits: DEFAULT_CLEAN_FETCH_LIMITS, fetchFn: publicV6Fetch.fetchFn });
  const publicV6 = await publicV6Provider.fetch({ url: 'https://[2606:4700:4700::1111]/' });
  check('provider allows a public ipv6 destination', /IPv6 ok/.test(publicV6.body.content) && publicV6Fetch.calls() === 1);

  // The timeout aborts a slow fetch.
  const slowFetch: FetchFn = (_input, init) =>
    new Promise((_resolve, reject) => {
      const signal = (init as { signal?: AbortSignal } | undefined)?.signal;
      signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true });
    });
  const slowProvider = new CleanFetchProvider({
    limits: { ...DEFAULT_CLEAN_FETCH_LIMITS, timeoutMs: 20 },
    fetchFn: slowFetch,
  });
  let timedOut = false;
  try {
    await slowProvider.fetch({ url: 'https://example.test/lenta' });
  } catch {
    timedOut = true;
  }
  check('provider times out a slow fetch', timedOut);

  // The byte cap is enforced while streaming, without buffering the body.
  let streamCancelled = false;
  /** Answer with a chunked reader body that refuses buffering. */
  const streamFetch: FetchFn = async () =>
    ({
      status: 200,
      headers: { get: (name: string) => (name.toLowerCase() === 'content-type' ? 'text/html' : null) },
      body: {
        cancel: async () => {
          streamCancelled = true;
        },
        getReader() {
          let index = 0;
          const chunks = [new Uint8Array(600), new Uint8Array(600), new Uint8Array(600)];
          return {
            async read(): Promise<{ done: boolean; value?: Uint8Array }> {
              const value = chunks[index];
              index += 1;
              return value === undefined ? { done: true } : { done: false, value };
            },
            async cancel(): Promise<void> {
              streamCancelled = true;
            },
          };
        },
      },
      async arrayBuffer(): Promise<ArrayBuffer> {
        throw new Error('streaming path must not buffer the body');
      },
    }) as unknown as FetchResponseLike;
  const streamProvider = new CleanFetchProvider({
    limits: { ...DEFAULT_CLEAN_FETCH_LIMITS, maxResponseBytes: 1000 },
    fetchFn: streamFetch,
  });
  let streamRefused = false;
  try {
    await streamProvider.fetch({ url: 'https://example.test/big' });
  } catch {
    streamRefused = true;
  }
  check('provider enforces the byte cap while streaming', streamRefused && streamCancelled);

  // The provider registers on the web service and leaves with the plugin.
  resetLiveConfig();
  resetJudgeCache();
  const webCtx = createFakeContext();
  applyPlugin(webCtx, Config({ cleanFetch: { enabled: true } }));
  const registeredProvider = webCtx.web.providers.get('systemone-clean-http');
  check('clean fetch provider registers on the web service', registeredProvider !== undefined);
  check('registered provider is available when enabled', registeredProvider?.available() === true);
  webCtx.dispose();
  check('disposing the plugin unregisters the provider', webCtx.web.providers.has('systemone-clean-http') === false);
  resetLiveConfig();
}
