// The story maker (Build 18; working name "Kahani Kona"): a child's own stories – a place, up to three friends and
// picture blocks for each friend – kept ONLY in this browser (localStorage), per picture avatar. No words, no names.
// A child can make, change and play stories; only a grown-up (behind the gate) deletes them.
import {normalizeProgram} from './engine.js';

export const STORY_KEY = 'duetblox:kg:stories:v1';
export const MAX_STORIES = 6, MAX_CAST = 3;
// our own places and friends (art.js), with Indian everyday themes
export const STORY_PLACES = ['village', 'garden', 'farm', 'pond', 'road', 'night', 'stage', 'courtyard', 'school', 'sky'];
export const STORY_CAST = ['zuni', 'cow', 'peacock', 'parrot', 'cat', 'rabbit', 'frog', 'rooster', 'elephant', 'monkey', 'tiger', 'kid', 'auto', 'bus', 'drum', 'sun'];
const R = (type, extra = {}) => ({type, ...extra});
// the picture blocks of the story maker (one palette for every story)
export const STORY_PALETTE = [R('right', {value: 1}), R('left', {value: 1}), R('up', {value: 1}), R('down', {value: 1}), R('hop'), R('spin'), R('grow'), R('shrink'),
  R('hide'), R('show'), R('say', {choice: 'heart'}), R('say', {choice: 'hello'}), R('sound', {choice: 'drum'}), R('sound', {choice: 'bell'}), R('sound', {choice: 'clap'}), R('repeat', {value: 2, children: []})];
const PLACES = {1: [[2, 1]], 2: [[1, 1], [3, 1]], 3: [[0, 1], [2, 1], [4, 1]]};

/** A story as a lesson the player can run: a 5 × 3 stage, one line of blocks per friend, nothing to check. */
export function storyLesson(story) {
  const cast = story.cast.slice(0, MAX_CAST), at = PLACES[cast.length] || PLACES[1];
  return {id: 'story', unit: 'story', kind: 'story', numbers: false,
    scene: {cols: 5, rows: 3, bg: story.place, actors: cast.map((art, i) => ({id: `a${i}`, art, x: at[i][0], y: at[i][1]}))},
    strips: cast.map((_, i) => ({actor: `a${i}`, trigger: story.triggers?.[i] === 'tap' ? 'tap' : 'flag'})),
    palette: STORY_PALETTE, solution: [], goal: []};
}
/** a clean copy of a story, or null when it cannot be one */
export function cleanStory(s) {
  if (!s || typeof s !== 'object' || !STORY_PLACES.includes(s.place) || !Array.isArray(s.cast)) return null;
  const cast = s.cast.filter((a) => STORY_CAST.includes(a)).slice(0, MAX_CAST);
  if (!cast.length) return null;
  const triggers = cast.map((_, i) => (s.triggers?.[i] === 'tap' ? 'tap' : 'flag'));
  const out = {id: /^s[a-z0-9]{1,12}$/.test(s.id) ? s.id : null, place: s.place, cast, triggers, program: {scripts: cast.map(() => ({blocks: []}))}, updated: Number(s.updated) || 0};
  try { const p = normalizeProgram(storyLesson(out), s.program); out.program = {scripts: p.scripts.map((x) => ({blocks: x.blocks}))}; } catch { /* broken blocks: an empty story */ }
  return out;
}
function sanitize(d) {
  const out = {version: 1, profiles: {}};
  if (!d || typeof d !== 'object' || d.version !== 1) return out;
  for (const [pid, list] of Object.entries(d.profiles || {}).slice(0, 40)) {
    if (!/^[a-z]+-[0-5]$/.test(pid) || !Array.isArray(list)) continue;
    const seen = new Set(), stories = [];
    for (const s of list.slice(0, MAX_STORIES)) { const c = cleanStory(s); if (c?.id && !seen.has(c.id)) { seen.add(c.id); stories.push(c); } }
    if (stories.length) out.profiles[pid] = stories;
  }
  return out;
}
const newId = () => 's' + Date.now().toString(36).slice(-6) + Math.floor(Math.random() * 1296).toString(36);

export function createStoryStore(storage = (() => { try { return globalThis.localStorage; } catch { return null; } })()) {
  let data = {version: 1, profiles: {}}, listeners = new Set(), persisted = true;
  const load = () => { try { const raw = storage?.getItem(STORY_KEY); data = raw ? sanitize(JSON.parse(raw)) : {version: 1, profiles: {}}; } catch { persisted = false; } };
  load();
  const commit = (next) => { data = next; try { storage?.setItem(STORY_KEY, JSON.stringify(data)); persisted = Boolean(storage); } catch { persisted = false; } for (const l of listeners) l(); };
  return {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    snapshot: () => data,
    persisted: () => persisted,
    reload() { load(); for (const l of listeners) l(); },
    list: (pid) => data.profiles[pid] || [],
    get: (pid, sid) => (data.profiles[pid] || []).find((s) => s.id === sid) || null,
    full: (pid) => (data.profiles[pid] || []).length >= MAX_STORIES,
    /** save a new or changed story of a child; returns its id (null when the shelf is full or the story is not valid) */
    save(pid, story) {
      if (!/^[a-z]+-[0-5]$/.test(pid)) return null;
      const list = [...(data.profiles[pid] || [])], c = cleanStory({...story, id: story.id || newId(), updated: Date.now()});
      if (!c) return null;
      const i = list.findIndex((s) => s.id === c.id);
      if (i >= 0) list[i] = c; else if (list.length >= MAX_STORIES) return null; else list.push(c);
      commit({...data, profiles: {...data.profiles, [pid]: list}});
      return c.id;
    },
    /** grown-ups only (the adult area): one story, or every story of a child */
    remove(pid, sid) { const list = (data.profiles[pid] || []).filter((s) => s.id !== sid); const profiles = {...data.profiles}; if (list.length) profiles[pid] = list; else delete profiles[pid]; commit({...data, profiles}); },
    removeAll(pid) { const profiles = {...data.profiles}; delete profiles[pid]; commit({...data, profiles}); },
  };
}
