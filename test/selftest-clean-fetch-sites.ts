/**
 * Clean fetch checks for layouts beyond the G1-shaped fixture.
 *
 * The filter is site-agnostic: each fixture below mimics the furniture of
 * a different news layout with invented copy, fully offline, and asserts
 * that promotion goes away while headlines and article prose survive.
 */
import { cleanHtml } from '../dist/clean-fetch/clean-html.js';
import {
  CleanFetchProvider,
  DEFAULT_CLEAN_FETCH_LIMITS,
  type FetchFn,
  type FetchResponseLike,
} from '../dist/clean-fetch/provider.js';
import type { SelftestEnv } from './selftest-conclusion.ts';

/** Minimal response shape the fake fetch returns. */
interface FakeResponseLike {
  status: number;
  headers: { get(name: string): string | null };
  body: { cancel(): Promise<void> };
  arrayBuffer(): Promise<ArrayBuffer>;
}

/** Build one fake response from a body text and headers. */
function fakeResponse(status: number, body: string, headers: Record<string, string>): FakeResponseLike {
  const bytes = new TextEncoder().encode(body);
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
function fakeFetchOf(responder: (url: string, call: number) => FakeResponseLike): {
  fetchFn: FetchFn;
  calls: () => number;
} {
  let calls = 0;
  /** Count one call and answer it through the responder. */
  const fetchFn: FetchFn = async (input) => {
    calls += 1;
    return responder(String(input), calls);
  };
  return { fetchFn, calls: () => calls };
}

/** BBC-shaped page: headline classes must survive while the rail goes. */
const BBC_HTML = `<!doctype html>
<html><body><header class="banner"><p>Site masthead</p></header>
<main><article>
<h2 class="promo-text">Council approves housing plan after long debate</h2>
<p>The council voted late on Tuesday after a session that lasted more than six hours at the chamber.</p>
<div class="adverts"><p>Advertisement</p></div>
<p><a href="https://example.test/channel">✅ Clique aqui e entre no canal</a></p>
<p>Residents who attended the session said the decision was expected after months of public consultation.</p>
</article></main></body></html>`;

/** UOL/Folha-shaped page: ad network containers and subscription furniture. */
const PORTAL_HTML = `<!doctype html>
<html><body><main><article>
<h1>Prefeitura anuncia novo plano de obras para o centro da cidade</h1>
<p>A prefeitura anunciou nesta segunda-feira um novo pacote de obras para o centro da cidade.</p>
<ins class="adsbygoogle" style="display:block"></ins>
<div id="div-gpt-ad-1690000000000-0"><p>Publicidade</p></div>
<form class="newsletter-form"><p>Assine já e receba as notícias</p></form>
<div data-ad-slot="/1234/home"><p>Anuncie aqui</p></div>
<p>O pacote inclui reforma de calçadas, iluminação pública e a recuperação de três praças históricas.</p>
<p>Segundo a administração municipal, as obras começam no próximo mês e seguem até o fim do ano.</p>
</article></main></body></html>`;

/** English news page: sponsored blocks and generic call-to-action lines. */
const ENGLISH_HTML = `<!doctype html>
<html><body><main><article>
<h1>City council approves new housing plan after long debate</h1>
<p>The council approved the plan late on Tuesday after a session that lasted more than six hours.</p>
<div class="advertisement"><p>Buy now from our sponsor</p></div>
<div class="sponsored-content"><p>Sponsored</p></div>
<p>Sign up for our newsletter</p>
<p>Read more</p>
<p>Follow us on social media</p>
<p>Residents who attended the session said the decision was expected after months of consultation.</p>
</article></main></body></html>`;

/** G1-shaped mini page: the landmark and the prose must survive. */
const G1_MINI_HTML = `<!doctype html>
<html><body><main class="has-smart-container-ad"><article>
<p>A Defesa Civil interditou o prédio nesta sexta-feira (4).</p>
<p>Agora no g1</p>
<div class="publicidade"><p>Anuncie aqui</p></div>
<p>A identidade da vítima ainda não foi divulgada pelas autoridades locais.</p>
</article></main></body></html>`;

/** Ad attribute shapes: bare or valued data-ad* marks promotion, false stays. */
const AD_ATTRIBUTES_HTML = `<!doctype html>
<html><body><main class="has-smart-container-ad"><article>
<h1 class="promo-text">Parque municipal reabre depois de obras de recuperação</h1>
<p>O parque municipal reabriu nesta quinta-feira depois de seis meses de obras de recuperação.</p>
<p>Segundo a prefeitura, a reforma incluiu novos banheiros, iluminação e a troca de toda a rede elétrica do local.</p>
<div data-ad><p>Marcador booleano</p></div>
<div data-ad-client><p>Cliente booleano</p></div>
<div data-ad-client="ca-pub-1234567890"><p>Cliente com valor</p></div>
<div data-ad-slot="topo"><p>Slot com valor</p></div>
<div data-advertisement><p>Publicidade booleana</p></div>
<div data-ad="false"><p>Marcador falso</p></div>
<div data-ad-client="FALSE"><p>Cliente falso</p></div>
<div data-address="Rua A"><p>Endereço preservado</p></div>
<p>Moradores que passaram pelo parque aprovaram a reforma e pediram mais segurança à noite.</p>
</article></main></body></html>`;

/** Attribute-name boundaries and landmark roles: lookalikes and landmarks stay. */
const ATTRIBUTE_GUARD_HTML = `<!doctype html>
<html><body><main class="has-smart-container-ad"><article>
<h1>Conselho aprova plano habitacional depois de longo debate</h1>
<p>O conselho aprovou o plano na noite de terça-feira depois de uma sessão de mais de seis horas.</p>
<div data-id="newsletter" class="content"><p>Bloco com data-id preservado</p></div>
<div data-class="ad-slot"><p>Bloco com data-class preservado</p></div>
<div role="main" class="newsletter-box"><p>Conteúdo principal preservado</p></div>
<div class="newsletter-box"><p>Caixa de newsletter removida</p></div>
<p>Assine o manifesto pela educação pública.</p>
<p>Ouça o depoimento das testemunhas na íntegra.</p>
<p>Assine já e receba as notícias</p>
<p>Moradores que participaram da audiência pediram mais prazo para analisar o texto.</p>
</article></main></body></html>`;

/**
 * Run the wider-sites clean fetch checks.
 *
 * @param env - shared selftest environment; only the failures list is used.
 */
export async function runCleanFetchSiteChecks(env: Pick<SelftestEnv, 'failures'>): Promise<void> {
  const { failures } = env;
  /** Record one failed assertion. */
  const check = (name: string, condition: boolean, detail = ''): void => {
    if (!condition) failures.push({ name, problems: [detail || 'assertion failed'] });
  };

  // BBC shape: headline class and masthead survive, rail and callout go.
  const bbc = cleanHtml(BBC_HTML);
  check('sites bbc keeps promo-text headline', /Council approves housing plan/.test(bbc));
  check('sites bbc keeps masthead', /Site masthead/.test(bbc));
  check('sites bbc keeps article prose', /Residents who attended/.test(bbc));
  check('sites bbc removes adverts rail', !/Advertisement/.test(bbc));
  check('sites bbc removes click-here callout', !/Clique aqui/.test(bbc));

  // Portal shape: network containers, GPT slot and newsletter form go.
  const portal = cleanHtml(PORTAL_HTML);
  check('sites portal keeps headline', /Prefeitura anuncia novo plano/.test(portal));
  check('sites portal keeps article prose', /reforma de calçadas/.test(portal));
  check('sites portal removes adsbygoogle container', !/adsbygoogle/.test(portal));
  check('sites portal removes gpt slot', !/div-gpt-ad/.test(portal));
  check('sites portal removes newsletter form', !/Assine já/.test(portal));
  check('sites portal removes data-ad-slot block', !/Anuncie aqui/.test(portal));

  // English shape: sponsored furniture and generic callouts go.
  const english = cleanHtml(ENGLISH_HTML);
  check('sites english keeps headline', /City council approves/.test(english));
  check('sites english keeps article prose', /Residents who attended/.test(english));
  check('sites english removes advertisement block', !/Buy now from our sponsor/.test(english));
  check('sites english removes sponsored block', !/Sponsored/.test(english));
  check('sites english removes sign-up callout', !/Sign up for our newsletter/.test(english));
  check('sites english removes read-more callout', !/Read more/.test(english));
  check('sites english removes follow-us callout', !/Follow us on social media/.test(english));

  // G1 shape: landmark and prose survive, marker and ad go.
  const g1 = cleanHtml(G1_MINI_HTML);
  check('sites g1 keeps main landmark', /has-smart-container-ad/.test(g1));
  check('sites g1 keeps article prose', /identidade da vítima/.test(g1));
  check('sites g1 removes agora marker', !/Agora no g1/.test(g1));
  check('sites g1 removes publicidade block', !/Anuncie aqui/.test(g1));

  // Boolean data-ad* attributes mark promotion; explicit false and lookalikes stay.
  const adAttrs = cleanHtml(AD_ATTRIBUTES_HTML);
  check('sites ad attrs keeps main landmark', /has-smart-container-ad/.test(adAttrs));
  check('sites ad attrs keeps promo-text headline', /Parque municipal reabre/.test(adAttrs));
  check('sites ad attrs keeps article prose', /Moradores que passaram/.test(adAttrs));
  check('sites ad attrs removes bare data-ad block', !/Marcador booleano/.test(adAttrs));
  check('sites ad attrs removes bare data-ad-client block', !/Cliente booleano/.test(adAttrs));
  check('sites ad attrs removes valued data-ad-client block', !/Cliente com valor/.test(adAttrs));
  check('sites ad attrs removes valued data-ad-slot block', !/Slot com valor/.test(adAttrs));
  check('sites ad attrs removes bare data-advertisement block', !/Publicidade booleana/.test(adAttrs));
  check('sites ad attrs keeps data-ad false block', /Marcador falso/.test(adAttrs));
  check('sites ad attrs keeps data-ad-client false block', /Cliente falso/.test(adAttrs));
  check('sites ad attrs keeps data-address lookalike', /Endereço preservado/.test(adAttrs));

  // Attribute names match exactly and landmark roles protect; prose callouts stay.
  const guards = cleanHtml(ATTRIBUTE_GUARD_HTML);
  check('sites guards keeps data-id lookalike', /Bloco com data-id preservado/.test(guards));
  check('sites guards keeps data-class lookalike', /Bloco com data-class preservado/.test(guards));
  check('sites guards keeps role main landmark', /Conteúdo principal preservado/.test(guards));
  check('sites guards removes class newsletter box', !/Caixa de newsletter removida/.test(guards));
  check('sites guards keeps sentence callout starting with assine', /Assine o manifesto/.test(guards));
  check('sites guards keeps sentence callout starting with ouça', /Ouça o depoimento/.test(guards));
  check('sites guards removes label callout assine ja', !/Assine já/.test(guards));
  check('sites guards keeps article prose', /Moradores que participaram/.test(guards));
  check('sites guards keeps main landmark', /has-smart-container-ad/.test(guards));

  // False-positive guards on the new shapes.
  const longLead =
    'Leia mais sobre a decisão do tribunal, que manteve a liminar e determinou o prazo de dez dias para a prefeitura apresentar os documentos completos do processo administrativo.';
  const leadPage = `<html><body><article><h1>Decisão sobre o orçamento</h1><div class="content"><p>${longLead}</p><p>Um segundo fato relevante foi apurado pela reportagem durante a tarde desta terça-feira junto ao tribunal.</p></div></article></body></html>`;
  check('sites keeps prose starting with leia mais', /decisão do tribunal/.test(cleanHtml(leadPage)));

  const bigAdLabels = Array.from({ length: 40 }, (_, index) => `<span>advertisement ${index} </span>`).join('');
  const bigAd = `<html><body><article><p>Texto curto.</p><div class="advertisement">${bigAdLabels}</div><p>Outro texto curto.</p></article></body></html>`;
  check('sites keeps an oversized promotional block', /advertisement 39/.test(cleanHtml(bigAd)));

  const proseAd =
    '<html><body><article><p>Frase curta.</p><div class="advertisement">' +
    '<p>Um primeiro fato importante foi confirmado pela assessoria da empresa responsável pelo serviço.</p>' +
    '<p>Um segundo fato relevante foi apurado pela reportagem durante a tarde desta terça-feira.</p>' +
    '<p>Um terceiro detalhe foi acrescentado pelo porta-voz em nota oficial enviada ao jornal.</p>' +
    '</div><p>Frase curta.</p></article></body></html>';
  check('sites keeps a block carrying prose sentences', /porta-voz em nota oficial/.test(cleanHtml(proseAd)));

  // The provider cleans non-G1 origins too, and caps after cleaning.
  const { fetchFn } = fakeFetchOf(() => fakeResponse(200, ENGLISH_HTML, { 'content-type': 'text/html; charset=utf-8' }));
  const provider = new CleanFetchProvider({ limits: DEFAULT_CLEAN_FETCH_LIMITS, fetchFn });
  const fetched = await provider.fetch({ url: 'https://example.test/news/story' });
  check('sites provider cleans a non-g1 origin', !/Advertisement|Sponsored|Sign up/.test(fetched.body.content));
  check('sites provider keeps article on a non-g1 origin', /Residents who attended/.test(fetched.body.content));

  const capped = new CleanFetchProvider({
    limits: { ...DEFAULT_CLEAN_FETCH_LIMITS, maxBodyChars: 200 },
    fetchFn,
  });
  const truncated = await capped.fetch({ url: 'https://example.test/news/story' });
  check('sites provider cap applies after cleaning', truncated.truncated === true && truncated.body.content.length <= 200);
  check('sites provider cap keeps article head', /City council approves/.test(truncated.body.content));
}
