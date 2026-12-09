// DUET Jugnu on Google Play (Build 27): the free demo and the DUET STEM school code, in the Android app only.
// The build flag DUETBLOX_TARGET=android (vite.config.js → __DUET_ANDROID__) turns this on; the website build
// (duetpower.in/duetblox) leaves it off, so everything there stays open as before.
// The code screen is the one every DUET STEM app uses (./duetgate.js, app id "jugnu"; a code whose list of apps has
// "*" or "jugnu" opens the full app). Without a code the app is a free demo:
//   free   – Workspace home, Titli Blocks with its basic blocks (motion, looks, events, control, sound, pen), the three
//            story starters (sample projects), the two Titli Blocks guided lessons, the KG picture course's warm-up and
//            Unit 1 (13 lessons, voice in English, हिन्दी and Hinglish), My projects, the language switch
//   locked – Blocks (the Scratch-based editor with its AI, board and classroom extensions), ML Studio, Titli Blocks'
//            AI and Devices blocks, Boards & robots, Circuit Lab, Python, Python Blocks, Challenge, Analog / SPICE,
//            Classroom, the other guided lessons, KG Units 2–8, the KG story maker and turn-taking play
// A locked part never shows an error: it brings up the code screen ("Back to the free demo" closes it).
import {useSyncExternalStore} from 'react';
import {getLang, setLang, langStore, LANGS, LANG_NAMES, text} from '../i18n/lang.js';

export const ANDROID = typeof __DUET_ANDROID__ !== 'undefined' && __DUET_ANDROID__;

export const FREE_PAGES = new Set(['home', 'junior', 'kg', 'learn', 'projects']);
export const FREE_JUNIOR_CATEGORIES = new Set(['motion', 'looks', 'events', 'control', 'sound', 'pen', 'all']);
export const LOCKED_JUNIOR_CATEGORIES = new Set(['ai', 'devices']);
export const FREE_KG_UNITS = new Set(['w', 'u1']);
// the demo's line on the code screen's "Try the free demo" button
export const DEMO_TEXT = {
  en: 'Titli Blocks, 3 story starters, 2 guided lessons, KG warm-up and Unit 1',
  hi: 'तितली ब्लॉक्स, 3 कहानी स्टार्टर, 2 पाठ, KG वॉर्म-अप और यूनिट 1',
  hg: 'Titli Blocks, 3 story starters, 2 lessons, KG warm-up aur Unit 1',
};

let state = ANDROID ? 'need' : 'ok';
const listeners = new Set();
const emit = () => { for (const l of [...listeners]) l(); };
const setState = (next) => { if (next && next !== state) { state = next; emit(); } };
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };

/** true when everything is open: the website, or the app with a valid school code */
export const isFull = () => !ANDROID || state === 'ok';
export const gateState = () => state;
export const useFull = () => useSyncExternalStore(subscribe, isFull, isFull);

/** a page of the sidebar may open: always on the website; in the app's demo only the free pages */
export const pageAllowed = (page) => isFull() || FREE_PAGES.has(page);
/** a guided-lesson starter may open (the Titli Blocks ones are free) */
export const starterAllowed = (plan) => isFull() || plan?.type === 'junior';
/** a KG lesson may open (the warm-up and Unit 1 are free) */
export const kgLessonAllowed = (lesson) => isFull() || FREE_KG_UNITS.has(lesson?.unit);
export const juniorCategoryAllowed = (id) => isFull() || !LOCKED_JUNIOR_CATEGORIES.has(id);

/** asks for the full version: true when it is open; otherwise the code screen comes up and false is returned */
export function requireFull() {
  if (isFull()) return true;
  try { window.DuetGate?.allow(false); } catch { /* the code screen could not open: the part simply stays closed */ }
  return false;
}
/** the code screen on demand (the sidebar's "School code" button in the demo) */
export function openCodeScreen() { try { window.DuetGate?.open('locked'); } catch { /* nothing to show */ } }

let started = null;
/** starts the code screen once, before the app is drawn (main.jsx); does nothing on the website */
export function startGate() {
  if (!ANDROID || started) return started;
  started = (async () => {
    window.DuetGateList = new URL('/licences.json', window.location.origin).href;
    window.DuetGateLogo = new URL('./duet-stem-logo-light.png', import.meta.url).href; // the official logo (light letters), bundled
    await import('./duetgate.js');
    const G = window.DuetGate;
    G.init({
      app: 'jugnu', title: 'DUET Jugnu',
      lang: () => getLang(),
      langs: LANGS.map((id) => [id, LANG_NAMES[id]]),
      setLang: (id) => setLang(id),
      demo: DEMO_TEXT,
      onChange: (s) => setState(s),
    });
    setState(G.state);
    // the app's own language switch changes the open code screen too
    langStore.subscribe(() => { try { if (G.active) G.domShow(); } catch { /* not shown */ } });
  })().catch(() => { setState('demo'); });
  return started;
}

/** [English, हिन्दी, Hinglish] rows used only by the gate's own small texts */
export const gt = (row, vars) => text({r: row}, 'r', vars);
