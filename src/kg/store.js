// Child profiles and progress for the KG course, kept ONLY in this browser (localStorage). A profile is a picture
// avatar (animal + colour) – no names, no typing, nothing about the child leaves the device. If storage is blocked
// (private window) the course still works for this visit from memory.
export const KG_STORE_KEY = 'duetblox:kg:v1';
export const ANIMALS = ['lion', 'elephant', 'tiger', 'monkey', 'rabbit', 'cat', 'dog', 'owl', 'frog', 'panda', 'bear', 'parrot'];
export const MAX_PROFILES = 36;
// settings: voiceOn – the children hear the recorded voice (Build 18: on unless an adult turns it off);
// voiceLang – 'app' (the DUET Jugnu language), 'en', 'hi' or 'hg'
const fresh = () => ({version: 1, profiles: {}, current: null, settings: {lang: 'en', voiceOn: true, voiceLang: 'app', sound: true, openAll: false}});

function sanitize(d) {
  const out = fresh();
  if (!d || d.version !== 1 || typeof d !== 'object') return out;
  const s = d.settings || {};
  out.settings = {lang: ['en', 'hi', 'hg'].includes(s.lang) ? s.lang : 'en', voiceOn: s.voiceOn !== false, voiceLang: ['app', 'en', 'hi', 'hg'].includes(s.voiceLang) ? s.voiceLang : 'app', sound: s.sound !== false, openAll: s.openAll === true};
  for (const [id, p] of Object.entries(d.profiles || {}).slice(0, MAX_PROFILES)) {
    if (!/^[a-z]+-[0-5]$/.test(id) || !ANIMALS.includes(p?.animal)) continue;
    const stars = {};
    for (const [lesson, n] of Object.entries(p.stars || {})) if (/^[a-z0-9-]{1,10}$/.test(lesson) && Number.isInteger(n) && n >= 1 && n <= 3) stars[lesson] = n;
    out.profiles[id] = {animal: p.animal, color: Math.max(0, Math.min(5, p.color | 0)), stars, last: typeof p.last === 'string' ? p.last.slice(0, 10) : null, created: Number(p.created) || 0};
  }
  out.current = out.profiles[d.current] ? d.current : null;
  return out;
}

export function createKGStore(storage = (() => { try { return globalThis.localStorage; } catch { return null; } })()) {
  let data = fresh(), listeners = new Set(), persisted = true;
  try { const raw = storage?.getItem(KG_STORE_KEY); if (raw) data = sanitize(JSON.parse(raw)); } catch { persisted = false; }
  const emit = () => { for (const l of listeners) l(); };
  const commit = (next) => {
    data = next;
    try { storage?.setItem(KG_STORE_KEY, JSON.stringify(data)); persisted = Boolean(storage); } catch { persisted = false; }
    emit();
  };
  return {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    snapshot: () => data,
    persisted: () => persisted,
    reload() { try { const raw = storage?.getItem(KG_STORE_KEY); data = raw ? sanitize(JSON.parse(raw)) : fresh(); } catch { /* keep memory */ } emit(); },
    addProfile(animal, color) {
      if (!ANIMALS.includes(animal)) throw new Error('unknown avatar');
      const id = `${animal}-${Math.max(0, Math.min(5, color | 0))}`;
      if (!data.profiles[id] && Object.keys(data.profiles).length >= MAX_PROFILES) throw new Error('too many children');
      commit({...data, current: id, profiles: {...data.profiles, [id]: data.profiles[id] || {animal, color: color | 0, stars: {}, last: null, created: Date.now()}}});
      return id;
    },
    select(id) { if (id === null || data.profiles[id]) commit({...data, current: id}); },
    removeProfile(id) { const profiles = {...data.profiles}; delete profiles[id]; commit({...data, profiles, current: data.current === id ? null : data.current}); },
    record(id, lessonId, stars) {
      const p = data.profiles[id]; if (!p) return false;
      const best = Math.max(p.stars[lessonId] || 0, stars | 0);
      commit({...data, profiles: {...data.profiles, [id]: {...p, stars: best ? {...p.stars, [lessonId]: Math.min(3, best)} : p.stars, last: lessonId}}});
      return best > (p.stars[lessonId] || 0);
    },
    setLast(id, lessonId) { const p = data.profiles[id]; if (p && p.last !== lessonId) commit({...data, profiles: {...data.profiles, [id]: {...p, last: lessonId}}}); },
    resetProgress(id = null) {
      const profiles = Object.fromEntries(Object.entries(data.profiles).map(([k, p]) => [k, id === null || k === id ? {...p, stars: {}, last: null} : p]));
      commit({...data, profiles});
    },
    setSettings(patch) { commit({...data, settings: sanitize({version: 1, settings: {...data.settings, ...patch}}).settings}); },
  };
}

/** Which lessons a child may open: the first lesson of the course, every lesson already done, and the one after
 *  the furthest lesson done (or everything when the adult turned "open all lessons" on). */
export function unlockedLessons(lessons, profile, openAll = false) {
  if (openAll) return new Set(lessons.map((l) => l.id));
  const open = new Set([lessons[0].id]);
  lessons.forEach((l, i) => { if (profile?.stars?.[l.id]) { open.add(l.id); if (lessons[i + 1]) open.add(lessons[i + 1].id); } });
  return open;
}
export const totalStars = (profile) => Object.values(profile?.stars || {}).reduce((n, s) => n + s, 0);
