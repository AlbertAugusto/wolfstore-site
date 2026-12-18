'use strict';

// Um codigo so, duas lojas. STORE_COUNTRY (variavel do servico) chega por /assets/js/store-env.js.
// Sem a variavel, ou com qualquer valor diferente de BR, a loja e a da Polonia.
const wolfBase = (() => {
  const env = window.WOLF_STORE_ENV || {};
  const isBR = String(env.country || '').trim().toUpperCase() === 'BR';
  const apiUrl = String(env.apiUrl || '').trim().replace(/\/+$/, '');
  if (isBR) return {
    country: 'BR', isBR: true,
    // A loja BR nunca usa a API da Polonia: sem API_BASE_URL ela mostra erro de carregamento.
    apiBase: apiUrl,
    language: 'pt', languages: ['pt'], configFile: 'config/site.config.br.json',
    dateLocale: () => 'pt-BR', businessDays: true,
    // Instagram do Brasil: valor de reserva, caso a API nao responda (a API usa INSTAGRAM_URL quando responde).
    instagramUrl: 'https://www.instagram.com/wolfstore.brl', metaPixelId: '', showTestimonials: true,
    // Avaliacoes da loja BR: arquivos proprios (nunca os clientes da Polonia). Com "demo": true aparecem marcadas como EXEMPLO.
    testimonialsFile: 'data/testimonials.br.json', testimonialsExampleFile: 'data/testimonials.example.br.json',
    carriers: [['Correios', 'https://rastreamento.correios.com.br/app/index.php?objetos=']],
    // Meios do checkout BR: Pix, cartao (Visa, Mastercard, Discover) e Google Pay. Sem boleto e sem Apple Pay.
    payLogos: [['pix', 'Pix'], ['visa', 'Visa'], ['mastercard', 'Mastercard'], ['discover', 'Discover'], ['googlepay', 'Google Pay']],
    payNames: []
  };
  return {
    country: 'PL', isBR: false,
    apiBase: apiUrl || 'https://n8n-wolfstore-api.sulcxk.easypanel.host',
    language: 'pl', languages: ['pl', 'en'], configFile: 'config/site.config.json',
    dateLocale: language => language === 'en' ? 'en-GB' : 'pl-PL', businessDays: false,
    instagramUrl: 'https://www.instagram.com/wolfstore.pl', metaPixelId: '2337779186512631', showTestimonials: true,
    // Paginas de rastreio das principais transportadoras da Polonia, ja com o numero quando o site delas permite.
    carriers: [
      ['InPost', 'https://inpost.pl/sledzenie-przesylek?number='],
      ['DPD', 'https://tracktrace.dpd.com.pl/parcelDetails?p1='],
      ['DHL', 'https://www.dhl.com/pl-pl/home/tracking.html?tracking-id='],
      ['Poczta Polska', 'https://emonitoring.poczta-polska.pl/?numer='],
      ['ORLEN Paczka', 'https://www.orlenpaczka.pl/sledz-paczke/?numer='],
      ['GLS', 'https://gls-group.com/PL/pl/sledzenie-paczek?match=']
    ],
    payLogos: [['blik', 'BLIK'], ['visa', 'Visa'], ['mastercard', 'Mastercard'], ['p24', 'Przelewy24'], ['applepay', 'Apple Pay'], ['link', 'Link']],
    payNames: []
  };
})();

// ---------------------------------------------------------------------------
// Enderecos em portugues (somente loja BR). Na Polonia as duas funcoes abaixo nao mudam nada.
// Os arquivos do site continuam com nome polones; so o endereco que o cliente ve muda.
//   href(texto)  traduz um link interno: "sklep?cat=korki&typ=campo" -> "loja?categoria=chuteiras&tipo=campo"
//   query()      le o endereco da pagina e devolve os nomes internos de volta (tipo -> typ, etc.)
// Enderecos antigos (em polones) continuam funcionando: o servidor redireciona (ver 40-loja-br.sh).
// ---------------------------------------------------------------------------
window.WolfStore = (() => {
  const store = wolfBase;
  if (!store.isBR) {
    store.href = value => value;
    store.query = () => new URLSearchParams(location.search);
    return store;
  }
  const PATHS = {
    'sklep': 'loja', 'produkt': 'produto', 'koszyk': 'carrinho', 'platnosc': 'pagamento',
    'sukces': 'sucesso', 'anulowano': 'cancelado', 'informacje': 'informacoes', 'sledzenie': 'rastreio',
    'prawo/regulamin': 'legal/termos', 'prawo/polityka-prywatnosci': 'legal/privacidade',
    'prawo/cookies': 'legal/cookies', 'prawo/zwroty-i-reklamacje': 'legal/trocas-e-devolucoes',
    'prawo/dostawa-i-platnosc': 'legal/entrega-e-pagamento', 'prawo/kontakt': 'legal/contato',
    'prawo/odstapienie-od-umowy': 'legal/direito-de-arrependimento'
  };
  const KEYS = {cat: 'categoria', typ: 'tipo', size: 'tamanho', brand: 'marca', top: 'destaques', q: 'busca', nr: 'pedido'};
  const VALUES = {cat: {korki: 'chuteiras'}};
  const invert = map => Object.fromEntries(Object.entries(map).map(([a, b]) => [b, a]));
  const BACK_KEYS = invert(KEYS);
  const BACK_VALUES = {cat: invert(VALUES.cat)};

  function href(value) {
    if (typeof value !== 'string' || !value || /^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(value)) return value;
    const match = value.match(/^((?:\.{0,2}\/)*)([^?#]*)(\?[^#]*)?(#.*)?$/);
    if (!match) return value;
    const [, lead, path, search = '', hash = ''] = match;
    const newPath = PATHS[path] || path;
    let newSearch = search;
    if (search.length > 1) {
      const out = new URLSearchParams();
      new URLSearchParams(search).forEach((v, k) => out.append(KEYS[k] || k, (VALUES[k] || {})[v] || v));
      newSearch = '?' + out.toString();
    }
    return lead + newPath + newSearch + hash;
  }

  function query() {
    const out = new URLSearchParams();
    new URLSearchParams(location.search).forEach((v, k) => {
      const key = BACK_KEYS[k] || k;
      out.append(key, (BACK_VALUES[key] || {})[v] || v);
    });
    return out;
  }

  // Os links e formularios sao criados pelo JavaScript em varios lugares; aqui todos passam pela mesma traducao.
  function localize(root) {
    const nodes = root.matches ? [root, ...root.querySelectorAll('a[href], form[action]')] : [];
    nodes.forEach(node => {
      const attr = node.tagName === 'FORM' ? 'action' : node.tagName === 'A' ? 'href' : null;
      const current = attr && node.getAttribute(attr);
      if (!current) return;
      const next = href(current);
      if (next !== current) node.setAttribute(attr, next);
    });
  }
  localize(document.documentElement);
  new MutationObserver(records => records.forEach(record => {
    if (record.type === 'attributes') localize(record.target);
    else record.addedNodes.forEach(node => { if (node.nodeType === 1) localize(node); });
  })).observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'action']});

  // Busca e filtros da pagina inicial: o navegador montaria o endereco com os nomes internos, entao montamos o certo.
  document.addEventListener('submit', event => {
    const form = event.target;
    if (event.defaultPrevented || !form || form.tagName !== 'FORM' || form.getAttribute('action') !== 'loja') return;
    event.preventDefault();
    const params = new URLSearchParams();
    new FormData(form).forEach((v, k) => { if (typeof v === 'string' && v !== '') params.append(k, v); });
    const text = params.toString();
    location.assign(href('sklep' + (text ? '?' + text : '')));
  });

  store.href = href;
  store.query = query;
  return store;
})();
