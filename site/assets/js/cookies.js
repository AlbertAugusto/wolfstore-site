'use strict';

// Optional tracking is loaded only after the matching consent category is enabled.
(() => {
  const storageKey = 'wolf.cookieConsent.v1';
  const metaPixelId = window.WolfStore.metaPixelId;
  // Google Analytics 4: preencha o ID (ex.: 'G-XXXXXXXXXX') para ativar. So carrega apos consentimento de analiticos.
  const ga4Id = '';
  let translator = key => `[${key}]`;
  let chosen = {necessary:true, analytics:false, marketing:false};
  let initialized = false;
  const read = () => {
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) || 'null');
      return value?.version === 1 ? {necessary:true,analytics:value.analytics===true,marketing:value.marketing===true} : null;
    } catch { return null; }
  };
  const save = value => {
    chosen = {necessary:true,analytics:value.analytics===true,marketing:value.marketing===true};
    try { localStorage.setItem(storageKey,JSON.stringify({version:1,...chosen,updatedAt:new Date().toISOString()})); } catch { /* Keep this choice for the current page. */ }
    applyConsent(); hideBanner();
  };
  const el = (tag,text,className='') => {
    const item=document.createElement(tag); if(className)item.className=className; if(text!==undefined)item.textContent=text; return item;
  };
  function loadMetaPixel() {
    if (!metaPixelId) return;
    if (document.querySelector('[data-meta-pixel="wolf-store"]')) return;
    // The Meta script URL is requested only after marketing consent.
    const fbq=function(){fbq.callMethod?fbq.callMethod.apply(fbq,arguments):fbq.queue.push(arguments);};
    fbq.queue=[]; fbq.loaded=true; fbq.version='2.0'; window.fbq=window._fbq=fbq;
    const script=document.createElement('script'); script.async=true; script.src='https://connect.facebook.net/en_US/fbevents.js'; script.dataset.metaPixel='wolf-store';
    (document.head||document.documentElement).append(script);
    fbq('init',metaPixelId); fbq('track','PageView');
  }
  function loadAnalytics() {
    if (!ga4Id || document.querySelector('[data-ga4="wolf-store"]')) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    const script=document.createElement('script'); script.async=true; script.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(ga4Id); script.dataset.ga4='wolf-store';
    (document.head||document.documentElement).append(script);
    window.gtag('js',new Date()); window.gtag('config',ga4Id,{anonymize_ip:true});
  }
  function applyConsent() {
    if (chosen.analytics) loadAnalytics();
    // No analytics provider has been configured; the category stays opt-in for future use.
    if (chosen.marketing) loadMetaPixel();
    else if (typeof window.fbq === 'function') window.fbq('consent','revoke');
  }
  function hideBanner() { document.getElementById('cookie-consent-banner')?.remove(); }
  function makeCategory(parent,key,required,checked) {
    const label=el('label',undefined,'cookie-category');
    const input=el('input'); input.type='checkbox'; input.name=key; input.checked=required||checked; input.disabled=required;
    label.append(input,el('span',translator(`cookieCategory.${key}`)));
    if(required) label.append(el('small',translator('cookieRequired')));
    parent.append(label); return input;
  }
  function openSettings() { renderBanner(true); }
  function renderBanner(settingsOpen=false) {
    hideBanner();
    const banner=el('section',undefined,settingsOpen?'cookie-panel':'cookie-panel cookie-compact'); banner.id='cookie-consent-banner'; banner.setAttribute('role','region'); banner.setAttribute('aria-label',translator('cookieTitle'));
    const content=el('div',undefined,'cookie-content'); content.append(el('h2',translator(settingsOpen?'cookieSettingsTitle':'cookieTitle')));
    content.append(el('p',translator(settingsOpen?'cookieDescription':'cookieShort')));
    const categories=el('div',undefined,'cookie-categories');
    makeCategory(categories,'necessary',true,true);
    const analytics=makeCategory(categories,'analytics',false,chosen.analytics);
    const marketing=makeCategory(categories,'marketing',false,chosen.marketing);
    if(settingsOpen)content.append(categories);
    const actions=el('div',undefined,'cookie-actions');
    const reject=el('button',translator('cookieReject'),'cookie-button secondary'); reject.type='button'; reject.addEventListener('click',()=>save({analytics:false,marketing:false}));
    const apply=el('button',translator('cookieSave'),'cookie-button secondary'); apply.type='button'; apply.addEventListener('click',()=>save({analytics:analytics.checked,marketing:marketing.checked}));
    const accept=el('button',translator('cookieAccept'),'cookie-button primary'); accept.type='button'; accept.addEventListener('click',()=>save({analytics:true,marketing:true}));
    const more=el('button',translator('cookieSettings'),'cookie-more'); more.type='button'; more.addEventListener('click',event=>{event.stopPropagation();renderBanner(true);});
    if(settingsOpen)actions.append(reject,apply,accept); else actions.append(reject,accept,more); content.append(actions); banner.append(content); document.body.append(banner);
    if(settingsOpen)banner.querySelector('input:not(:disabled)')?.focus({preventScroll:true});
  }
  document.addEventListener('click',event=>{
    if(event.target.closest('[data-cookie-settings]')) openSettings();
  });
  window.WolfCookies={
    mount({t}={}) {
      if(typeof t==='function') translator=t;
      const stored=read();
      if(stored){chosen=stored;applyConsent();hideBanner();}
      else renderBanner();
      if(!initialized){document.addEventListener('keydown',event=>{if(event.key==='Escape')hideBanner();});initialized=true;}
    },
    openSettings
  };
})();
