const dicts = {};
let currentLang = 'en';

export async function initI18n(lang = 'en') {
  const [en, fr, ar] = await Promise.all([
    fetch('./src/i18n/en.json').then((r) => r.json()),
    fetch('./src/i18n/fr.json').then((r) => r.json()),
    fetch('./src/i18n/ar.json').then((r) => r.json()),
  ]);
  dicts.en = en;
  dicts.fr = fr;
  dicts.ar = ar;
  setLang(lang);
}

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = ['en', 'fr', 'ar'].includes(lang) ? lang : 'en';
  document.documentElement.setAttribute('lang', currentLang);
  document.documentElement.setAttribute('dir', currentLang === 'ar' ? 'rtl' : 'ltr');
  try { localStorage.setItem('mm_lang', currentLang); } catch {}
  applyDomTranslations();
}

export function t(key) {
  return dicts[currentLang]?.[key] || dicts.en?.[key] || key;
}

export function pickName(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[currentLang] || obj.en || obj.fr || obj.ar || '';
}

export function fmtNum(n, opts = {}) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return '—';
  const locale = currentLang === 'ar' ? 'ar-MA' : currentLang === 'fr' ? 'fr-MA' : 'en-US';
  return new Intl.NumberFormat(locale, opts).format(Number(n));
}

export function applyDomTranslations() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) el.setAttribute('placeholder', t(key));
  });
}
