// Centralised i18n. UI text is never hardcoded: always t('key').
import en from '../i18n/en.js';
import bn from '../i18n/bn.js';
import ar from '../i18n/ar.js';

export const LANGUAGES = {
  en: { code: 'en', label: 'English', dir: 'ltr', locale: 'en-US', numbering: 'latn' },
  bn: { code: 'bn', label: 'বাংলা', dir: 'ltr', locale: 'bn-BD', numbering: 'beng' },
  ar: { code: 'ar', label: 'العربية', dir: 'rtl', locale: 'ar-SA', numbering: 'arab' },
};
const DICTS = { en, bn, ar };
let lang = 'en';

export const getLang = () => lang;
export const getLangMeta = () => LANGUAGES[lang];

export function setLang(code) {
  lang = LANGUAGES[code] ? code : 'en';
  if (typeof document !== 'undefined') {
    const el = document.documentElement;
    el.lang = lang; el.dir = LANGUAGES[lang].dir;
  }
  return lang;
}

export function detectLang(navLang = (typeof navigator !== 'undefined' ? navigator.language : 'en')) {
  const p = (navLang || 'en').slice(0, 2).toLowerCase();
  return LANGUAGES[p] ? p : 'en';
}

/** Translate. Falls back to English, then to the key (so gaps are visible, never blank). */
export function t(key, params) {
  let s = DICTS[lang]?.[key] ?? DICTS.en[key] ?? key;
  if (params) for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
export const hasKey = (k) => k in DICTS.en;
export const dictionaries = DICTS;

const nf = {};
export function fmtNum(n, opts = {}) {
  const meta = LANGUAGES[lang];
  const key = lang + JSON.stringify(opts);
  nf[key] ??= new Intl.NumberFormat(`${meta.locale}-u-nu-${meta.numbering}`, opts);
  return nf[key].format(n);
}
export function fmtDate(date, opts = { dateStyle: 'full' }, timeZone) {
  const meta = LANGUAGES[lang];
  return new Intl.DateTimeFormat(`${meta.locale}-u-nu-${meta.numbering}`, { ...opts, ...(timeZone ? { timeZone } : {}) }).format(date);
}
export function fmtHijri(h, { month = 'long' } = {}) {
  // h: {year, month, day} (calculated). Format through ICU in the active language.
  const meta = LANGUAGES[lang];
  const probe = new Date(Date.UTC(2000, 0, 1, 12));
  void probe;
  return `${fmtNum(h.day)} ${hijriMonthName(h.month, month)} ${fmtNum(h.year, { useGrouping: false })}`;
}
const HIJRI_MONTH_KEYS = ['hm_1', 'hm_2', 'hm_3', 'hm_4', 'hm_5', 'hm_6', 'hm_7', 'hm_8', 'hm_9', 'hm_10', 'hm_11', 'hm_12'];
export const hijriMonthName = (m) => t(HIJRI_MONTH_KEYS[m - 1]);

/** Format remaining milliseconds as H:MM:SS (locale digits). */
export function fmtCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
  const two = (n) => fmtNum(n, { minimumIntegerDigits: 2, useGrouping: false });
  return `${fmtNum(hh, { useGrouping: false })}:${two(mm)}:${two(ss)}`;
}
