// Build 28 – "Resume" for the KG picture course: each child's blocks in each lesson are kept on this device, so a lesson
// opens where the child left it (after going back to the map, closing the app or reloading). Nothing leaves the device.
const KEY = 'duetblox:kg:drafts:v1';
const MAX_BYTES = 200000;
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
export const kgDrafts = {
  get(profileId, lessonId) { const p = read()[profileId]; return p && p[lessonId] && Array.isArray(p[lessonId].scripts) ? p[lessonId] : null; },
  put(profileId, lessonId, program) {
    if (!profileId || !lessonId || !program) return;
    const all = read(); all[profileId] = {...(all[profileId] || {}), [lessonId]: {scripts: program.scripts}};
    try { const text = JSON.stringify(all); if (text.length < MAX_BYTES) localStorage.setItem(KEY, text); } catch {}
  },
  clear(profileId, lessonId) { const all = read(); if (!all[profileId]) return; delete all[profileId][lessonId]; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {} },
};
