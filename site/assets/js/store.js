'use strict';

// Um codigo so, duas lojas. STORE_COUNTRY (variavel do servico) chega por /assets/js/store-env.js.
// Sem a variavel, ou com qualquer valor diferente de BR, a loja e a da Polonia.
window.WolfStore = (() => {
  const env = window.WOLF_STORE_ENV || {};
  const isBR = String(env.country || '').trim().toUpperCase() === 'BR';
  const apiUrl = String(env.apiUrl || '').trim().replace(/\/+$/, '');
  if (isBR) return {
    country: 'BR', isBR: true,
    // A loja BR nunca usa a API da Polonia: sem API_BASE_URL ela mostra erro de carregamento.
    apiBase: apiUrl,
    language: 'pt', languages: ['pt'], configFile: 'config/site.config.br.json',
    dateLocale: () => 'pt-BR', businessDays: true,
    instagramUrl: '', metaPixelId: '', showTestimonials: false,
    carriers: [['Correios', 'https://rastreamento.correios.com.br/app/index.php?objetos=']],
    payLogos: [['visa', 'Visa'], ['mastercard', 'Mastercard'], ['applepay', 'Apple Pay']],
    payNames: ['Pix', 'Boleto']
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
    payLogos: [['blik', 'BLIK'], ['visa', 'Visa'], ['mastercard', 'Mastercard'], ['discover', 'Discover'], ['p24', 'Przelewy24'], ['applepay', 'Apple Pay'], ['googlepay', 'Google Pay'], ['link', 'Link']],
    payNames: []
  };
})();
