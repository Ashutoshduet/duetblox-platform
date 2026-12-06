// DUETBlox KG picture course – the engine. Pure functions only (no DOM, no network), so the same code runs a
// lesson on the stage, plays the animated goal and checks the child's program (in the browser and in Node tests).
//
// A program is {scripts:[{actor, trigger:'flag'|'tap'|'bump'|'message', message?, blocks:[block…]}]}; the strips
// (actor + start event) are fixed by the lesson, the child only adds, moves and removes picture blocks.
// A block is {type, value?, choice?, children?}. The stage is a grid of squares: x 0…cols-1 left→right, y 0…rows-1
// top→bottom. Every block is one small step, so a run is a list of frames the stage animates one by one.

export const COLORS = Object.freeze({red: '#e5484d', yellow: '#f5c400', green: '#2fb55d', blue: '#3b82f6', pink: '#ec4f9c', orange: '#f28c28'});
export const SOUNDS = Object.freeze(['drum', 'bell', 'clap', 'horn', 'moo', 'quack', 'meow', 'crow', 'chime']);
export const STICKERS = Object.freeze(['heart', 'star', 'hello', 'mango']);
export const MESSAGE_COLORS = Object.freeze(['orange', 'blue', 'green']);
// Picture blocks. num: the block carries a number (squares or times) the child can change in counting lessons.
export const KG_BLOCKS = Object.freeze({
  right: {cat: 'move', num: true, dx: 1, dy: 0}, left: {cat: 'move', num: true, dx: -1, dy: 0},
  up: {cat: 'move', num: true, dx: 0, dy: -1}, down: {cat: 'move', num: true, dx: 0, dy: 1},
  home: {cat: 'move'},
  hop: {cat: 'look'}, spin: {cat: 'look'}, grow: {cat: 'look'}, shrink: {cat: 'look'}, hide: {cat: 'look'}, show: {cat: 'look'},
  say: {cat: 'look', choices: STICKERS},
  sound: {cat: 'sound', choices: SOUNDS},
  color: {cat: 'color', choices: Object.keys(COLORS)}, paint: {cat: 'color'}, light: {cat: 'color'},
  wait: {cat: 'control'}, repeat: {cat: 'control', num: true, container: true},
  message: {cat: 'event', choices: MESSAGE_COLORS}
});
export const TRIGGERS = Object.freeze(['flag', 'tap', 'bump', 'message']);
export const MAX_NUMBER = 5, MAX_BLOCKS = 24, MAX_FRAMES = 600;
const DANCE = new Set(['hop', 'spin', 'grow', 'shrink']);

export function blockValue(block) {
  const def = KG_BLOCKS[block?.type];
  if (!def?.num) return 1;
  const min = block.type === 'repeat' ? 2 : 1, n = Math.round(Number(block.value));
  return Number.isFinite(n) ? Math.min(MAX_NUMBER, Math.max(min, n)) : min;
}

/** Validate (and copy) a program for a lesson: unknown blocks, wrong strips or too many blocks throw. */
export function normalizeProgram(lesson, program) {
  const strips = lesson.strips || [];
  const scripts = strips.map((strip, i) => {
    const source = program?.scripts?.[i];
    return {actor: strip.actor, trigger: strip.trigger, ...(strip.message ? {message: strip.message} : {}), blocks: copyBlocks(source?.blocks || [], 0)};
  });
  if (countBlocks({scripts}) > MAX_BLOCKS) throw new Error('too many blocks');
  return {scripts};
}
function copyBlocks(blocks, depth) {
  if (!Array.isArray(blocks)) throw new Error('blocks must be a list');
  return blocks.map((b) => {
    const def = KG_BLOCKS[b?.type];
    if (!def) throw new Error('unknown block ' + String(b?.type));
    const out = {type: b.type};
    if (def.num) out.value = blockValue(b);
    if (def.choices) { if (!def.choices.includes(b.choice)) throw new Error('unknown choice ' + b.choice); out.choice = b.choice; }
    if (def.container) { if (depth > 0) throw new Error('a loop inside a loop is not used in KG'); out.children = copyBlocks(b.children || [], depth + 1); }
    return out;
  });
}
export function countBlocks(program) {
  const count = (list) => list.reduce((n, b) => n + 1 + (b.children ? count(b.children) : 0), 0);
  return (program?.scripts || []).reduce((n, s) => n + count(s.blocks || []), 0);
}
export function usesBlock(program, type) {
  const has = (list) => list.some((b) => b.type === type || (b.children && has(b.children)));
  return (program?.scripts || []).some((s) => has(s.blocks || []));
}

/** The starting world of a lesson (a fresh copy every time). */
export function initialWorld(lesson) {
  const s = lesson.scene;
  return {
    cols: s.cols, rows: s.rows,
    actors: s.actors.map((a) => ({id: a.id, art: a.art, x: a.x, y: a.y, home: [a.x, a.y], size: 0, visible: a.visible !== false, spin: 0, say: null, lit: false})),
    items: (s.items || []).map((it, i) => ({i, kind: it.kind, x: it.x, y: it.y, taken: false, lit: false})),
    marks: (s.marks || []).map((m) => ({...m})),
    rocks: (s.rocks || []).map((r) => ({...r})),
    taps: (s.taps || []).map((t, i) => ({i, kind: t.kind, x: t.x, y: t.y, popped: false})),
    paint: {}, color: s.startColor || null, trail: Boolean(s.trail),
  };
}

/** Run a program: events is the trial, e.g. ['flag'] or ['flag', 'tap:drum']. Returns {frames, trace, world}. */
export function simulate(lesson, program, events = lesson.trial || ['flag'], world = initialWorld(lesson)) {
  const prog = normalizeProgram(lesson, program);
  const frames = [], trace = {path: [], actions: [], sounds: [], collected: {}, lit: 0, bonks: 0, runs: [], painted: world.paint, ended: 'done'};
  const hero = world.actors[0];
  trace.path.push([hero.x, hero.y]);
  let budget = MAX_FRAMES, stopAll = false, curAt = null;
  const actorById = (id) => world.actors.find((a) => a.id === id);
  // every frame remembers which picture block made it (at = [strip, block] or [strip, loop, block]) so the strip can light it up
  const push = (f) => { frames.push(curAt ? {...f, at: curAt} : f); if (--budget <= 0) { stopAll = true; trace.ended = 'too-long'; } };
  const act = (actor, kind, extra = {}) => { const a = {actor: actor.id, kind, x: actor.x, y: actor.y, run: currentRun, ...extra}; trace.actions.push(a); return a; };
  let currentRun = -1;
  const paintCell = (x, y, color) => { world.paint[`${x},${y}`] = color; push({t: 'paint', x, y, color}); };

  function enter(actor) {
    // what happens on arrival: collect items, bump into other characters
    if (actor === hero) {
      trace.path.push([actor.x, actor.y]);
      for (const it of world.items) if (!it.taken && it.x === actor.x && it.y === actor.y && it.kind !== 'diya') {
        it.taken = true; trace.collected[it.kind] = (trace.collected[it.kind] || 0) + 1; push({t: 'collect', i: it.i, kind: it.kind});
      }
    }
    if (world.trail && world.color) paintCell(actor.x, actor.y, world.color);
    for (const other of world.actors) if (other !== actor && other.visible && other.x === actor.x && other.y === actor.y) {
      push({t: 'bump', a: actor.id, b: other.id});
      const saved = curAt;
      runScripts('bump', other.id, null, 1);
      runScripts('bump', actor.id, null, 1);
      curAt = saved;
    }
  }
  function step(actor, block, depthRun, at = null) {
    if (stopAll) return false;
    curAt = at;
    const def = KG_BLOCKS[block.type];
    if (block.type === 'repeat') {
      const n = blockValue(block);
      push({t: 'loop', actor: actor.id, n});
      for (let k = 0; k < n; k++) {
        curAt = at; push({t: 'loopTurn', actor: actor.id, k: k + 1, n});
        for (const [ci, child] of (block.children || []).entries()) if (!step(actor, child, depthRun, at ? [...at, ci] : null)) return false;
      }
      curAt = at;
      return true;
    }
    if (def.cat === 'move' && block.type !== 'home') {
      const n = blockValue(block);
      for (let k = 0; k < n; k++) {
        const nx = actor.x + def.dx, ny = actor.y + def.dy;
        const blocked = nx < 0 || ny < 0 || nx >= world.cols || ny >= world.rows || world.rocks.some((r) => r.x === nx && r.y === ny);
        if (blocked) { trace.bonks++; act(actor, 'bonk', {dir: block.type}); push({t: 'bonk', actor: actor.id, dir: block.type, x: actor.x, y: actor.y}); return false; }
        const from = [actor.x, actor.y]; actor.x = nx; actor.y = ny;
        act(actor, 'move', {dir: block.type});
        push({t: 'move', actor: actor.id, from, to: [nx, ny], dir: block.type});
        enter(actor);
        if (stopAll) return false;
      }
      return true;
    }
    switch (block.type) {
      case 'home': { const from = [actor.x, actor.y]; [actor.x, actor.y] = actor.home; act(actor, 'home'); push({t: 'move', actor: actor.id, from, to: [actor.x, actor.y], dir: 'home'}); enter(actor); return !stopAll; }
      case 'hop': act(actor, 'hop'); push({t: 'hop', actor: actor.id}); return true;
      case 'spin': actor.spin++; act(actor, 'spin'); push({t: 'spin', actor: actor.id}); return true;
      case 'grow': actor.size = Math.min(2, actor.size + 1); act(actor, 'grow', {size: actor.size}); push({t: 'size', actor: actor.id, size: actor.size}); return true;
      case 'shrink': actor.size = Math.max(-2, actor.size - 1); act(actor, 'shrink', {size: actor.size}); push({t: 'size', actor: actor.id, size: actor.size}); return true;
      case 'hide': actor.visible = false; act(actor, 'hide'); push({t: 'vis', actor: actor.id, visible: false}); return true;
      case 'show': actor.visible = true; act(actor, 'show'); push({t: 'vis', actor: actor.id, visible: true}); return true;
      case 'say': act(actor, 'say', {choice: block.choice}); push({t: 'say', actor: actor.id, choice: block.choice}); return true;
      case 'sound': trace.sounds.push({sound: block.choice, actor: actor.id, x: actor.x, y: actor.y, run: currentRun}); act(actor, 'sound', {choice: block.choice}); push({t: 'sound', actor: actor.id, sound: block.choice}); return true;
      case 'color': world.color = block.choice; act(actor, 'color', {choice: block.choice}); push({t: 'color', actor: actor.id, color: block.choice}); if (world.trail) paintCell(actor.x, actor.y, block.choice); return true;
      case 'paint': act(actor, 'paint', {choice: world.color || 'yellow'}); paintCell(actor.x, actor.y, world.color || 'yellow'); return true;
      case 'light': {
        const diya = world.items.find((it) => it.kind === 'diya' && !it.lit && it.x === actor.x && it.y === actor.y);
        act(actor, 'light', {hit: Boolean(diya)});
        if (diya) { diya.lit = true; trace.lit++; push({t: 'light', i: diya.i}); } else push({t: 'fizzle', actor: actor.id});
        return true;
      }
      case 'wait': act(actor, 'wait'); push({t: 'wait', actor: actor.id}); return true;
      case 'message': { act(actor, 'message', {choice: block.choice}); push({t: 'message', actor: actor.id, color: block.choice}); const saved = curAt; runScripts('message', null, block.choice, depthRun + 1); curAt = saved; return !stopAll; }
      default: return true;
    }
  }
  function runScripts(trigger, actorId, message, depth) {
    if (depth > 3 || stopAll) return;
    prog.scripts.forEach((script, si) => {
      if (stopAll || script.trigger !== trigger) return;
      if (actorId && script.actor !== actorId) return;
      if (trigger === 'message' && script.message !== message) return;
      const actor = actorById(script.actor);
      if (!actor) return;
      const before = currentRun; currentRun = trace.runs.length;
      trace.runs.push({trigger, actor: actor.id, strip: si});
      curAt = null; push({t: 'start', actor: actor.id, strip: si, trigger});
      for (const [bi, block] of script.blocks.entries()) if (!step(actor, block, depth, [si, bi])) break;
      curAt = null; push({t: 'end', actor: actor.id, strip: si});
      currentRun = before;
    });
  }
  for (const ev of events) {
    if (stopAll) break;
    if (ev === 'flag') runScripts('flag', null, null, 0);
    else if (ev.startsWith('tap:')) { const id = ev.slice(4); const a = actorById(id); if (a) { push({t: 'tap', actor: id}); runScripts('tap', id, null, 0); } }
    else if (ev.startsWith('tapcell:')) {
      const [x, y] = ev.slice(8).split(',').map(Number);
      const t = world.taps.find((p) => !p.popped && p.x === x && p.y === y);
      push({t: 'tapcell', x, y});
      if (t) { t.popped = true; trace.actions.push({actor: 'stage', kind: 'pop', x, y}); push({t: 'pop', i: t.i}); } else push({t: 'miss', x, y});
    }
  }
  trace.final = {actors: world.actors.map((a) => ({id: a.id, x: a.x, y: a.y, size: a.size, visible: a.visible})), color: world.color};
  trace.events = events;
  return {frames, trace, world};
}

// ---------- checking ----------
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
/** The actions of one character (optionally only those started by one kind of event), as short codes. */
export function actionCodes(trace, actor, {trigger = null, kinds = null} = {}) {
  return trace.actions.filter((a) => a.actor === actor && (!trigger || trace.runs[a.run]?.trigger === trigger) && (!kinds || kinds.includes(a.kind)))
    .map((a) => (a.kind === 'sound' || a.kind === 'say' || a.kind === 'color' ? `${a.kind}:${a.choice}` : a.kind === 'move' ? `move:${a.dir}` : a.kind));
}
function prefixScore(got, want) { let k = 0; while (k < want.length && got[k] === want[k]) k++; return got.length === want.length && k === want.length ? 1 : k / Math.max(want.length, got.length, 1); }
function subsequence(path, stops) { let k = 0; for (const cell of path) if (k < stops.length && same(cell, stops[k])) k++; return k; }

/** One goal part → {ok, progress 0…1}. */
function checkPart(goal, trace, lesson) {
  const hero = lesson.scene.actors[0].id, heroStart = [lesson.scene.actors[0].x, lesson.scene.actors[0].y];
  const fin = (id) => trace.final.actors.find((a) => a.id === id);
  if (goal.reach) {
    const who = goal.actor || hero, a = fin(who), start = lesson.scene.actors.find((x) => x.id === who);
    const at = [a.x, a.y], d0 = dist([start.x, start.y], goal.reach);
    return same(at, goal.reach) ? {ok: true, progress: 1} : {ok: false, progress: Math.max(0, Math.min(.95, 1 - dist(at, goal.reach) / Math.max(1, d0)))};
  }
  if (goal.visit) { const k = subsequence(trace.path, goal.visit); return {ok: k === goal.visit.length, progress: k / goal.visit.length}; }
  if (goal.collect) {
    const c = trace.collected[goal.collect.kind] || 0, n = goal.collect.count;
    if (goal.collect.exact) return {ok: c === n, progress: c === n ? 1 : c < n ? c / n : n / (c + 1)};
    return {ok: c >= n, progress: Math.min(1, c / n)};
  }
  if (goal.sounds) { const got = trace.sounds.map((s) => s.sound); const p = prefixScore(got, goal.sounds); return {ok: p === 1, progress: p}; }
  if (goal.actions) {
    const got = actionCodes(trace, goal.actor || hero, {trigger: goal.trigger || null, kinds: goal.kinds || null});
    const p = prefixScore(got, goal.actions); return {ok: p === 1, progress: p};
  }
  if (goal.paint) {
    // a wanted square in the right colour counts 1, in another colour 1/2; a square that should stay empty costs 1/2
    const want = new Map(goal.paint.map(([x, y, c]) => [`${x},${y}`, c || null]));
    let right = 0, half = 0, extra = 0;
    for (const [cell, c] of Object.entries(trace.painted)) { if (!want.has(cell)) extra++; else if (!want.get(cell) || want.get(cell) === c) right++; else half++; }
    const ok = right === want.size && extra === 0;
    return {ok, progress: ok ? 1 : Math.max(0, (right + half / 2 - extra / 2) / want.size) * .95};
  }
  if (goal.lit !== undefined) return {ok: trace.lit >= goal.lit, progress: Math.min(1, trace.lit / goal.lit)};
  if (goal.soundAt) {
    let k = 0; const list = trace.sounds.filter((s) => s.actor === hero);
    for (const s of list) if (k < goal.soundAt.length && s.sound === goal.soundAt[k].sound && same([s.x, s.y], goal.soundAt[k].at)) k++;
    return {ok: k === goal.soundAt.length, progress: k / goal.soundAt.length};
  }
  if (goal.popped !== undefined) { const n = trace.actions.filter((a) => a.kind === 'pop').length; return {ok: n >= goal.popped, progress: Math.min(1, n / goal.popped)}; }
  if (goal.onEvent) {
    // e.g. {onEvent:'tap', actor:'drum', actions:['sound:drum','sound:drum']} or {..., atLeast:2}
    const got = actionCodes(trace, goal.actor, {trigger: goal.onEvent, kinds: goal.kinds || null}).filter((c) => c !== 'bonk');
    if (goal.atLeast) { const n = new Set(goal.distinct ? got : got.map((c, i) => i)).size; return {ok: n >= goal.atLeast, progress: Math.min(1, n / goal.atLeast)}; }
    const p = prefixScore(got, goal.actions); return {ok: p === 1, progress: p};
  }
  if (goal.dance) { // at least n dance moves by the hero
    const n = trace.actions.filter((a) => a.actor === (goal.actor || hero) && DANCE.has(a.kind)).length;
    return {ok: n >= goal.dance, progress: Math.min(1, n / goal.dance)};
  }
  if (goal.anySound) { const n = trace.sounds.filter((s) => s.actor === (goal.actor || hero)).length; return {ok: n >= goal.anySound, progress: Math.min(1, n / goal.anySound)}; }
  if (goal.moved) { const n = trace.actions.filter((a) => a.actor === (goal.actor || hero) && a.kind === 'move' && (!goal.trigger || trace.runs[a.run]?.trigger === goal.trigger)).length; return {ok: n >= goal.moved, progress: Math.min(1, n / goal.moved)}; }
  if (goal.usesRepeat) return {ok: false, progress: 0, program: true};
  if (goal.order) { // the parts must happen in this order: e.g. sound before the sun moves
    const idx = goal.order.map(([actor, kind]) => trace.actions.findIndex((a) => a.actor === actor && (a.kind === kind || `${a.kind}:${a.choice}` === kind)));
    const k = idx.findIndex((v, i) => v < 0 || (i > 0 && v < idx[i - 1]));
    const done = k < 0 ? idx.length : k; return {ok: done === idx.length, progress: done / idx.length};
  }
  throw new Error('unknown goal ' + JSON.stringify(goal));
}

/**
 * Check a child's program for a lesson. Returns {pass, stars (0–3), progress 0…1, blocks, best, parts, trace}.
 * Stars: the task must be done for any star; 3 = done with no more blocks than our own solution (and with the
 * lesson's key idea, e.g. a loop, when the lesson teaches one); 2 = at most two extra blocks; 1 = done another way.
 */
export function checkLesson(lesson, program, events = lesson.trial || ['flag']) {
  const prog = normalizeProgram(lesson, program);
  const {trace} = simulate(lesson, prog, events);
  return judge(lesson, prog, trace);
}
export function judge(lesson, prog, trace) {
  const parts = (lesson.goal || []).map((g) => g.usesRepeat ? {ok: usesBlock(prog, 'repeat'), progress: usesBlock(prog, 'repeat') ? 1 : 0} : checkPart(g, trace, lesson));
  const pass = parts.length > 0 && parts.every((p) => p.ok) && (lesson.allowBonk || trace.bonks === 0) && trace.ended !== 'too-long';
  const progress = pass ? 1 : Math.min(.95, parts.reduce((n, p) => n + p.progress, 0) / Math.max(1, parts.length));
  const blocks = countBlocks(prog), best = bestBlocks(lesson);
  let stars = 0;
  if (pass) {
    const idea = (lesson.mustUse || []).every((t) => usesBlock(prog, t));
    stars = blocks <= best && idea ? 3 : blocks <= best + 2 ? 2 : 1;
  }
  return {pass, stars, progress, blocks, best, parts, bonked: trace.bonks > 0, trace};
}
export function bestBlocks(lesson) { return lesson.best ?? countBlocks({scripts: lesson.solution.map((blocks) => ({blocks}))}); }
/** Our own solution as a program (used for the animated goal and for hints). */
export function solutionProgram(lesson) { return {scripts: (lesson.strips || []).map((s, i) => ({actor: s.actor, trigger: s.trigger, message: s.message, blocks: structuredCopy(lesson.solution[i] || [])}))}; }
export function starterProgram(lesson) { return {scripts: (lesson.strips || []).map((s, i) => ({actor: s.actor, trigger: s.trigger, message: s.message, blocks: structuredCopy(lesson.starter?.[i] || [])}))}; }
function structuredCopy(v) { return JSON.parse(JSON.stringify(v)); }

/**
 * The next thing to show with the hint hand: compares the child's strips with our solution and returns the first
 * difference: {strip, index, inside (loop index or null), action:'add'|'remove'|'number', block}.
 */
export function nextHint(lesson, program) {
  const prog = normalizeProgram(lesson, program), sol = solutionProgram(lesson);
  for (let si = 0; si < sol.scripts.length; si++) {
    const got = prog.scripts[si].blocks, want = sol.scripts[si].blocks;
    const h = diffList(got, want);
    if (h) return {strip: si, ...h};
  }
  return null;
}
const sameBlock = (a, b) => a.type === b.type && (a.choice || null) === (b.choice || null);
function diffList(got, want, inside = null) {
  const n = Math.max(got.length, want.length);
  for (let i = 0; i < n; i++) {
    const g = got[i], w = want[i];
    if (g && w && sameBlock(g, w)) {
      if (KG_BLOCKS[w.type].num && blockValue(g) !== blockValue(w)) return {index: i, inside, action: 'number', block: w};
      if (w.children) { const h = diffList(g.children || [], w.children, i); if (h) return h; }
      continue;
    }
    if (!w) return {index: i, inside, action: 'remove', block: g};
    // a block the solution has later is probably in the wrong place: take the wrong one away first
    if (g && got.length >= want.length) return {index: i, inside, action: 'remove', block: g};
    return {index: i, inside, action: 'add', block: w};
  }
  return null;
}
