'use strict';

// Content is inserted as text, never parsed as HTML. Catalog images are local or https (the CSP decides which hosts load).
(() => {
  let config, catalog, shopCatalog, language = window.WolfStore.language;
  const store = window.WolfStore;
  const instagramUrl = () => config.brand.instagramUrl || store.instagramUrl;
  const main = document.querySelector('main');
  const page = document.body.dataset.page;
  const query = new URLSearchParams(location.search);
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* Storage may be disabled. */ } };
  const t = (key, values = {}) => window.WolfI18n.t(key, values);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const link = (key, href, cls = '') => {
    const node = el('a', cls, t(key)); node.href = href; return node;
  };
  const button = (label, action, cls = '') => {
    const node = el('button', cls, label); node.type = 'button'; node.addEventListener('click', action); return node;
  };
  function img(src, alt, cls = '') {
    const node = el('img', cls); if (!cls.includes('hero-symbol')) { node.loading = 'lazy'; node.decoding = 'async'; } node.src = src; node.alt = alt; return node;
  }
  function localImage(src) {
    if (typeof src !== 'string') return null;
    if (/^assets\/img\/[a-zA-Z0-9_./-]+$/.test(src) && !src.includes('..')) return src;
    try {
      const url = new URL(src);
      if (url.protocol !== 'https:') return null;
      // Google Drive share links are not images; use the direct googleusercontent equivalent.
      const id = url.hostname === 'drive.google.com' ? (url.pathname.match(/^\/file\/d\/([\w-]+)/)?.[1] || url.searchParams.get('id')) : null;
      if (id && /^[\w-]+$/.test(id)) return `https://lh3.googleusercontent.com/d/${id}=w1200`;
      return url.href;
    } catch { return null; }
  }
  const supportHours = () => store.isBR ? (config.brand.supportHours || '') : t('supportHoursValue');
  const feature = (node, name) => { node.dataset.feature = name; return node; };
  function applyFeatures() {
    const enabled = {gift: config.gifts.enabled, inpost: config.shipping.inpost.enabled,
      'free-shipping': config.shipping.freeShippingAll, delivery: config.shipping.showDeliveryPromise};
    document.querySelectorAll('[data-feature]').forEach(node => {
      if (enabled[node.dataset.feature] === false) node.remove();
    });
    if (!document.getElementById('announcement').children.length) document.getElementById('announcement').hidden = true;
    else document.getElementById('announcement').hidden = false;
  }
  function sizesFor(category) {
    return config.sizeTables[category.sizeTable]?.rows || category.sizes || [];
  }
  // Support exact measurements and ranges without discarding either endpoint.
  function formatCentimeters(cm) {
    const format = value => new Intl.NumberFormat(language, {minimumFractionDigits: 1, maximumFractionDigits: 2}).format(value);
    if (typeof cm === 'number' && Number.isFinite(cm)) return format(cm);
    if (cm && Number.isFinite(cm.min) && Number.isFinite(cm.max)) return `${format(cm.min)} – ${format(cm.max)}`;
    return t('sizePending');
  }
  function logo() { const a = link('home','/','brand'); a.replaceChildren(img('assets/img/logo.png','Wolf Store')); return a; }
  function chrome() {
    document.documentElement.lang = language;
    document.title = `${t(({home:'home',shop:'shop',product:'productDetails',success:'successTitle',cancel:'cancelTitle',legal:'help',cart:'cart',checkout:'checkout',track:'trackTitle'})[page]||'shop')} — Wolf Store`;
    document.querySelector('[data-i18n="skip"]').textContent = t('skip');
    const announcement = document.getElementById('announcement');
    announcement.replaceChildren(feature(el('span','',t('free')),'free-shipping'),feature(el('span','announcement-gift',t('giftBanner')),'gift'));
    const header = document.getElementById('header'); header.replaceChildren();
    const row = el('div','header-row wrap'); row.append(logo());
    const nav = el('nav','category-nav'); nav.setAttribute('aria-label',t('menu')); nav.id='category-menu';
    shopCatalog.navigation().forEach(entry=>{const a=el('a','',entry.label);a.href=entry.href;nav.append(a);});
    if(shopCatalog.activeProducts().some(p=>Number(p.featuredPosition ?? p.featured_position ?? p.destaque)>0)){const a=el('a','nav-hot','🔥 '+t('hotTitle'));a.href='sklep?top=1';nav.prepend(a);}
    {const a=el('a','nav-track','📦 '+t('trackTitle'));a.href='sledzenie';nav.append(a);}
    const menu = button('☰',()=>{const open=menu.getAttribute('aria-expanded')!=='true'; menu.setAttribute('aria-expanded',String(open)); nav.classList.toggle('open',open);},'menu-toggle');
    menu.setAttribute('aria-label',t('menu')); menu.setAttribute('aria-expanded','false'); menu.setAttribute('aria-controls',nav.id);
    row.append(nav);
    const actions=el('div','header-actions');
    const lang=el('div','languages'); if(config.languages.length<2)lang.hidden=true; lang.setAttribute('role','group'); lang.setAttribute('aria-label',t('language'));
    (config.languages.length>1?config.languages:[]).forEach(code=>{const b=button(code.toUpperCase(),async()=>{language=code; save('wolf.language',code); await loadWords(); render(); document.querySelector(`[data-lang="${code}"]`)?.focus();}); b.dataset.lang=code; b.setAttribute('aria-pressed',String(language===code)); lang.append(b);});
    const cart=link('cart','koszyk','cart-link'); const cartIcon=el('span','basket-icon');cartIcon.setAttribute('aria-hidden','true');cart.prepend(cartIcon);cart.append(el('span','cart-count','0'));window.WolfCart.attachHeader(cart);
    actions.append(lang,cart,menu); row.append(actions);
    const search=el('form','search-form'); search.action='sklep'; search.setAttribute('role','search');
    const input=el('input'); input.type='search'; input.name='q'; input.placeholder=t('searchPlaceholder'); input.setAttribute('aria-label',t('search')); input.value=query.get('q') || '';
    const submit=el('button','', '↗'); submit.type='submit'; submit.setAttribute('aria-label',t('search')); search.append(input,submit);
    const searchRow=el('div','search-row wrap'); searchRow.append(search,feature(el('span','header-note',t('freeShort')),'free-shipping'));
    header.append(row,searchRow);
    const footer=document.getElementById('footer'); footer.replaceChildren();
    const grid=el('div','footer-grid wrap');
    const identity=el('div'); identity.append(logo(),feature(el('p','muted',t('free')),'free-shipping'));
    const help=el('nav'); help.setAttribute('aria-label',t('help')); help.append(el('h2','small-title',t('help')));
    [
      ['terms','prawo/regulamin'], ['privacy','prawo/polityka-prywatnosci'],
      ['cookiesTitle','prawo/cookies'], ['returnsLink','prawo/zwroty-i-reklamacje'],
      ['deliveryPaymentTitle','prawo/dostawa-i-platnosc'], ['contact','prawo/kontakt'],
      ['withdrawalTitle','prawo/odstapienie-od-umowy'], ['trackTitle','sledzenie']
    ].forEach(([key,href])=>help.append(link(key,href)));
    const cookieSettings=button(t('cookieSettings'),()=>{},'text-link');
    cookieSettings.dataset.cookieSettings='true';help.append(cookieSettings);
    const seller=el('div'); seller.append(el('h2','small-title',t('seller')),el('p','',config.brand.seller),el('p','',config.brand.address));
    if(store.isBR&&config.brand.nip)seller.append(el('p','','CNPJ: '+config.brand.nip));
    if(config.brand.email){const mail=el('a','',config.brand.email); mail.href=`mailto:${config.brand.email}`; seller.append(mail);}
    if(supportHours())seller.append(el('p','muted',t('supportHoursLabel')+': '+supportHours()));
    const instagram=instagramUrl();
    if(instagram){const handle=instagram.replace(/\/+$/,'').split('/').pop();const social=el('a','','Instagram @'+handle);social.href=instagram;social.target='_blank';social.rel='noopener';seller.append(social);}
    grid.append(identity,help,seller); footer.append(grid,el('p','copyright wrap',t('copyright')));
  }
  function trust() {
    const strip=el('div','trust wrap');
    [['↗','freeShort','free-shipping'],['＋','giftTrust','gift'],['◷','delivery','delivery'],['↶','returns'],['🔒','secureStripe'],['◇','payments'],['↗','inpost','inpost']].forEach(([icon,key,flag])=>{
      const item=el('div','trust-item'); item.append(el('span','trust-icon',icon),el('span','',t(key,{days:config.shipping.deliveryMaxDays})));
      if (key==='secureStripe') { item.firstChild.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10.5" width="16" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>'; }
      if (key==='payments') { item.classList.add('pay-item'); item.replaceChildren(payLogos()); }
      if(flag) feature(item,flag); strip.append(item);
    }); return strip;
  }
  // TOP 10 "em alta": posição vem da coluna DESTAQUE da planilha (1 = primeiro). Sem nenhum produto marcado, a seção não aparece.
  function hot() {
    const rank=product=>Number(product.featuredPosition ?? product.featured_position ?? product.destaque);
    const items=shopCatalog.activeProducts().filter(product=>Number.isInteger(rank(product))&&rank(product)>0).sort((x,y)=>rank(x)-rank(y)).slice(0,10);
    if(!items.length) return null;
    const section=el('section','hot-section section wrap'); section.setAttribute('aria-label',t('hotTitle'));
    const heading=el('div','section-heading'),text=el('div');
        const fire=el('span','hot-fire','🔥'); fire.setAttribute('aria-hidden','true');
    const title=el('h2','hot-title'); title.append(fire,document.createTextNode(' '+t('hotTitle')));
    text.append(el('p','eyebrow accent',t('hotKicker')),title,el('p','muted',t('hotSubtitle')));
    const controls=el('div','carousel-controls'),track=el('div','product-track hot-track'); track.setAttribute('tabindex','0'); track.setAttribute('aria-label',t('hotTitle'));
    const previous=button('←',()=>track.scrollBy({left:-track.clientWidth,behavior:'smooth'}),'round'); previous.setAttribute('aria-label',t('previous'));
    const next=button('→',()=>track.scrollBy({left:track.clientWidth,behavior:'smooth'}),'round'); next.setAttribute('aria-label',t('next'));
    controls.append(link('viewAll','sklep?top=1','text-link'),previous,next); heading.append(text,controls);
    items.forEach((product,index)=>{const item=el('div',index>=9?'hot-item hot-item-wide':'hot-item'),number=el('span','hot-rank',String(index+1)); number.setAttribute('aria-hidden','true'); item.append(number,shopCatalog.card(product)); track.append(item);});
    section.append(heading,track); return section;
  }
  // ---------- Depoimentos ----------
  // Dados em data/testimonials.json. Com depoimentos reais, só eles aparecem. Sem eles: "demo": true mostra exemplos marcados como EXEMPLO; "demo": false esconde a seção.
  let reviewsCache=null;
  async function loadReviews() {
    if(reviewsCache) return reviewsCache;
      // Os depoimentos do arquivo sao de clientes da Polonia; nao aparecem na loja BR.
      if(!store.showTestimonials) return reviewsCache={items:[],preview:false};
    let file={}; try {file=await getJSON('data/testimonials.json');} catch(error) {console.warn('Depoimentos indisponíveis', error);}
    let items=file.testimonials||[],preview=false;
    // Versão de teste: "demo": true mostra textos de exemplo (marcados como EXEMPLO) enquanto não houver depoimentos reais.
    if(!items.length&&(file.demo===true||query.get('preview')==='reviews')) {try {items=(await getJSON('data/testimonials.example.json')).testimonials||[];preview=true;} catch(error) {console.warn(error);}}
    return reviewsCache={items:items.slice(0,6),preview};
  }
  function reviews() {
    const section=el('section','reviews section wrap'); section.hidden=true; section.setAttribute('aria-label',t('reviewsTitle'));
    loadReviews().then(({items,preview})=>{
      if(!items.length) return;
      const heading=el('div','section-heading'),text=el('div'); text.append(el('p','eyebrow accent',t('reviewsKicker')),el('h2','',t('reviewsTitle')));
      if(preview) text.append(el('p','review-preview-note',t('reviewsPreview')));
      heading.append(text);
      const grid=el('div','review-grid');
      items.forEach(item=>{
        const stars=Math.max(1,Math.min(5,Math.round(Number(item.stars)||5))),card=el('figure','review-card');
        const rating=el('div','review-stars','★'.repeat(stars)+'☆'.repeat(5-stars)); rating.setAttribute('role','img'); rating.setAttribute('aria-label',t('starsLabel',{stars}));
        const quote=el('blockquote','review-text',`“${(item.text&&(item.text[language]||item.text.pl||item.text.en))||''}”`);
        const who=el('figcaption','review-author',[item.name,item.city].filter(Boolean).join(' – '));
        card.append(rating,quote,who); if(preview) card.append(el('span','review-badge',t('exampleBadge'))); grid.append(card);
      });
      section.append(heading,grid); section.hidden=false;
    });
    return section;
  }
  // ---------- Nossas marcas ----------
  // data/brands.json: {"Nike":"assets/img/brands/nike.svg", ...}. Se tiver itens, mostra SÓ essas marcas (na ordem do arquivo) com o logo.
  // Se estiver vazio, mostra todas as marcas do catálogo como texto. Não exibe quantidade de produtos.
  function instagramFloat() {
    document.querySelector('.ig-float')?.remove();
    if(!instagramUrl())return;
    const a=el('a','ig-float'); a.href=instagramUrl(); a.target='_blank'; a.rel='noopener'; a.setAttribute('aria-label',t('instagramHelp'));
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'); svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('fill','none'); svg.setAttribute('stroke','currentColor'); svg.setAttribute('stroke-width','2'); svg.setAttribute('aria-hidden','true');
    const r=document.createElementNS(ns,'rect'); [['x','3'],['y','3'],['width','18'],['height','18'],['rx','5']].forEach(([k,v])=>r.setAttribute(k,v));
    const c=document.createElementNS(ns,'circle'); [['cx','12'],['cy','12'],['r','4']].forEach(([k,v])=>c.setAttribute(k,v));
    const d=document.createElementNS(ns,'circle'); [['cx','17.5'],['cy','6.5'],['r','1']].forEach(([k,v])=>d.setAttribute(k,v)); d.setAttribute('fill','currentColor');
    svg.append(r,c,d); a.append(svg); document.body.append(a);
  }
  function sizeTiles() {
    const sizes=[...new Set(shopCatalog.activeProducts().flatMap(p=>p.sizes))].sort((a,b)=>parseFloat(a)-parseFloat(b));
    if(!sizes.length) return document.createDocumentFragment();
    const box=el('section','size-tiles section wrap'); box.setAttribute('aria-label',t('sizeTilesTitle'));
    box.append(el('p','eyebrow accent',t('sizeTilesKicker')),el('h2','',t('sizeTilesTitle')),el('p','muted',t('sizeTilesBody')));
    const grid=el('div','size-grid'); sizes.forEach(size=>{const row=window.__none; let cm=null,approx=false; for(const c of catalog.categories){const r=sizesFor(c).find(x=>x.eu===size); if(r){cm=r.cm;break;}} if(cm===null&&Number.isFinite(parseFloat(size))){cm=Math.round((22.5-(36-parseFloat(size)-(store.isBR?2:0))*0.67)*10)/10;approx=true;} const a=el('a','size-tile'); a.append(el('strong','',size)); if(cm!==null) a.append(el('small','',(approx?'~':'')+formatCentimeters(cm).replace(/\s*[–-]\s*/,'–').replace(/,0(?!\d)/g,'')+' '+t('cmUnit'))); a.href='sklep?size='+encodeURIComponent(size); grid.append(a);});
    box.append(grid); return box;
  }
  function quickGrid() {
    const items=shopCatalog.activeProducts().slice(0,18);
    if(items.length<6) return document.createDocumentFragment();
    const box=el('section','quick-grid section wrap'); box.setAttribute('aria-label',t('quickTitle'));
    const head=el('div','section-heading'),text=el('div'); text.append(el('p','eyebrow accent',t('quickKicker')),el('h2','',t('quickTitle'))); head.append(text,link('viewAll','sklep','text-link'));
    const grid=el('div','quick-items');
    items.forEach(product=>{const a=el('a','quick-item'); a.href='produkt?p='+encodeURIComponent(product.slug); const name=shopCatalog.label(product.name); a.setAttribute('aria-label',name);
      const src=localImage(product.images?.[0])?.replace('=w1200','=w240'); a.append(src?img(src,name):el('span','quick-empty')); grid.append(a);});
    box.append(head,grid); return box;
  }
  function instagramButton(text) {
    if(!instagramUrl())return document.createDocumentFragment();
    const a=el('a','primary',text);a.href=instagramUrl();a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function carrierLinks(shipments) {
    const box=el('div','track-carriers');
    shipments.filter(sh=>sh.trackingNumber).forEach(sh=>{
      const number=String(sh.trackingNumber).trim(),list=el('div','carrier-list');
      const copy=button(t('orderCopy'),async()=>{try{await navigator.clipboard.writeText(number);copy.textContent=t('orderCopied');}catch{}},'text-link');
      store.carriers.forEach(([name,url])=>{const a=el('a','carrier-link',name);a.href=url+encodeURIComponent(number);a.target='_blank';a.rel='noopener noreferrer';list.append(a);});
      box.append(el('p','',t('carriersHint')),el('strong','order-number',number),copy,list);
    });
    return box;
  }
  function trackView() {
    const box=el('div','track-box'); box.append(el('h1','page-title',t('trackTitle')),el('p','muted',t('trackIntro')));
    const form=el('form','track-form'); const order=el('input'); order.name='orderNumber'; order.required=true; order.maxLength=40; order.placeholder=t('trackOrderNumber'); order.setAttribute('aria-label',t('trackOrderNumber')); order.autocomplete='off';
    const go=el('button','primary',t('trackSubmit')); go.type='submit'; const out=el('div','track-result'); out.setAttribute('aria-live','polite'); form.append(order,go);
    form.addEventListener('submit',async event=>{event.preventDefault(); go.disabled=true; out.replaceChildren(el('p','muted',t('trackLoading')));
      try{const response=await fetch(API_BASE+'/api/orders/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderNumber:order.value.trim()}),signal:AbortSignal.timeout(15000)});
        if(response.status===404){out.replaceChildren(el('p','track-error',t('trackNotFound')));return;} if(!response.ok)throw new Error('track');
        const data=await response.json(); const card=el('div','track-card'); card.append(el('h2','',data.orderNumber),el('p','track-status',t('trackStatus_'+data.status)||data.status));
        (data.shipments||[]).forEach(sh=>{const row=el('div','track-ship'); row.append(el('strong','',sh.carrier||t('trackCarrier'))); if(sh.trackingNumber)row.append(el('span','',t('trackNumber')+': '+sh.trackingNumber)); if(sh.trackingUrl){const a=el('a','text-link',t('trackOpen')); a.href=sh.trackingUrl; a.target='_blank'; a.rel='noopener noreferrer'; row.append(a);} card.append(row);});
        if((data.shipments||[]).some(sh=>sh.trackingNumber))card.append(carrierLinks(data.shipments));
        if(data.status==='delivered'&&(!store.isBR||instagramUrl())){const done=el('div','track-delivered');done.append(el('strong','',t('deliveredTitle')),el('p','',t('deliveredBody')),instagramButton(t('deliveredButton')),el('p','muted',t('deliveredExpires')));card.append(done);}
        else if(!(data.shipments||[]).length)card.append(el('p','muted',t('trackNoShipment'))); out.replaceChildren(card);
      }catch{out.replaceChildren(el('p','track-error',t('trackError')));}finally{go.disabled=false;}});
    // Link dos e-mails (?nr=...): preenche, consulta sozinho e tira o numero da barra de endereco.
    const preset=(query.get('nr')||'').trim().slice(0,40);
    if(preset){order.value=preset;history.replaceState(null,'',location.pathname);setTimeout(()=>form.requestSubmit(),0);}
    box.append(form,out); return box;
  }
  function emailPopup() {
    try{if(localStorage.getItem('wolf.promo'))return;}catch{}
    if(document.querySelector('.promo-pop'))return;
    setTimeout(()=>{ if(document.querySelector('.promo-pop')||document.getElementById('cart-drawer')?.hidden===false)return;
      const pop=el('aside','promo-pop'); pop.setAttribute('role','dialog'); pop.setAttribute('aria-label',t('promoTitle'));
      const close=el('button','promo-close','×'); close.type='button'; close.setAttribute('aria-label',t('close')); const dismiss=()=>{try{localStorage.setItem('wolf.promo','dismissed');}catch{} pop.remove();}; close.addEventListener('click',dismiss);
      const form=el('form','promo-form'); const mail=el('input'); mail.type='email'; mail.required=true; mail.maxLength=200; mail.placeholder=t('trackEmail'); mail.setAttribute('aria-label',t('trackEmail')); mail.autocomplete='email';
      const label=el('label','promo-consent'); const box=el('input'); box.type='checkbox'; box.required=true; label.append(box,document.createTextNode(' '+t('promoConsent')));
      const go=el('button','primary wide',t('promoSubmit')); go.type='submit'; const msg=el('p','promo-msg muted'); msg.setAttribute('aria-live','polite'); form.append(mail,label,go,msg);
      form.addEventListener('submit',async event=>{event.preventDefault(); go.disabled=true; msg.textContent='';
        try{const response=await fetch(API_BASE+'/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:mail.value,locale:language,consent:box.checked}),signal:AbortSignal.timeout(15000)}); if(!response.ok)throw new Error('subscribe');
          try{localStorage.setItem('wolf.promo','subscribed');}catch{} form.replaceChildren(el('p','promo-ok',t('promoDone'))); setTimeout(()=>pop.remove(),6000);
        }catch{msg.textContent=t('promoError'); go.disabled=false;}});
      pop.append(close,el('p','eyebrow accent',t('promoKicker')),el('h2','',t('promoTitle')),el('p','muted',t('promoBody')),form); document.body.append(pop);
    },15000);
  }
  function finder() {
    const box=el('section','finder-cta section wrap'); box.setAttribute('aria-label',t('finderTitle'));
    const panel=el('div','finder-panel'); panel.append(el('p','eyebrow accent',t('finderKicker')),el('h2','',t('finderTitle')),el('p','muted',t('finderBody')));
    const form=el('form','finder-search'); form.action='sklep'; form.setAttribute('role','search');
    const input=el('input'); input.type='search'; input.name='q'; input.placeholder=t('searchPlaceholder'); input.setAttribute('aria-label',t('search'));
    const go=el('button','','→'); go.type='submit'; go.setAttribute('aria-label',t('search')); form.append(input,go);
    const chips=el('div','finder-chips'); shopCatalog.navigation().forEach(entry=>{const a=el('a','finder-chip',entry.label); a.href=entry.href; chips.append(a);});
    if(shopCatalog.activeProducts().some(p=>Number(p.featuredPosition ?? p.featured_position ?? p.destaque)>0)){const a=el('a','finder-chip finder-chip-hot','🔥 '+t('hotTitle')); a.href='sklep?top=1'; chips.prepend(a);}
    const all=link('finderAll','sklep','button finder-all');
    panel.append(form,chips,all); box.append(panel); return box;
  }
  function brands() {
    const section=el('section','brands section wrap'); section.hidden=true; section.setAttribute('aria-label',t('brandsTitle'));
    const inCatalog=new Map(); shopCatalog.activeProducts().forEach(product=>{const name=String(product.brand||'').trim();if(name&&!/^(n[aã]o informado|not specified|nieokre)/i.test(name))inCatalog.set(name.toLowerCase(),name);});
    getJSON('data/brands.json').catch(()=>({})).then(logos=>{
      const configured=Object.entries(logos||{});
      const list=configured.length?configured.map(([name,path])=>[inCatalog.get(name.toLowerCase())||name,path]):[...inCatalog.values()].sort((x,y)=>x.localeCompare(y)).map(name=>[name,'']);
      if(!list.length) return;
      const heading=el('div','section-heading'),text=el('div'); text.append(el('p','eyebrow accent',t('brandsKicker')),el('h2','',t('brandsTitle'))); heading.append(text);
      const grid=el('div','brand-grid');
      list.forEach(([name,path])=>{
        const tile=el('a','brand-tile'); tile.href=`sklep?brand=${encodeURIComponent(name)}`; tile.setAttribute('aria-label',name);
        const src=path?localImage(path):null; tile.append(src?img(src,name,'brand-logo'):el('span','brand-mark',name)); grid.append(tile);
      });
      section.append(heading,grid); section.hidden=false;
    });
    return section;
  }
  function payLogos() {
    const list=el('ul','pay-logos'); list.setAttribute('aria-label',t('payments'));
    store.payLogos.forEach(([file,name])=>{const li=el('li'); li.append(img(`assets/img/pay/${file}.png`,name,'pay-logo')); list.append(li);});
    store.payNames.forEach(name=>list.append(el('li','',name)));
    return list;
  }
  const NEW_ARRIVALS_LIMIT = 20; // máximo de produtos em "Novidades" (a API já manda os mais recentes primeiro)
  function home() {
    const hero=el('section','hero wrap'); const copy=el('div','hero-copy');
    copy.append(el('p','eyebrow accent',t('eyebrow')),el('h1','',t('heroTitle')),el('p','hero-body',t('heroBody')),link('explore','sklep','text-link'));
    const art=el('div','pitch-art'); art.setAttribute('role','img');art.setAttribute('aria-label',t('pitchLabel'));const field=el('div','pitch-lines');field.append(el('div','pitch-circle'));art.append(field,img('assets/img/symbol.png','','hero-symbol'),el('span','art-caption',t('fit')));
    hero.append(copy,art,shopCatalog.filters(true));main.append(hero,trust(),sizeTiles());
    const section=el('section','section wrap');const heading=el('div','section-heading'); const headingText=el('div');headingText.append(el('p','eyebrow muted',t('collection')),el('h2','',t('new')));
    const controls=el('div','carousel-controls');const track=el('div','product-track');track.id='arrivals';track.setAttribute('tabindex','0');track.setAttribute('aria-label',t('new'));
    const previous=button('←',()=>track.scrollBy({left:-track.clientWidth,behavior:'smooth'}),'round');previous.setAttribute('aria-label',t('previous'));
    const next=button('→',()=>track.scrollBy({left:track.clientWidth,behavior:'smooth'}),'round');next.setAttribute('aria-label',t('next')); controls.append(link('viewAll','sklep','text-link'),previous,next);heading.append(headingText,controls);
    shopCatalog.activeProducts().slice(0,NEW_ARRIVALS_LIMIT).forEach(product=>track.append(shopCatalog.card(product)));
    section.append(heading,track);main.append(section);
    main.append(quickGrid());
    const hotSection=hot(); if(hotSection)main.append(hotSection);
    main.append(reviews(),finder(),brands());
    const faq=el('section','faq section wrap');const title=el('div');title.append(el('p','eyebrow accent',t('faqLabel')),el('h2','',t('faq')));const questions=el('div');
    ['Delivery','Gift','Size','Returns'].forEach(name=>{const details=el('details');details.append(el('summary','',t(`faq${name}Q`)),el('p','muted',t(`faq${name}A`,{days:config.shipping.deliveryMaxDays})));if(name==='Gift')feature(details,'gift');if(name==='Delivery'){feature(details,'delivery');details.append(feature(el('p','muted',t('free')),'free-shipping'));}questions.append(details);});faq.append(title,questions);main.append(faq);
  }
  // Mostra o numero do pedido. O webhook do Stripe pode demorar alguns segundos, por isso tenta de novo.
  function successOrder() {
    const session=query.get('session_id'); if(!session)return null;
    const box=el('div','order-box'); box.setAttribute('aria-live','polite'); box.append(el('p','',t('orderLoading')));
    let tries=0;
    const load=async()=>{
      try{const response=await fetch(API_BASE+'/api/orders/by-session/'+encodeURIComponent(session),{signal:AbortSignal.timeout(10000)});
        if(response.ok){const {orderNumber}=await response.json();
          const copy=button(t('orderCopy'),async()=>{try{await navigator.clipboard.writeText(orderNumber);copy.textContent=t('orderCopied');}catch{}},'text-link');
          const go=el('a','primary',t('trackTitle'));go.href='sledzenie?nr='+encodeURIComponent(orderNumber);
          box.replaceChildren(el('p','',t('orderNumberLabel')),el('strong','order-number',orderNumber),el('p','',t('orderSave')),copy,go);return;}
      }catch{}
      if(++tries<10)setTimeout(load,2000);else box.replaceChildren(el('p','',t('orderLater')));
    };
    load(); return box;
  }
  function simplePage() {
    const section=el('section','section wrap message-page');
    if(page==='cart'){section.classList.add('cart-page');section.append(el('h1','page-title',t('cart')));const list=el('div','cart-page-items');list.id='cart-page-items';const summary=el('div','cart-page-summary');summary.append(el('span','',t('subtotal')),el('strong','',''));summary.lastChild.id='cart-page-subtotal';const free=feature(el('p','cart-free-shipping',t('free')),'free-shipping');free.id='cart-page-free';summary.append(free);summary.append(feature(el('p','',t('delivery')),'delivery'));if(store.isBR)summary.append(el('p','muted',t('importNotice')));const saleStatus=el('p','cart-error',config.salesEnabled===true?'':t('salesUnavailable'));saleStatus.id='cart-page-sales-status';saleStatus.setAttribute('role','status');summary.append(saleStatus);const checkout=button(t('checkout'),()=>window.WolfCart.checkout(),'primary');checkout.id='cart-page-checkout';summary.append(checkout);section.append(list,summary);}
    else if(page==='track') {section.append(trackView());const help=el('div','track-box track-help');help.append(el('h2','',t('helpTitle')),el('p','muted',t('helpBody')),...(supportHours()?[el('p','',t('supportHoursLabel')+': '+supportHours())]:[]),...(store.isBR&&config.brand.email?[Object.assign(el('a','text-link',config.brand.email),{href:'mailto:'+config.brand.email})]:[]),instagramButton(t('helpButton')));section.append(help);}
    else if(page==='legal') {const allowed=['terms','privacy','returnsLink','contact']; const key=allowed.includes(query.get('doc'))?query.get('doc'):'help';section.append(el('h1','page-title',t(key)));if(key==='contact')section.append(el('p','',config.brand.seller),el('p','',config.brand.address),el('p','',config.brand.email));}
    else {const keys={success:['successTitle','successBody'],cancel:['cancelTitle','cancelBody'],cart:['cart','cartPending'],checkout:['checkout','checkoutPending']}[page];section.append(el('p','eyebrow accent','WOLF STORE'),el('h1','page-title',t(keys[0])),el('p','muted',t(keys[1])));if(page==='success'){const box=el('div','mail-notice');box.setAttribute('role','status');box.append(el('strong','',t('successMailTitle')),el('p','',t('successMail')),el('p','mail-spam',t('successSpam')),el('p','',t('successTrack')),link('trackTitle','sledzenie','text-link'));const orderBox=successOrder();if(orderBox)section.append(orderBox);section.append(box);}if(page==='cart'||page==='checkout')section.append(feature(el('p','free-tag',t('free')),'free-shipping'),feature(el('p','',t('delivery')),'delivery'));}
    section.append(link('back','sklep','primary'));main.append(section);
  }
  function render() {window.WolfCart.setLanguage(language,t);if(page==='home'){instagramFloat();emailPopup();}else document.querySelector('.ig-float')?.remove();shopCatalog=window.WolfCatalog.create({catalog,config,language,t,el,img,link,button,feature,formatCentimeters,sizesFor,localImage,onBuy:(id,size,gift)=>{if(window.WolfCart.add(id,size,gift))window.WolfCart.checkout();},onAdd:(id,size,gift)=>window.WolfCart.add(id,size,gift)});chrome();main.replaceChildren();if(page==='home')home();else if(page==='shop')shopCatalog.renderShop(main);else if(page==='product')shopCatalog.renderProduct(main);else simplePage();applyFeatures();document.body.dataset.ready='true';window.WolfCart.render();window.WolfCookies?.mount({t,language});}
  async function getJSON(path) {const response=await fetch(path);if(!response.ok)throw new Error(`Could not load ${path}`);return response.json();}
  // API config is the source of truth; the local file is only a safe fallback (salesEnabled=false).
  async function loadConfig() {try {return await getJSON(`${API_BASE}/api/config`);} catch (error) {console.warn('API config unavailable, using local fallback', error);return getJSON(store.configFile);}}
  async function loadWords() {await window.WolfI18n.load(language, config);}
  async function start() {
    [config,catalog]=await Promise.all([loadConfig(),window.WolfCatalog.load()]);
    language=config.languages.includes(read('wolf.language'))?read('wolf.language'):config.defaultLanguage;
    await loadWords();window.WolfCart.init({config,catalog,language,t,el,localImage});if(page==='success')window.WolfCart.clear();render();
  }
  start().catch(async error=>{console.error(error);try {await window.WolfI18n.load(store.language,config || {languages:[store.language],shipping:{deliveryMaxDays:14}});} catch { /* Keep failure output safe if translations are unavailable. */ }main.replaceChildren(el('p','wrap section',t('loadError')));window.WolfCookies?.mount({t,language:store.language});});
})();
