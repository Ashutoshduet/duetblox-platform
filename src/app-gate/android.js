// DUET Jugnu's Android app (Build 27): what the phone's web view does differently from a computer's browser.
// Only the Android build (__DUET_ANDROID__) runs installAndroid(); the website is unchanged.
//  - Downloads (.duet projects, .sb3, pictures, CSV, reports…): an <a download> click hands the file to the app, which
//    opens Android's own "save to" screen (no storage permission). Without the app's bridge (a browser test of the app
//    files) the browser downloads it as usual.
//  - The microphone is not used by the app (it has no microphone permission): a sound recording asks for it, so it gets
//    a clear note in English, हिन्दी and Hinglish – recording works in Chrome or Edge on a computer – instead of an
//    error alone. Sound files from the device can still be added.
//  - Print (KG worksheets, cards, the floor mat): Android's own print screen (a printer or "Save as PDF").
//  - The same for the Scratch-based editor and the Titli Blocks stage, which run in frames of the same page.
import {st} from '../i18n/shell.js';
import {ANDROID} from './gate.js';

const native = () => (typeof window !== 'undefined' && window.DuetNative && typeof window.DuetNative.saveStart === 'function' ? window.DuetNative : null);
const CHUNK = 192 * 1024; // bytes per call to the app (base64 makes them a third larger)

function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/** hands a file to the app's "save to" screen; false when there is no app bridge (then the browser downloads it) */
export async function saveToDevice(blob, name) {
  const N = native(); if (!N) return false;
  const safe = String(name || 'DUET Jugnu file').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().slice(0, 120) || 'DUET Jugnu file';
  const token = N.saveStart(safe, blob.type || 'application/octet-stream');
  if (!token) { notice(st('appSaveFailed'), 'e'); return true; }
  const bytes = new Uint8Array(await blob.arrayBuffer());
  for (let i = 0; i < bytes.length; i += CHUNK) {
    if (!N.saveChunk(token, toBase64(bytes.subarray(i, i + CHUNK)))) { notice(st('appSaveFailed'), 'e'); return true; }
  }
  N.saveEnd(token);
  return true;
}

async function saveAnchor(a) {
  const href = a.href, name = a.getAttribute('download') || decodeURIComponent((href.split('?')[0].split('/').pop()) || '') || 'DUET Jugnu file';
  try { const r = await fetch(href); if (!r.ok) throw new Error(String(r.status)); await saveToDevice(await r.blob(), name); }
  catch { notice(st('appSaveFailed'), 'e'); }
}

// a small message at the bottom of the screen (the app's own words; it goes away by itself)
let noticeTimer = 0;
export function notice(message, kind = '') {
  let el = document.getElementById('duet-app-notice');
  if (!el) {
    el = document.createElement('div'); el.id = 'duet-app-notice'; el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147482000;max-width:min(560px,calc(100vw - 32px));padding:12px 18px;border-radius:14px;background:#1d2433;color:#fff;font:600 15px/1.4 system-ui,"Noto Sans Devanagari",sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.35);text-align:center';
    document.body.appendChild(el);
  }
  el.textContent = message; el.style.background = kind === 'e' ? '#7a2618' : '#1d2433'; el.hidden = false;
  clearTimeout(noticeTimer); noticeTimer = setTimeout(() => { el.hidden = true; }, 6000);
}

/** the full note for a part that works only on a computer ('mic' | 'boards' | 'classroom' | 'pose') */
export function appNote(kind) {
  const key = {mic: 'appMicNote', boards: 'appBoardsNote', classroom: 'appClassroomNote', pose: 'appPoseNote'}[kind];
  return key ? st(key) : '';
}

// a file of this page (a blob: or data: address, or one of the app's own files) – never another website
const ours = (a) => /^(blob:|data:)/.test(a.href) || (a.protocol === 'https:' && a.origin === window.location.origin);

function patchWindow(w) {
  if (!w || w.__duetAndroid) return;
  try {
    w.__duetAndroid = true;
    // downloads
    const A = w.HTMLAnchorElement && w.HTMLAnchorElement.prototype;
    if (A && native()) {
      const click = A.click;
      A.click = function () { if (this.hasAttribute('download') && ours(this)) { saveAnchor(this); return; } return click.call(this); };
      w.document.addEventListener('click', (e) => {
        const a = e.target && e.target.closest && e.target.closest('a[download]');
        if (!a || !ours(a)) return;
        e.preventDefault(); e.stopPropagation(); saveAnchor(a);
      }, true);
    }
    // the microphone
    const md = w.navigator && w.navigator.mediaDevices;
    if (md && typeof md.getUserMedia === 'function') {
      const gum = md.getUserMedia.bind(md);
      md.getUserMedia = (c) => {
        if (c && c.audio) { notice(appNote('mic')); return Promise.reject(new w.DOMException(appNote('mic'), 'NotAllowedError')); }
        return gum(c);
      };
    }
    // print
    if (window.DuetNative && typeof window.DuetNative.print === 'function') w.print = () => { try { window.DuetNative.print('DUET Jugnu'); } catch { /* no print service */ } };
  } catch { /* a frame that is not ours */ }
}

/** once at start (main.jsx), in the Android build only */
export function installAndroid() {
  if (!ANDROID || typeof window === 'undefined') return;
  document.documentElement.dataset.duetApp = 'android';
  patchWindow(window);
  // the app tells the page how a save ended
  window.addEventListener('duet-native-save', (e) => {
    const d = e.detail || {};
    if (d.ok) notice(st('appSaved', {name: d.name || ''}));
    else if (!d.cancelled) notice(st('appSaveFailed'), 'e');
  });
  // frames of the same page (the Scratch-based editor, the Titli Blocks stage): the same rules once they load
  const watch = (f) => { if (f.__duetWatch) return; f.__duetWatch = true; const p = () => { try { patchWindow(f.contentWindow); } catch { /* other origin */ } }; f.addEventListener('load', p); p(); };
  const scan = () => document.querySelectorAll('iframe').forEach(watch);
  new MutationObserver(scan).observe(document.documentElement, {childList: true, subtree: true});
  scan();
}
