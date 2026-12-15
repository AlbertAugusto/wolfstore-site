'use strict';

// Keep interpolation centralized. Values remain plain text in the DOM.
window.WolfI18n = (() => {
  let messages = {}, locale = 'pl', configuration;
  async function load(language, config, basePath = '') {
    if (!config.languages.includes(language)) throw new Error('Unsupported language');
    const response = await fetch(`${basePath}i18n/${language}.json`);
    if (!response.ok) throw new Error(`Could not load translations: ${language}`);
    messages = await response.json(); locale = language; configuration = config;
  }
  function translate(key, values = {}) {
    const days = Number(configuration?.shipping.deliveryMaxDays);
    const weeks = Number.isFinite(days) && days >= 0 ? days / 7 : 0;
    const parameters = {
      delivery_days: days,
      delivery_weeks: new Intl.NumberFormat(locale, {maximumFractionDigits: 2, roundingMode: 'ceil'}).format(weeks),
      ...values
    };
    const message = get(key);
    if (typeof message !== 'string') return `[${key}]`;
    return message.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g, (match, double, single) => {
      const name = double || single;
      return Object.hasOwn(parameters, name) ? String(parameters[name]) : match;
    });
  }
  function get(key) {
    return String(key).split('.').reduce((value, part) => value && typeof value === 'object' ? value[part] : undefined, messages);
  }
  return {load, t: translate, get};
})();
