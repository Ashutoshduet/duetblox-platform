// Open one planned item by link (Build 13, DUET Sopaan – the CT & AI year planner in the LMS).
// /duetblox/?open=py.<activity>  Python Blocks with that activity     /duetblox/?open=learn.<lesson>  that Learn lesson
// /duetblox/?open=ml.<kind>      ML Studio (image, sound, pose, text, numbers, objects)
// The app's own "current item" is written before the app starts (each page reads its store once, when it loads), the
// address becomes #/<page> and ?open= is dropped, so a reload or a bookmark behaves like a normal visit. Unknown ids
// change nothing; other query words (?lang=) stay.
import {ACTIVITIES} from '../pyblocks/activities.js';
import {PROGRESS_KEY as PY_KEY, emptyProgress as pyEmpty} from '../pyblocks/progress.js';
import {LESSONS} from '../learn/lessons.js';

export const OPEN_PAGES = {py: 'pyblocks', learn: 'learn', ml: 'ml'};
export const ML_KINDS = ['image', 'sound', 'pose', 'text', 'numbers', 'objects'];
const LEARN_KEY = 'duetblox-learning-v1';

/** {kind, id} from ?open=kind.id, or null. */
export function parseOpen(search = '') {
  let v = null;
  try { v = new URLSearchParams(String(search).replace(/^\?/, '')).get('open'); } catch { return null; }
  const m = /^(py|learn|ml)\.([a-z0-9-]{1,40})$/.exec(v || '');
  return m ? {kind: m[1], id: m[2]} : null;
}

function readJSON(storage, key) { try { const s = storage?.getItem(key); return s ? JSON.parse(s) : null; } catch { return null; } }
function writeJSON(storage, key, value) { try { storage?.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }

/** Makes the item the current one in its page's store; returns the page to show, or null for an unknown item. */
export function applyOpen(link, storage) {
  if (!link) return null;
  if (link.kind === 'py') {
    if (!ACTIVITIES.some(a => a.id === link.id)) return null;
    const saved = readJSON(storage, PY_KEY);
    const next = saved && saved.version === 1 && typeof saved === 'object' ? saved : pyEmpty();
    next.current = link.id;
    writeJSON(storage, PY_KEY, next);
    return OPEN_PAGES.py;
  }
  if (link.kind === 'learn') {
    if (!LESSONS.some(l => l.id === link.id)) return null;
    const saved = readJSON(storage, LEARN_KEY);
    if (saved && saved.version === 1 && typeof saved === 'object') { saved.selected = link.id; writeJSON(storage, LEARN_KEY, saved); }
    else writeJSON(storage, LEARN_KEY, {version: 1, locale: 'en', selected: link.id, active: null, steps: {}, completed: {}});
    return OPEN_PAGES.learn;
  }
  if (link.kind === 'ml') return ML_KINDS.includes(link.id) ? OPEN_PAGES.ml : null;
  return null;
}

/** The address after opening: ?open= removed (other words kept), #/<page>. */
export function cleanAddress(href, page) {
  const u = new URL(href);
  u.searchParams.delete('open');
  if (page) u.hash = '#/' + page;
  return u.pathname + u.search + u.hash;
}

export function bootOpen(win = globalThis.window) {
  try {
    if (!win?.location) return null;
    const link = parseOpen(win.location.search);
    if (!link) return null;
    let storage = null; try { storage = win.localStorage; } catch { /* private mode: the page still opens */ }
    const page = applyOpen(link, storage);
    win.history?.replaceState?.(win.history.state, '', cleanAddress(win.location.href, page));
    return page;
  } catch { return null; }
}
