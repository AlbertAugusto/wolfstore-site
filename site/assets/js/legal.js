'use strict';

// Render legal copy as text so translations and configuration remain data, not markup.
(() => {
  const page = document.body.dataset.legalPage;
  const root = '../';
  const readLanguage = () => {
    try { return localStorage.getItem('wolf.language'); } catch { return null; }
  };
  let config, language, t;
  const node = (tag, text, className = '') => {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;
    return item;
  };
  const link = (label, href) => {
    const a = node('a', label);
    a.href = href;
    return a;
  };
  function fill(value) {
    if (typeof value === 'string') return value.replace(/\{\{(\w+)\}\}/g, (_, key) => {
      const days = Number(config.shipping.deliveryMaxDays);
      const replacements = {
        delivery_weeks: new Intl.NumberFormat(language, {maximumFractionDigits:2,roundingMode:'ceil'}).format(days / 7),
        delivery_days: String(config.shipping.deliveryMaxDays), seller: config.brand.seller,
        address: config.brand.address, email: config.brand.email,
        nip: config.brand.nip || t('nip')
      };
      return Object.hasOwn(replacements, key) ? replacements[key] : `{{${key}}}`;
    });
    if (Array.isArray(value)) return value.map(fill);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fill(item)]));
    return value;
  }
  function sectionContent(section) {
    const article = node('section', undefined, 'legal-section');
    if (section.heading) article.append(node('h2', section.heading));
    (section.paragraphs || []).forEach(copy => article.append(node('p', copy)));
    if (section.items?.length) {
      const list = node('ul');
      section.items.forEach(copy => list.append(node('li', copy)));
      article.append(list);
    }
    if (section.review) {
      const note = node('aside', undefined, 'legal-review');
      note.append(node('strong', t('legalReviewLabel')), node('p', section.review));
      article.append(note);
    }
    return article;
  }
  function addSellerDetails(parent) {
    const box = node('section', undefined, 'seller-details');
    box.append(node('h2', t('legalSeller')));
    box.append(node('p', config.brand.seller), node('p', config.brand.address));
    const email = link(config.brand.email, `mailto:${config.brand.email}`);
    box.append(email, node('p', config.brand.nip ? t('nipValue', {value: config.brand.nip}) : t('nip')));
    parent.append(box);
  }
  function form() {
    const form = node('form', undefined, 'withdrawal-form');
    form.noValidate = false;
    const fields = [
      ['name','text',true], ['address','text',true], ['email','email',true],
      ['orderNumber','text',true], ['productName','text',true], ['receivedDate','date',false], ['declarationDate','date',true]
    ];
    fields.forEach(([key, type, required]) => {
      const label = node('label', t(`withdrawalForm.${key}`), 'legal-field');
      const input = node('input'); input.type = type; input.name = key; input.autocomplete = key === 'email' ? 'email' : key === 'name' ? 'name' : 'off';
      if (required) input.required = true;
      label.append(input); form.append(label);
    });
    const confirm = node('label', undefined, 'legal-checkbox');
    const checkbox = node('input'); checkbox.type = 'checkbox'; checkbox.name = 'withdrawalConfirm'; checkbox.required = true;
    confirm.append(checkbox, node('span', t('withdrawalForm.confirm'))); form.append(confirm);
    const submit = node('button', t('withdrawalForm.prepare'), 'primary'); submit.type = 'submit'; form.append(submit);
    form.append(node('p', t('withdrawalForm.note'), 'muted'));
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const values = new FormData(form);
      const body = [
        `${t('withdrawalForm.name')}: ${values.get('name')}`,
        `${t('withdrawalForm.address')}: ${values.get('address')}`,
        `${t('withdrawalForm.email')}: ${values.get('email')}`,
        `${t('withdrawalForm.orderNumber')}: ${values.get('orderNumber')}`,
        `${t('withdrawalForm.productName')}: ${values.get('productName')}`,
        `${t('withdrawalForm.receivedDate')}: ${values.get('receivedDate') || '—'}`,
        `${t('withdrawalForm.declarationDate')}: ${values.get('declarationDate')}`,
        t('withdrawalForm.confirm')
      ].join('\n');
      const subject = `${t('withdrawalTitle')} — ${values.get('orderNumber')}`;
      const recipient = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(config.brand.email) ? config.brand.email : '';
      location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
    return form;
  }
  function mountCookieOptions() {
    const button = node('button', t('cookieSettings'), 'text-link');
    button.type = 'button'; button.dataset.cookieSettings = 'true';
    return button;
  }
  function render() {
    const copy = fill(window.WolfI18n.get(`legalPages.${page}`));
    if (!copy) throw new Error('Missing legal copy');
    document.documentElement.lang = language;
    document.title = `${copy.title} — Wolf Store`;
    document.querySelector('.skip').textContent = t('skip');
    const header = document.querySelector('#header');
    const brand = link('','../index.html'); brand.className = 'brand';
    const logo = node('img'); logo.src = `${root}assets/img/logo.png`; logo.alt = 'Wolf Store'; brand.append(logo);
    const nav = node('nav', undefined, 'legal-top-nav'); nav.setAttribute('aria-label', t('menu'));
    nav.append(link(t('home'),'../index.html'), link(t('shop'),'../sklep.html'));
    const languages = node('div', undefined, 'languages'); languages.setAttribute('role','group'); languages.setAttribute('aria-label',t('language'));
    ['pl','en'].forEach(code => {
      const button = node('button', code.toUpperCase()); button.type='button'; button.setAttribute('aria-pressed',String(language===code));
      button.addEventListener('click', async () => {
        try { localStorage.setItem('wolf.language', code); } catch { /* Language choice is optional. */ }
        language=code; await window.WolfI18n.load(language,config,root); t=(key,values)=>window.WolfI18n.t(key,values); render();
        window.WolfCookies?.mount({t,language});
      });
      languages.append(button);
    });
    header.replaceChildren(brand,nav,languages);
    const main = document.querySelector('#legal-content'); main.replaceChildren();
    main.append(node('p',t('legalDraftLabel'),'eyebrow accent'), node('h1',copy.title,'page-title'), node('p',copy.intro,'legal-lead'));
    addSellerDetails(main);
    (copy.sections || []).forEach(section => main.append(sectionContent(section)));
    if (page === 'odstapienie-od-umowy') main.append(form());
    const footer = document.querySelector('#footer');
    const links = [
      ['terms','regulamin.html'],['privacy','polityka-prywatnosci.html'],['cookiesTitle','cookies.html'],
      ['returnsLink','zwroty-i-reklamacje.html'],['deliveryPaymentTitle','dostawa-i-platnosc.html'],
      ['contact','kontakt.html'],['withdrawalTitle','odstapienie-od-umowy.html']
    ];
    const footerNav = node('nav',undefined,'legal-footer-nav'); footerNav.setAttribute('aria-label',t('help'));
    footerNav.append(node('h2',t('help'),'small-title'));
    links.forEach(([key,href])=>footerNav.append(link(t(key),href)));
    const details = node('div'); details.append(node('h2',t('seller'),'small-title'),node('p',config.brand.seller),node('p',config.brand.address));
    details.append(link(config.brand.email,`mailto:${config.brand.email}`),node('p',config.brand.nip?t('nipValue',{value:config.brand.nip}):t('nip')));
    footer.replaceChildren(footerNav,details,mountCookieOptions(),node('p',t('copyright'),'copyright wrap'));
    document.body.dataset.ready='true';
  }
  async function start() {
    const response=await fetch(`${root}config/site.config.json`); if(!response.ok) throw new Error('Configuration unavailable'); config=await response.json();
    language=config.languages.includes(readLanguage())?readLanguage():config.defaultLanguage;
    await window.WolfI18n.load(language,config,root); t=(key,values)=>window.WolfI18n.t(key,values); render(); window.WolfCookies?.mount({t,language});
  }
  start().catch(() => { document.querySelector('#legal-content').textContent=window.WolfI18n.t('legalLoadError'); });
})();
