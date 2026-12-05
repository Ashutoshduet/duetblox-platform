// Python Blocks progress, kept in this browser only (localStorage).  Each
// activity remembers the student's blocks or text, best stars and hints used.

export const PROGRESS_KEY = 'duetblox-python-blocks-v1';
const MAX_SAVED_CHARS = 400000;

export const emptyProgress = () => ({version: 1, current: null, speed: 6, showTarget: true, showGrid: true, activities: {}});

const clampStars = value => Number.isInteger(value) ? Math.max(0, Math.min(3, value)) : 0;

export function normalizeProgress(value, knownIds = null) {
  const next = emptyProgress();
  if (!value || value.version !== 1 || typeof value !== 'object') return next;
  if (typeof value.current === 'string' && (!knownIds || knownIds.has(value.current))) next.current = value.current;
  if (Number.isInteger(value.speed)) next.speed = Math.max(1, Math.min(10, value.speed));
  if (typeof value.showTarget === 'boolean') next.showTarget = value.showTarget;
  if (typeof value.showGrid === 'boolean') next.showGrid = value.showGrid;
  for (const [id, entry] of Object.entries(value.activities || {})) {
    if (!entry || typeof entry !== 'object' || (knownIds && !knownIds.has(id))) continue;
    const clean = {stars: clampStars(entry.stars), hints: Number.isInteger(entry.hints) ? Math.max(0, Math.min(5, entry.hints)) : 0};
    if (entry.mode === 'text' || entry.mode === 'blocks') clean.mode = entry.mode;
    if (typeof entry.text === 'string' && entry.text.length <= 200000) clean.text = entry.text;
    if (entry.workspace && typeof entry.workspace === 'object') clean.workspace = entry.workspace;
    if (typeof entry.input === 'string' && entry.input.length <= 4000) clean.input = entry.input;
    if (entry.usedSolution === true) clean.usedSolution = true;
    next.activities[id] = clean;
  }
  return next;
}

export function createProgressStore(storage, knownIds = null) {
  let state = emptyProgress(), storageError = false;
  const listeners = new Set();
  try {
    const saved = storage?.getItem(PROGRESS_KEY);
    if (saved) state = normalizeProgress(JSON.parse(saved), knownIds);
  } catch {storageError = true;}
  let snapshot = {progress: state, storageError};
  const emit = () => {snapshot = {progress: state, storageError}; for (const listener of listeners) listener();};
  const persist = () => {
    try {
      if (!storage) throw new Error('Local storage is unavailable.');
      let text = JSON.stringify(state);
      if (text.length > MAX_SAVED_CHARS) {
        // Keep stars; drop the oldest saved programs if the store grows too big.
        const trimmed = structuredClone(state);
        for (const [id, entry] of Object.entries(trimmed.activities)) {
          if (id === trimmed.current) continue;
          delete entry.workspace; delete entry.text;
          text = JSON.stringify(trimmed);
          if (text.length <= MAX_SAVED_CHARS) break;
        }
      }
      storage.setItem(PROGRESS_KEY, text);
      storageError = false;
    } catch {storageError = true;}
  };
  const update = (change, {save = true} = {}) => {
    state = change(structuredClone(state));
    if (save) persist();
    emit();
  };
  const entry = (draft, id) => (draft.activities[id] ||= {stars: 0, hints: 0});
  return {
    snapshot: () => snapshot,
    subscribe(listener) {listeners.add(listener); return () => listeners.delete(listener);},
    setCurrent: id => update(draft => {draft.current = id; return draft;}),
    setPrefs: prefs => update(draft => Object.assign(draft, prefs)),
    saveWork: (id, work) => update(draft => {
      const target = entry(draft, id);
      for (const key of ['workspace', 'text', 'mode', 'input']) if (key in work) {
        if (work[key] === undefined || work[key] === null) delete target[key]; else target[key] = work[key];
      }
      return draft;
    }),
    recordResult: (id, stars) => update(draft => {const target = entry(draft, id); target.stars = Math.max(target.stars, clampStars(stars)); return draft;}),
    useHint: id => update(draft => {const target = entry(draft, id); target.hints = Math.min(5, target.hints + 1); return draft;}),
    markSolution: id => update(draft => {entry(draft, id).usedSolution = true; return draft;}),
    resetActivity: id => update(draft => {const old = draft.activities[id]; draft.activities[id] = {stars: old?.stars || 0, hints: 0}; return draft;}),
    refresh(raw) {
      try {state = raw === null ? emptyProgress() : normalizeProgress(JSON.parse(raw), knownIds); storageError = false;}
      catch {storageError = true;}
      emit();
    }
  };
}

export function totals(progress, activities) {
  let done = 0, stars = 0;
  for (const activity of activities) {
    const value = progress.activities[activity.id]?.stars || 0;
    if (value > 0) done++;
    stars += value;
  }
  return {done, stars, total: activities.length, maxStars: activities.length * 3};
}
