// Hand in to my LMS (Build 17, Hand-in 2.0): DUET Jugnu sends a project file and a picture of the stage to the student's own
// DUET STEM LMS on the same website (duetpower.in/duetblox → duetpower.in/lms). The LMS's own panel (lms/js/duet-handin.js,
// loaded from the LMS) shows the student what will be sent, lets them pick the lesson and confirm, and calls the LMS with the
// student's own LMS sign-in and CSRF token – nothing of the LMS is kept here. Signed out → the panel's "sign in to the LMS
// first" path. Another website (a local copy, a classroom server) has no LMS: the button says so.
import {getLang, lmsCode} from '../i18n/lang.js';

export const LMS_PATH = '/lms/';
export const PANEL_V = 'h2';   // lms-build/school/duet-handin.js version (chemlab/integrate/patch.py HANDIN_V; h2: Build 17 review round 1)

/** The LMS on this website, or '' when DUET Jugnu is not served beside it (only http(s) on a real host or a local test copy). */
export function lmsRoot(loc = globalThis.location) {
  if (!loc || !/^https?:$/.test(loc.protocol)) return '';
  return new URL(LMS_PATH, loc.origin).href;
}
/** A safe file name for the LMS (it keeps letters, numbers, spaces and . _ ( ) -). */
export function fileName(name, ext, fallback = 'DUET Jugnu project') {
  const base = String(name || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ._()-]/gu, '').replace(/\s+/g, ' ').trim().replace(/^[.\s]+|\.+$/g, '').slice(0, 60) || fallback;   // (no leading dots, as the LMS)
  return base.toLowerCase().endsWith('.' + ext) ? base : `${base}.${ext}`;
}
let loading = null;
/** load the LMS's hand-in panel once (same website); rejects when it cannot be loaded (offline, no LMS here) */
export function loadPanel(doc = document, win = window) {
  if (win.DuetHandin && win.DuetHandin.panel) return Promise.resolve(win.DuetHandin);
  if (loading) return loading;
  const root = lmsRoot(win.location); if (!root) return Promise.reject(Object.assign(new Error('no-lms'), {key: 'noLms'}));
  win.DUET_HANDIN_EMBED = true;
  loading = new Promise((resolve, reject) => {
    const s = doc.createElement('script'); s.src = `${root}js/duet-handin.js?v=${PANEL_V}`; s.async = true;
    s.onload = () => win.DuetHandin && win.DuetHandin.panel ? resolve(win.DuetHandin) : reject(Object.assign(new Error('no-lms'), {key: 'noLms'}));
    s.onerror = () => { s.remove(); reject(Object.assign(new Error('offline'), {key: 'handInOffline'})); };
    doc.head.appendChild(s);
  }).finally(() => { if (!win.DuetHandin) loading = null; });
  return loading;
}
/** a picture of a canvas as a JPEG (at most `max` px wide or high); a WebGL canvas that keeps no drawing buffer is copied
    just after its next frame is drawn (the copy is made before the browser shows that frame), else nothing (null) */
export function grabCanvas(canvas, {max = 1280, wait = 1500, quality = 0.86} = {}) {
  return new Promise(resolve => {
    if (!canvas || !canvas.width || !canvas.height) { resolve(null); return; }
    const toJpeg = () => {
      try {
        const k = Math.min(1, max / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(canvas.width * k)); c.height = Math.max(1, Math.round(canvas.height * k));
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, 0, c.width, c.height);
        const px = g.getImageData(0, 0, c.width, c.height).data; let same = true;   // an empty (blank) picture is no picture
        for (let i = 4; i < px.length && same; i += 4 * 97) if (px[i] !== px[0] || px[i + 1] !== px[1] || px[i + 2] !== px[2]) same = false;
        if (same) return Promise.resolve(null);
        return new Promise(ok => c.toBlob(b => ok(b), 'image/jpeg', quality));
      } catch { return Promise.resolve(null); }
    };
    let gl = null;
    try { gl = canvas.getContext('webgl') || canvas.getContext('webgl2') || canvas.getContext('experimental-webgl'); } catch { gl = null; }
    if (!gl) { toJpeg().then(resolve); return; }
    if (gl.getContextAttributes && gl.getContextAttributes()?.preserveDrawingBuffer) { toJpeg().then(resolve); return; }
    const names = ['drawElements', 'drawArrays']; const orig = {}, own = {}; let done = false, queued = false;
    const finish = blob => { if (done) return; done = true; clearTimeout(timer); for (const n of names) { try { if (own[n]) gl[n] = orig[n]; else delete gl[n]; } catch { /* the context is gone */ } } resolve(blob); };
    for (const n of names) {
      orig[n] = gl[n]; own[n] = Object.prototype.hasOwnProperty.call(gl, n);
      gl[n] = function (...args) { const r = orig[n].apply(this, args); if (!queued) { queued = true; queueMicrotask(() => toJpeg().then(finish)); } return r; };
    }
    const timer = setTimeout(() => toJpeg().then(finish), wait);   // nothing drew meanwhile: try once as it is
  });
}
/** the Scratch stage inside the Blocks editor (same website): its canvas, the biggest one in the editor */
export function scratchStageCanvas(iframe) {
  try {
    const doc = iframe?.contentDocument; if (!doc) return null;
    const all = [...doc.querySelectorAll('canvas')].filter(c => c.width > 0 && c.height > 0);
    const stage = all.find(c => c.closest('[class*="stage_stage"], [class*="stage-wrapper"]'));
    return stage || all.sort((a, b) => b.width * b.height - a.width * a.height)[0] || null;
  } catch { return null; }
}
/** open the LMS's panel for this work */
export async function handIn({title, files, shot}) {
  const H = await loadPanel();
  return new Promise(resolve => H.panel({app: 'jugnu', title, files, shot, lang: lmsCode(getLang()), onDone: lesson => resolve({ok: true, lesson}), onCancel: () => resolve({ok: false})}));
}
