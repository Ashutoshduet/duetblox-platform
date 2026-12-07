// One language for the whole of DUET Jugnu: English, हिन्दी (Hindi) or Hinglish (Hindi in Latin letters).
// The choice is kept on this device, changes every page at once without a reload, can be given in the address
// (?lang=en|hi|hng) and follows the DUET STEM LMS (same website, its own "duetlms.lang") when DUET Jugnu is opened
// from the LMS or has no choice of its own yet. Internally Hinglish is 'hg' (the code the lesson texts already use);
// the address and the LMS use 'hng'.
import {useSyncExternalStore} from 'react';

export const LANGS = ['en', 'hi', 'hg'];
export const LANG_KEY = 'duetjugnu.lang';
export const LMS_LANG_KEY = 'duetlms.lang';
const LEARN_KEY = 'duetblox-learning-v1';
const KG_KEY = 'duetblox:kg:v1';

export function langFromCode(value) {
  const v = String(value ?? '').trim().toLowerCase();
  if (v === 'en' || v === 'english') return 'en';
  if (v === 'hi' || v === 'hindi') return 'hi';
  if (v === 'hng' || v === 'hg' || v === 'hinglish' || v === 'hi-latn') return 'hg';
  return null;
}
export const lmsCode = lang => (lang === 'hg' ? 'hng' : lang);
export const htmlLang = lang => (lang === 'hi' ? 'hi' : lang === 'hg' ? 'hi-Latn' : 'en');
export const LANG_NAMES = {en: 'English', hi: 'हिन्दी', hg: 'Hinglish'};
export const LANG_SHORT = {en: 'EN', hi: 'हिं', hg: 'Hing'};

/** ?lang= from the address: in the query (?lang=hi#/kg) or after the page in the hash (#/kg?lang=hi). */
export function langFromAddress(search = '', hash = '') {
  const read = text => { try { return new URLSearchParams(text).get('lang'); } catch { return null; } };
  const q = read(String(search).replace(/^\?/, ''));
  const h = String(hash).includes('?') ? read(String(hash).slice(String(hash).indexOf('?') + 1)) : null;
  return langFromCode(q) || langFromCode(h);
}

function read(storage, key) { try { return storage?.getItem(key) ?? null; } catch { return null; } }
function readJSON(storage, key) { try { return JSON.parse(read(storage, key) || 'null'); } catch { return null; } }

/** True when the page was opened from the DUET STEM LMS on the same website (…/lms/…). */
export function openedFromLms(referrer = '', origin = '') {
  try { const r = new URL(referrer); return (!origin || r.origin === origin) && /\/lms(\/|$)/.test(r.pathname); } catch { return false; }
}

/**
 * The language to start with, in this order: the address; the LMS when DUET Jugnu was opened from it; the choice
 * kept on this device; the LMS's choice; an older choice made inside the lessons, Python Blocks or the KG course
 * (before Build 12 each kept its own); English.
 */
export function initialLang({search = '', hash = '', referrer = '', origin = '', storage} = {}) {
  const fromAddress = langFromAddress(search, hash);
  if (fromAddress) return {lang: fromAddress, source: 'address'};
  const lms = langFromCode(read(storage, LMS_LANG_KEY));
  if (lms && openedFromLms(referrer, origin)) return {lang: lms, source: 'lms'};
  const own = langFromCode(read(storage, LANG_KEY));
  if (own) return {lang: own, source: 'saved'};
  if (lms) return {lang: lms, source: 'lms'};
  const older = langFromCode(readJSON(storage, LEARN_KEY)?.locale) || langFromCode(readJSON(storage, KG_KEY)?.settings?.lang);
  if (older && older !== 'en') return {lang: older, source: 'older'};
  return {lang: 'en', source: 'default'};
}

export function createLangStore({storage, initial = 'en'} = {}) {
  let lang = LANGS.includes(initial) ? initial : 'en';
  const listeners = new Set();
  const emit = () => { for (const listener of [...listeners]) listener(); };
  return {
    get: () => lang,
    set(next, {save = true} = {}) {
      const value = langFromCode(next);
      if (!value) return lang;
      if (save) { try { storage?.setItem(LANG_KEY, value); } catch { /* private window: the choice lasts for this visit */ } }
      if (value !== lang) { lang = value; emit(); }
      return lang;
    },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  };
}

/** Another tab changed a stored language: follow DUET Jugnu's own choice; follow the LMS's (duetlms.lang) only while
    DUET Jugnu has no choice of its own on this device. Nothing is saved here (the other tab did that). */
export function followStorage(store, storage, event) {
  if (event.key === LANG_KEY || event.key === null) { const v = langFromCode(read(storage, LANG_KEY)); if (v) store.set(v, {save: false}); }
  else if (event.key === LMS_LANG_KEY && !langFromCode(read(storage, LANG_KEY))) { const v = langFromCode(event.newValue); if (v) store.set(v, {save: false}); }
}

// ---- the one store of this page ----
let storage;
try { storage = globalThis.localStorage; } catch { /* storage blocked: English or ?lang= for this visit */ }
const hasWindow = typeof window !== 'undefined';
const start = hasWindow ? initialLang({search: window.location.search, hash: window.location.hash, referrer: document.referrer, origin: window.location.origin, storage}) : {lang: 'en', source: 'default'};
export const langStore = createLangStore({storage, initial: start.lang});
// a choice from the address or the LMS is kept, so the next visit opens the same way
if (start.source === 'address' || start.source === 'lms') langStore.set(start.lang);

function applyToDocument() {
  if (!hasWindow) return;
  const lang = langStore.get();
  document.documentElement.lang = htmlLang(lang);
  document.documentElement.dataset.duetLang = lang;
}
if (hasWindow) {
  applyToDocument();
  langStore.subscribe(applyToDocument);
  // ?lang= has done its job: take it out of the address so a reload keeps the child's own later choice
  if (start.source === 'address') {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('lang');
      const h = url.hash.indexOf('?');
      if (h >= 0) { const p = new URLSearchParams(url.hash.slice(h + 1)); p.delete('lang'); url.hash = url.hash.slice(0, h) + (p.toString() ? `?${p}` : ''); }
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    } catch { /* the address keeps ?lang=; harmless */ }
  }
  // another tab of DUET Jugnu, or the LMS while DUET Jugnu has no choice of its own, changed the language
  window.addEventListener('storage', event => followStorage(langStore, storage, event));
}

export const getLang = () => langStore.get();
export const setLang = lang => langStore.set(lang);
export const useLang = () => useSyncExternalStore(langStore.subscribe, langStore.get, langStore.get);

/** text(table, key, vars, lang): table rows are [English, हिन्दी, Hinglish]; {name} placeholders are filled. */
export function text(table, key, vars = {}, lang = getLang()) {
  const row = table[key];
  let s = row ? (row[LANGS.indexOf(lang)] || row[0]) : key;
  for (const [k, v] of Object.entries(vars || {})) s = s.split(`{${k}}`).join(String(v));
  return s;
}
