// What the stage shows, as plain data: the starting picture of a lesson and how each engine frame changes it.
// The main stage and the small goal film both play frames through applyFrame (pure; easy to keep in sync).
import {initialWorld} from './engine.js';

export function initialView(lesson) {
  const w = initialWorld(lesson);
  return {
    actors: w.actors.map((a) => ({id: a.id, art: a.art, x: a.x, y: a.y, size: 0, visible: a.visible, spin: 0, anim: null, animKey: 0, say: null, pose: 'hello', note: null, flip: false})),
    items: w.items.map((it) => ({...it})), taps: w.taps.map((t) => ({...t})), paint: {}, bloom: false,
    active: null, loopTurn: null, splash: null, envelope: null, tapAt: null, burst: null, fx: 0,
  };
}
const bump = (v) => ({...v, fx: v.fx + 1});
const actor = (v, id, patch) => ({...v, actors: v.actors.map((a) => (a.id === id ? {...a, ...(typeof patch === 'function' ? patch(a) : patch)} : a))});
const anim = (v, id, name, extra = {}) => actor(v, id, (a) => ({anim: name, animKey: a.animKey + 1, ...extra}));

/** Apply one engine frame to a view. Returns the new view. */
export function applyFrame(view, f, lesson) {
  let v = {...view, active: f.at ? f.at.join(':') : view.active};
  switch (f.t) {
    case 'start': return {...v, active: null, loopTurn: null};
    case 'end': return {...v, active: null, loopTurn: null};
    case 'loop': case 'loopTurn': return {...v, loopTurn: f.t === 'loopTurn' ? {k: f.k, n: f.n, at: f.at?.join(':')} : v.loopTurn};
    case 'move': {
      const flip = f.dir === 'left' ? true : f.dir === 'right' ? false : undefined;
      v = actor(v, f.actor, (a) => ({x: f.to[0], y: f.to[1], pose: a.pose === 'walk-a' ? 'walk-b' : 'walk-a', anim: 'walk', animKey: a.animKey + 1, ...(flip === undefined ? {} : {flip})}));
      // watering can then the sprout: the flower opens (story lesson)
      const sprout = lesson?.scene.marks?.find((m) => m.kind === 'sprout');
      if (sprout && f.to[0] === sprout.x && f.to[1] === sprout.y && v.items.some((it) => it.kind === 'can' && it.taken)) v = {...v, bloom: true};
      return v;
    }
    case 'bonk': return bump(anim(v, f.actor, 'bonk', {pose: 'think'}));
    case 'collect': return {...v, items: v.items.map((it) => (it.i === f.i ? {...it, taken: true} : it))};
    case 'hop': return anim(v, f.actor, 'hop', {pose: 'jump'});
    case 'spin': return anim(v, f.actor, 'spin', {spin: (v.actors.find((a) => a.id === f.actor)?.spin || 0) + 1});
    case 'size': return anim(v, f.actor, 'size', {size: f.size});
    case 'vis': return anim(v, f.actor, f.visible ? 'appear' : 'vanish', {visible: f.visible});
    case 'say': return anim(v, f.actor, 'say', {say: f.choice});
    case 'sound': return anim(v, f.actor, 'sound', {note: f.sound});
    case 'color': return {...anim(v, f.actor, 'color'), splash: {color: f.color, actor: f.actor, k: (v.splash?.k || 0) + 1}};
    case 'paint': return {...v, paint: {...v.paint, [`${f.x},${f.y}`]: f.color}};
    case 'light': return {...v, items: v.items.map((it) => (it.i === f.i ? {...it, lit: true} : it))};
    case 'fizzle': return anim(v, f.actor, 'fizzle');
    case 'wait': return anim(v, f.actor, 'wait');
    case 'message': return {...v, envelope: {color: f.color, from: f.actor, k: (v.envelope?.k || 0) + 1}};
    case 'tap': return {...v, tapAt: {actor: f.actor, k: (v.tapAt?.k || 0) + 1}};
    case 'pop': return {...v, taps: v.taps.map((t) => (t.i === f.i ? {...t, popped: true} : t))};
    case 'tapcell': return {...v, tapAt: {cell: [f.x, f.y], k: (v.tapAt?.k || 0) + 1}};
    case 'miss': return v;
    case 'bump': return {...v, burst: {a: f.a, b: f.b, k: (v.burst?.k || 0) + 1}};
    default: return v;
  }
}
/** How long the stage shows each frame (ms) – calm and slow enough for small children. */
export function frameTime(f, speed = 1) {
  const ms = {move: 430, bonk: 650, collect: 260, hop: 560, spin: 620, size: 420, vis: 420, say: 950, sound: 520, color: 360, paint: 380, light: 520,
    fizzle: 380, wait: 800, message: 650, tap: 380, tapcell: 260, pop: 320, miss: 200, bump: 360, loop: 120, loopTurn: 220, start: 80, end: 60}[f.t] ?? 200;
  return ms / speed;
}
/** The sound a frame makes (names from sound.js). */
export function frameSound(f) {
  return {sound: f.sound, bonk: 'bonk', collect: 'pop', pop: 'pop', light: 'spark', paint: 'snap', move: 'step', fizzle: 'hmm', message: 'chime'}[f.t] || null;
}
/** The path our solution walks (for the picture on print sheets). */
export function pathOf(frames, actorId = 'hero', start) {
  const pts = [start];
  for (const f of frames) if (f.t === 'move' && f.actor === actorId) pts.push(f.to);
  return pts;
}
