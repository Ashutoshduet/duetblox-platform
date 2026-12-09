import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import Stage from './Stage.jsx';
import {press} from './press.js';
import {ICONS, SOUND_COLORS, AVATARS, AVATAR_COLORS, MARKS, ITEMS, ACTORS, artURL, zuniPose} from './art.js';
import {KG_BLOCKS, COLORS, MAX_BLOCKS, blockValue, countBlocks, simulate, judge, normalizeProgram, nextHint, solutionProgram, starterProgram} from './engine.js';
import {freePalette} from './lessons.js';
import {initialView, applyFrame, frameTime, frameSound} from './view.js';
import {play, unlockAudio} from './sound.js';
import {speak, voiceLang} from './voice.js';
import {t, kgBlockWord, countCardLabel, castName} from './i18n.js';
import {getLang, useLang} from '../i18n/lang.js';

const CAT = {move: '#2f80ed', look: '#8b5cf6', sound: '#e64980', color: '#f08c00', control: '#f5a524', event: '#12b886'};
// a message start shows the colour of its envelope (Build 18: a blue message line was drawn orange before)
const MSG_COLOR = {orange: '#f08c00', blue: '#1c7ed6', green: '#2b8a3e'};
let uid = 0;
// test runs can speed the animations up with ?kgspeed=4 in the address (1 = normal; never slower than normal)
const SPEED = (() => { try { const n = Number(new URLSearchParams(globalThis.location?.search || '').get('kgspeed')); return n >= 1 && n <= 10 ? n : 1; } catch { return 1; } })();
const withIds = (blocks) => blocks.map((b) => ({...b, id: `k${++uid}`, ...(b.children ? {children: withIds(b.children)} : {})}));
const programWithIds = (p) => ({scripts: p.scripts.map((s) => ({...s, blocks: withIds(s.blocks)}))});
const clone = (p) => JSON.parse(JSON.stringify(p));
const tplKey = (b) => `${b.type}:${b.choice || ''}`;
const blockLabel = (b, lang = 'en') => b.choice ? `${kgBlockWord(lang, b.type)} ${b.choice}` : kgBlockWord(lang, b.type);

/** The picture of a block (also used on print sheets and in the teacher area). */
export function BlockFace({block, numbers = false, small = false, onNumber, numAttr}) {
  const def = KG_BLOCKS[block.type];
  const icon = block.type === 'sound' ? ICONS[block.choice] : block.type === 'say' ? ICONS[block.choice] : ICONS[block.type];
  const bg = block.type === 'sound' ? SOUND_COLORS[block.choice] : block.type === 'color' ? COLORS[block.choice] : CAT[def.cat];
  const tint = block.type === 'message' ? {orange: '#f08c00', blue: '#1c7ed6', green: '#2b8a3e'}[block.choice] : block.type === 'color' ? COLORS[block.choice] : block.type === 'say' ? '#f06595' : bg;
  const showNum = def.num && (numbers || block.type === 'repeat');
  const n = blockValue(block);
  return <>
    <span className={`kg-face ${small ? 'kg-face-small' : ''}`} style={{'--bc': bg, color: tint}}>
      <span className="kg-ico" dangerouslySetInnerHTML={{__html: icon}}/>
      {block.type === 'color' && <span className="kg-swatch" style={{background: COLORS[block.choice]}}/>}
    </span>
    {showNum && <span className="kg-num" role={onNumber ? 'button' : undefined} aria-label={t(getLang(), onNumber ? 'a_numberTap' : 'a_number', {n})} data-kg-num={numAttr}
      onPointerDown={onNumber ? (e) => { e.stopPropagation(); e.preventDefault(); onNumber(); } : undefined}>
      <span className="kg-dots">{Array.from({length: n}, (_, i) => <i key={i}/>)}</span><b>{n}</b>
    </span>}
  </>;
}
export function triggerIcon(trigger, message) {
  if (trigger === 'message') return ICONS.message;
  return ICONS[{flag: 'flag', tap: 'tap', bump: 'bump'}[trigger]];
}
export function actorArt(art) { return art === 'zuni' ? zuniPose('hello') : ACTORS[art] || AVATARS[art]; }

function gapIndex(nodes, x, y, skip = null) {
  let n = 0;
  for (const el of nodes) {
    if (el.hasAttribute('data-kg-dragsrc') || (skip && el.dataset.kgBlk === skip)) continue;
    const r = el.getBoundingClientRect(), cy = r.top + r.height / 2, cx = r.left + r.width / 2;
    if (r.bottom < y || (Math.abs(cy - y) <= r.height / 2 + 4 && cx < x)) n++;
  }
  return n;
}

function GoalFilm({lesson, big, onClose, playing, onReplay, card, onLook}) {
  const frames = useMemo(() => simulate(lesson, solutionProgram(lesson), lesson.trial || (lesson.strips.some((s) => s.trigger === 'flag') ? ['flag'] : lesson.trial)).frames, [lesson]);
  const [view, setView] = useState(() => initialView(lesson));
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!playing) { setView(initialView(lesson)); return undefined; }
    let alive = true, i = 0, v = initialView(lesson), timer;
    setView(v);
    const next = () => {
      if (!alive) return;
      if (i >= frames.length) { timer = setTimeout(() => { if (!alive) return; setRound((r) => r + 1); }, 1300 / SPEED); return; }
      const f = frames[i++]; v = applyFrame(v, f, lesson); setView(v);
      timer = setTimeout(next, frameTime(f, 1.15 * SPEED));
    };
    timer = setTimeout(next, 500 / SPEED);
    return () => { alive = false; clearTimeout(timer); };
  }, [lesson, frames, playing, round]);
  useEffect(() => { if (round >= 2) onReplay?.(false); }, [round]);
  useEffect(() => { if (playing) setRound(0); }, [playing]);
  return <div className={`kg-goal ${big ? 'kg-goal-big' : ''}`} style={{'--kg-ar': lesson.scene.cols / lesson.scene.rows}} data-kg-goal={big ? 'big' : 'small'} onPointerDown={(e) => { if (big && e.target === e.currentTarget) onClose(); }}>
    <button className="kg-goal-frame" aria-label={t(getLang(), 'a_watchGoal')} {...press(() => { onLook?.(); onReplay?.(true); })}>
      <span className="kg-goal-eye" dangerouslySetInnerHTML={{__html: ICONS.show}}/>
      <Stage lesson={lesson} view={view} mini/>
      {!playing && <span className="kg-goal-replay" dangerouslySetInnerHTML={{__html: ICONS.flag}}/>}
    </button>
    {card && <div className="kg-countcard" aria-label={countCardLabel(getLang(), card.n, card.kind)}><img alt="" src={artURL(MARKS[card.kind] || ITEMS[card.kind])}/><span>{Array.from({length: card.n}, (_, i) => <i key={i}/>)}</span></div>}
    {big && <button className="kg-goal-ok" aria-label={t(getLang(), 'a_start')} {...press(onClose)}><span dangerouslySetInnerHTML={{__html: ICONS.flag}}/></button>}
  </div>;
}

function Confetti() {
  return <div className="kg-confetti" aria-hidden="true">{Array.from({length: 26}, (_, i) => <i key={i} style={{'--x': `${(i * 37) % 100}%`, '--d': `${(i % 7) * .09}s`, '--c': Object.values(COLORS)[i % 6], '--r': `${(i * 47) % 360}deg`}}/>)}</div>;
}

/**
 * One lesson: stage + goal film + picture palette + code strips. mode: 'child' (stars saved by onPass),
 * 'class' (teacher steps through lessons on a big panel), 'free' (free play: more blocks, nothing checked),
 * 'story' (Build 18, the story maker: the story's own friends and blocks, nothing checked, every change handed to
 * onProgramChange; a tap on a start picture switches it between the green button and a tap, onToggleTrigger).
 * topExtra: more things in the top bar (the two-child turn badge, the story maker's buttons); intro: a line said before
 * the lesson's own line (whose turn it is).
 */
export default function LessonPlayer({lesson, mode = 'child', settings, avatar, onPass, onExit, onNext, onFree, onBackToLesson, classBar, initialProgram, command, topExtra, onProgramChange, onToggleTrigger, intro}) {
  const story = mode === 'story', free = mode === 'free' || story, tapLesson = lesson.kind === 'tap';
  const lang = useLang(); // the one DUET Jugnu language (settings.lang follows it)
  const palette = useMemo(() => (free && !story ? freePalette(lesson) : lesson.palette), [lesson, free, story]);
  const numbers = Boolean(lesson.numbers);
  // Build 28: a saved draft that no longer fits the lesson falls back to the lesson's own start
  const [program, setProgram] = useState(() => { try { return programWithIds(initialProgram ? normalizeProgram(lesson, initialProgram) : starterProgram(lesson)); } catch { return programWithIds(starterProgram(lesson)); } });
  // Build 28: Undo – every change of the blocks (add, move, number, bin) can be taken back, one step at a time
  const past = useRef([]);
  const [undoCount, setUndoCount] = useState(0);
  const [view, setView] = useState(() => initialView(lesson));
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [reward, setReward] = useState(null);
  const [tries, setTries] = useState(0);
  const [goalBig, setGoalBig] = useState(!free);
  const [goalPlaying, setGoalPlaying] = useState(!free);
  const [drag, setDrag] = useState(null);
  const [hint, setHint] = useState(null);
  const [activeStrip, setActiveStrip] = useState(0);
  const [wiggle, setWiggle] = useState(0);
  const firstHint = useRef(free), events = useRef([]), seen = useRef(new Set()), triesRef = useRef(0), token = useRef(0), dragRef = useRef(null), root = useRef(null), viewRef = useRef(view);
  const hintTimer = useRef(null), ghostRef = useRef(null), born = useRef(Date.now()), tryDone = useRef(false);
  viewRef.current = view;
  // Build 18: the recorded voice (unless an adult turned it off), in the language the adult chose for it
  const vlang = voiceLang(settings, lang), voiceOn = settings?.voiceOn !== false;
  // (polite: only when nothing is being said, e.g. the first hint must not cut the lesson's own line short)
  const say = useCallback((key, polite = false) => { if (voiceOn) speak(key, vlang, {polite}); }, [voiceOn, vlang]);
  const flagLesson = lesson.strips.some((s) => s.trigger === 'flag');
  const tapActors = useMemo(() => lesson.strips.filter((s) => s.trigger === 'tap').map((s) => s.actor), [lesson]);
  // what the child has to do before the program is checked: press Play and/or tap each character once
  const needed = useMemo(() => [...new Set(lesson.trial || ['flag'])], [lesson]);
  const clearHintTimer = () => { clearTimeout(hintTimer.current); hintTimer.current = null; };

  useEffect(() => {
    const own = story ? 'st.make' : free ? 's.free' : `L.${lesson.id}`;
    let introTimer = 0;
    if (intro) { say(intro); introTimer = setTimeout(() => say(own), 1700); } else say(own);
    return () => { clearTimeout(introTimer); token.current++; clearHintTimer(); dragRef.current?.cleanup?.(); dragRef.current = null; };
  }, []);
  // the teacher's buttons in class mode (a button pressed for an earlier lesson is not carried into this one)
  useEffect(() => {
    if (!command || (command.k && command.k <= born.current)) return;
    if (command.type === 'goal') { clearHintTimer(); setHint(null); setGoalBig(true); setGoalPlaying(true); }
    if (command.type === 'hint') showHint();
    if (command.type === 'reset') { setReward(null); reset(); }
  }, [command]);

  const cancelDrag = () => { if (dragRef.current) { dragRef.current.cleanup?.(); dragRef.current = null; setDrag(null); } };
  const reset = useCallback(() => { token.current++; clearHintTimer(); cancelDrag(); tryDone.current = false; events.current = []; seen.current = new Set(); setRunning(false); setView(initialView(lesson)); setResult(null); }, [lesson]);
  // a change to the program stops anything still running or waiting from the last run (e.g. a hint for the old program)
  const commit = (next, {undoing = false} = {}) => { if (!undoing) { past.current.push(program); if (past.current.length > 40) past.current.shift(); } setUndoCount(past.current.length); setProgram(next); onProgramChange?.(next); setHint(null); clearHintTimer(); token.current++; tryDone.current = false; events.current = []; seen.current = new Set(); setRunning(false); setView(initialView(lesson)); setResult(null); };
  const undo = () => { if (!past.current.length) return; unlockAudio(); cancelDrag(); commit(past.current.pop(), {undoing: true}); play('pop'); };
  const later = (fn, ms) => { clearHintTimer(); hintTimer.current = setTimeout(() => { hintTimer.current = null; fn(); }, ms); };

  // ---------- running ----------
  async function runEvents(newEvents, {fromStart}) {
    const my = ++token.current;
    if (fromStart) tryDone.current = false; // a run from the beginning (Play) is the new try
    const all = fromStart ? newEvents : [...events.current, ...newEvents];
    let prog;
    try { prog = normalizeProgram(lesson, program); } catch { return; }
    const before = fromStart ? 0 : simulate(lesson, prog, events.current).frames.length;
    const {frames, trace} = simulate(lesson, prog, all);
    events.current = all;
    setRunning(true); setHint(null); setResult(null);
    let v = fromStart ? initialView(lesson) : viewRef.current;
    if (fromStart) setView(v);
    for (const f of frames.slice(before)) {
      if (token.current !== my) return;
      v = applyFrame(v, f, lesson); setView(v);
      const s = frameSound(f); if (s) play(s);
      await new Promise((r) => setTimeout(r, frameTime(f, (mode === 'class' ? .9 : 1) * SPEED)));
    }
    if (token.current !== my) return;
    setView((cur) => ({...cur, active: null, loopTurn: null}));
    if (free) { setRunning(false); setView((cur) => ({...cur, actors: cur.actors.map((a, i) => (i === 0 ? {...a, pose: 'cheer', anim: 'cheer', animKey: a.animKey + 1} : a))})); play('chime'); if (story && frames.length > 2) say('st.end'); return; }
    let res;
    if (tapLesson) {
      // balloons: checked once every balloon of the lesson has been tapped
      if (all.length < needed.length) { setRunning(false); return; }
      res = judge(lesson, prog, trace);
    } else {
      // events lessons: check only once the child has pressed Play and/or tapped each character at least once,
      // and then always the lesson's own run (Play, then one tap on each character) – so tapping a character twice,
      // or tapping before Play, never spoils a right program, and tapping again cannot make a part-right one pass
      for (const e of newEvents) seen.current.add(e);
      const missing = needed.find((e) => !seen.current.has(e));
      if (missing) {
        setRunning(false);
        // nothing is wrong yet: the hand shows what to do next (tap the next character, or press Play)
        later(() => { if (token.current === my) { setHint(missing === 'flag' ? {play: true, k: Date.now()} : {tapOnly: true, actor: missing.slice(4), k: Date.now()}); say(missing === 'flag' ? 's.play' : 's.tapFriend'); } }, 700 / SPEED);
        return;
      }
      res = judge(lesson, prog, simulate(lesson, prog, needed).trace);
    }
    setResult(res);
    if (res.pass) {
      setView((cur) => ({...cur, actors: cur.actors.map((a) => ({...a, pose: 'cheer', anim: 'cheer', animKey: a.animKey + 1}))}));
      play('cheer'); say(`w.${res.stars}`);
      // the reward card comes at once (it fades in after the cheer), so an excited extra tap cannot lose it
      setRunning(false); setReward({stars: res.stars});
      onPass?.(res.stars);
    } else {
      setRunning(false);
      seen.current = new Set(); tryDone.current = true; // the next try starts again from the beginning: Play and/or each tap are waited for again
      // kind feedback: a wiggle and a thinking face, then the hint bulb glows; after two tries the hand shows the way
      setView((cur) => ({...cur, actors: cur.actors.map((a, i) => (i === 0 ? {...a, pose: 'think', anim: 'think', animKey: a.animKey + 1} : a))}));
      play('hmm'); say(res.bonked ? 't.bump' : 't.again');
      const n = ++triesRef.current; setTries(n);
      if (n >= 2) later(() => { if (token.current === my) showHintRef.current(true); }, 1100 / SPEED);
    }
  }
  const pressPlay = () => {
    unlockAudio(); setGoalBig(false); setGoalPlaying(false); clearHintTimer();
    if (reward || dragRef.current) return;
    if (running) { reset(); return; }
    if (tapLesson || !flagLesson) { reset(); return; }
    runEvents(['flag'], {fromStart: true});
  };
  const tapActor = (id) => {
    if (running || reward || dragRef.current || !tapActors.includes(id)) return;
    unlockAudio(); setGoalBig(false); setGoalPlaying(false); clearHintTimer();
    const fresh = tryDone.current; tryDone.current = false;
    runEvents([`tap:${id}`], {fromStart: fresh});
  };
  const tapCell = (x, y) => {
    if (!tapLesson || running || reward || dragRef.current) return;
    unlockAudio(); setGoalBig(false); setGoalPlaying(false); clearHintTimer();
    const fresh = tryDone.current;
    // only a balloon counts (on a fresh try every balloon is back, so a popped one may be tapped again)
    if (!viewRef.current.taps.some((t) => (fresh || !t.popped) && t.x === x && t.y === y)) return;
    tryDone.current = false;
    runEvents([`tapcell:${x},${y}`], {fromStart: fresh});
  };

  // the stage is drawn again only when what it shows changes (not on every press elsewhere)
  const latest = useRef(null); latest.current = {tapActor, tapCell};
  const onTapActor = useCallback((id) => latest.current.tapActor(id), []);
  const onTapCell = useCallback((x, y) => latest.current.tapCell(x, y), []);
  const tappable = useMemo(() => (running ? [] : tapActors), [running, tapActors]);

  // ---------- editing ----------
  const total = countBlocks(program);
  const limit = Math.min(MAX_BLOCKS, free ? 20 : Math.max(8, (lesson.solution.flat().length + 6)));
  function newBlock(tpl) { const b = {type: tpl.type}; if (KG_BLOCKS[tpl.type].num) b.value = tpl.value || (tpl.type === 'repeat' ? 2 : 1); if (tpl.choice) b.choice = tpl.choice; if (tpl.type === 'repeat') b.children = []; return withIds([b])[0]; }
  function listAt(prog, strip, inside) { const s = prog.scripts[strip]; if (!s) return null; return inside === null || inside === undefined ? s.blocks : s.blocks[inside]?.children || null; }
  function addBlock(tpl, strip = activeStrip, inside = null, index = null) {
    if (running || tapLesson) return;
    if (total >= limit) { setWiggle((w) => w + 1); play('hmm'); say('s.full'); return; }
    const prog = clone(program), list = listAt(prog, strip, inside); if (!list) return;
    list.splice(index === null ? list.length : Math.min(index, list.length), 0, newBlock(tpl));
    commit(prog); play('snap');
  }
  function changeNumber(strip, index, inside) {
    if (running || reward || dragRef.current) return;
    const prog = clone(program), list = listAt(prog, strip, inside), b = list?.[index]; if (!b) return;
    const min = b.type === 'repeat' ? 2 : 1;
    b.value = blockValue(b) >= 5 ? min : blockValue(b) + 1;
    commit(prog); play('snap');
  }
  function preview(tpl) { if (tpl.type === 'sound') play(tpl.choice); }

  // pointer drag (mouse, touch and pen): press a block, slide it, let go on the code line or the bin
  function findDrop(x, y, payload) {
    const el = document.elementFromPoint(x, y);
    // the dragged block's own place is left out when counting the gaps (also before its picture has lifted)
    const f = payload.source === 'strip' ? payload.from : null, skip = f && (f.inside == null ? `${f.strip}:${f.index}` : `${f.strip}:${f.inside}:${f.index}`);
    if (!el) return null;
    if (el.closest('[data-kg-bin]') || el.closest('.kg-palette')) return payload.source === 'strip' ? {kind: 'bin'} : null;
    const loop = el.closest('[data-kg-loop]');
    if (loop && payload.tpl.type !== 'repeat') {
      const [si, li] = loop.dataset.kgLoop.split(':').map(Number);
      return {kind: 'strip', strip: si, inside: li, index: gapIndex(loop.querySelectorAll(':scope > .kg-loop-body > [data-kg-blk]'), x, y, skip)};
    }
    const strip = el.closest('[data-kg-strip]');
    if (strip) { const si = Number(strip.dataset.kgStrip); return {kind: 'strip', strip: si, inside: null, index: gapIndex(strip.querySelectorAll(':scope > .kg-strip-body > [data-kg-blk]'), x, y, skip)}; }
    return payload.source === 'strip' ? {kind: 'bin'} : null;
  }
  const sameOver = (a, b) => (a === b) || (a && b && a.kind === b.kind && a.strip === b.strip && a.inside === b.inside && a.index === b.index);
  function onPress(e, payload) {
    // one block at a time: a second finger or a palm on the panel is ignored while a block is being dragged
    if (running || reward || dragRef.current || (e.button !== undefined && e.button > 0)) return;
    unlockAudio(); setGoalBig(false); setGoalPlaying(false); clearHintTimer(); firstHint.current = true; setHint(null);
    const r = e.currentTarget.getBoundingClientRect();
    const d = {x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, id: e.pointerId, payload, moved: false, over: null, raf: 0, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height};
    dragRef.current = d;
    // the picture under the finger follows it on every animation frame (moved directly, without drawing the
    // lesson again); React only redraws when the place it would drop changes – smooth on low-end tablets
    const frame = () => {
      d.raf = 0;
      if (dragRef.current !== d) return;
      const over = findDrop(d.x, d.y, d.payload);
      if (ghostRef.current) ghostRef.current.style.transform = `translate(${d.x - d.dx}px, ${d.y - d.dy}px)`;
      if (!d.shown || !sameOver(over, d.over)) { d.shown = true; d.over = over; setDrag({payload: d.payload, x: d.x - d.dx, y: d.y - d.dy, w: d.w, h: d.h, over}); }
    };
    const move = (ev) => {
      if (dragRef.current !== d || ev.pointerId !== d.id) return;
      if (!d.moved && Math.hypot(ev.clientX - d.x0, ev.clientY - d.y0) < 10) return;
      ev.preventDefault();
      d.moved = true; d.x = ev.clientX; d.y = ev.clientY;
      if (!d.raf) d.raf = requestAnimationFrame(frame);
    };
    const cleanup = () => {
      if (d.raf) cancelAnimationFrame(d.raf);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
    };
    const end = (ev) => {
      if (dragRef.current !== d || ev.pointerId !== d.id) return;
      cleanup(); dragRef.current = null; setDrag(null);
      if (ev.type === 'pointercancel') return;
      if (!d.moved) { preview(d.payload.tpl); if (d.payload.source === 'palette') addBlock(d.payload.tpl); return; }
      drop(d.payload, findDrop(ev.clientX, ev.clientY, d.payload));
    };
    d.cleanup = cleanup;
    window.addEventListener('pointermove', move, {passive: false}); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  }
  function drop(payload, over) {
    if (!over) return;
    const prog = clone(program);
    let {strip, inside, index} = over;
    if (payload.tpl.type === 'repeat' && inside !== null) { index = inside + 1; inside = null; }
    // find where it goes BEFORE taking the block out of its old place: taking it out moves the blocks after it
    // (a loop further along the same line would otherwise be missed, or the block would land in the next loop)
    const target = over.kind === 'bin' ? null : listAt(prog, strip, inside);
    if (over.kind !== 'bin' && !target) return;
    let block;
    if (payload.source === 'strip') {
      const from = payload.from, list = listAt(prog, from.strip, from.inside);
      if (!list || !list[from.index]) return;
      block = list.splice(from.index, 1)[0];
      if (over.kind === 'bin') { commit(prog); play('pop'); return; }
      if (target === list && over.inside !== null && inside === null && from.index < index) index--;
    } else {
      if (over.kind === 'bin') return;
      if (countBlocks(prog) >= limit) { setWiggle((w) => w + 1); play('hmm'); return; }
      block = newBlock(payload.tpl);
    }
    target.splice(Math.min(index, target.length), 0, block);
    setActiveStrip(strip); commit(prog); play('snap');
  }

  // ---------- hint hand ----------
  function showHint(auto = false) {
    clearHintTimer();
    const said = (key) => say(key, auto === true);
    // the next character still to tap (lessons with tap strips), so the hand points at the right one
    const nextTap = needed.find((e) => e.startsWith('tap:') && !seen.current.has(e))?.slice(4);
    if (running) { if (tapLesson || !flagLesson) { setGoalBig(false); setHint({tapOnly: true, actor: nextTap, k: Date.now()}); } return; }
    setGoalBig(false);
    if (tapLesson) { setHint({tapOnly: true, k: Date.now()}); said('h.hand'); return; }
    const h = nextHint(lesson, program);
    if (!h) {
      const next = flagLesson && !seen.current.has('flag') ? {play: true, k: Date.now()} : nextTap ? {tapOnly: true, actor: nextTap, k: Date.now()} : flagLesson ? {play: true, k: Date.now()} : {tapOnly: true, k: Date.now()};
      setHint(next); said(next.play ? 's.play' : 's.tapFriend'); return;
    }
    setHint({...h, k: Date.now()}); said(h.action === 'number' ? 'h.number' : h.action === 'remove' ? 'h.bin' : 'h.hand');
  }
  const showHintRef = useRef(showHint); showHintRef.current = showHint;
  const hintGeom = useHintGeometry(root, hint, program, palette);

  useEffect(() => { if (!hint) return undefined; const t = setTimeout(() => setHint(null), 5200); return () => clearTimeout(t); }, [hint]);

  const strips = lesson.strips;
  const actorOf = (id) => lesson.scene.actors.find((a) => a.id === id);
  const running1 = view.active;

  return <div ref={root} className={`kg-player kg-mode-${mode} ${tapLesson ? 'kg-taplesson' : ''}`} data-kg-lesson={lesson.id} data-kg-running={running ? '1' : '0'} data-kg-result={result ? (result.pass ? 'pass' : 'try') : ''}>
    <div className="kg-topbar">
      {classBar || <>
        <button className="kg-back-btn kg-map-btn" aria-label={t(lang, 'a_back')} data-kg-back {...press(onExit)}><span dangerouslySetInnerHTML={{__html: ICONS.left}}/><b>{t(lang, 'a_back')}</b></button>
        {avatar && !topExtra && <span className="kg-mini-avatar" style={{background: AVATAR_COLORS[avatar.color]}}><img alt="" src={artURL(AVATARS[avatar.animal])}/></span>}
        {topExtra}
        <span className="kg-lesson-dots" aria-hidden="true">{free && !story ? <span className="kg-free-badge" dangerouslySetInnerHTML={{__html: ICONS.paint}}/> : null}</span>
        <span className="kg-grow"/>
        {free && onBackToLesson && <button className="kg-round" aria-label={t(lang, 'a_backLesson')} {...press(onBackToLesson)}><span dangerouslySetInnerHTML={{__html: ICONS.left}}/></button>}
        {!free && <button className={`kg-round kg-hint-btn ${tries >= 1 && !result?.pass ? 'kg-glow' : ''}`} aria-label={t(lang, 'a_hint')} {...press(showHint)}><span dangerouslySetInnerHTML={{__html: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M32 6a18 18 0 0 0-10 33v7h20v-7A18 18 0 0 0 32 6Z" fill="#ffd43b"/><path d="M24 54h16M27 60h10"/></svg>'}}/></button>}
      </>}
    </div>
    <div className="kg-main">
      <div className="kg-stage-wrap">
        {!free && <GoalFilm lesson={lesson} big={goalBig} playing={goalPlaying} card={lesson.scene.card} onLook={() => { if (!goalBig) say('t.look'); }}
          onClose={() => { setGoalBig(false); unlockAudio(); if (!firstHint.current) { firstHint.current = true; if (!tapLesson) say(flagLesson ? 's.build' : 's.buildTap', true); later(() => showHintRef.current(true), 350); } }} onReplay={(on) => { setGoalPlaying(on); if (on) { clearHintTimer(); setHint(null); setGoalBig(true); } }}/>}
        <Stage lesson={lesson} view={view} onTapActor={onTapActor} onTapCell={onTapCell} tappable={tappable} className="kg-stage-main"/>
      </div>
      <div className={`kg-controls ${palette.length > 8 ? 'kg-wide' : ''}`}>
        {(!tapLesson && flagLesson) ? <button className={`kg-play ${running ? 'kg-stop' : ''}`} aria-label={t(lang, running ? 'a_stop' : 'a_play')} {...press(pressPlay)} data-kg-play>
          <span dangerouslySetInnerHTML={{__html: running ? '<svg viewBox="0 0 64 64"><rect x="18" y="18" width="28" height="28" rx="5" fill="#fff"/></svg>' : '<svg viewBox="0 0 64 64"><path d="M22 14l30 18-30 18Z" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg>'}}/>
        </button> : null}
<div className="kg-ctl-row">
          {!tapLesson && <span className="kg-ctl"><button className="kg-round kg-undo" aria-label={t(lang, 'a_undo')} disabled={!undoCount || running} data-kg-undo {...press(undo)}><span dangerouslySetInnerHTML={{__html: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M24 14 10 28l14 14"/><path d="M12 28h26a14 14 0 0 1 0 28H30"/></svg>'}}/></button><small aria-hidden="true">{t(lang, 'a_undo')}</small></span>}
          <span className="kg-ctl"><button className="kg-round kg-reset" aria-label={t(lang, 'a_startAgain')} {...press(() => { unlockAudio(); reset(); })} data-kg-reset>
          <span dangerouslySetInnerHTML={{__html: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 30a17 17 0 1 0 6-14"/><path d="M14 8v12h12"/></svg>'}}/>
        </button><small aria-hidden="true">{t(lang, 'a_doAgain')}</small></span>
        </div>
        {!tapLesson && <div key={'pal' + wiggle} className={`kg-palette ${wiggle ? 'kg-wig' : ''}`} aria-label={t(lang, 'a_palette')}>
          {palette.map((tpl) => <div key={tplKey(tpl)} className="kg-block kg-pal" role="button" aria-label={t(lang, 'a_block', {b: blockLabel(tpl, lang)})} data-kg-pal={tplKey(tpl)}
            onPointerDown={(e) => onPress(e, {source: 'palette', tpl})}>
            <BlockFace block={{...tpl, value: tpl.value || (tpl.type === 'repeat' ? 2 : 1)}} numbers={numbers}/>
          </div>)}
        </div>}
      </div>
      {!tapLesson && <div className="kg-strips">
        {program.scripts.map((script, si) => {
          const strip = strips[si], who = actorOf(strip.actor);
          return <div key={si} className={`kg-strip ${activeStrip === si ? 'kg-strip-active' : ''} ${drag?.over?.strip === si && drag.over.inside == null ? 'kg-strip-over' : ''}`} data-kg-strip={si} onPointerDown={() => setActiveStrip(si)}>
            <div className={`kg-start ${story ? 'kg-start-pick' : ''}`} data-kg-start={si} data-kg-trigger={strip.trigger} style={{'--bc': strip.trigger === 'message' ? MSG_COLOR[strip.message] || MSG_COLOR.orange : CAT.event}}
              {...(story && onToggleTrigger ? {role: 'button', tabIndex: 0, 'aria-label': t(lang, 'a_trigger', {f: castName(lang, who?.art), how: t(lang, strip.trigger === 'tap' ? 'a_byTap' : 'a_byFlag')}), ...press(() => { if (!running) onToggleTrigger(si); })} : {})}>
              <span className="kg-ico" dangerouslySetInnerHTML={{__html: triggerIcon(strip.trigger, strip.message)}}/>
              {who && <img className="kg-start-who" alt="" src={artURL(actorArt(who.art))}/>}
            </div>
            <div className="kg-strip-body">
              {script.blocks.map((b, bi) => {
                const at = `${si}:${bi}`, isSrc = drag?.payload.source === 'strip' && drag.payload.from.strip === si && drag.payload.from.index === bi && drag.payload.from.inside == null;
                if (b.type === 'repeat') return <div key={b.id} className={`kg-loop ${running1 === at ? 'kg-running' : ''} ${drag?.over?.inside === bi && drag.over.strip === si ? 'kg-loop-over' : ''}`} data-kg-blk={at} data-kg-loop={at} {...(isSrc ? {'data-kg-dragsrc': ''} : {})}
                  onPointerDown={(e) => { e.stopPropagation(); setActiveStrip(si); onPress(e, {source: 'strip', tpl: b, from: {strip: si, index: bi, inside: null}}); }}>
                  <div className="kg-loop-head kg-block"><BlockFace block={b} numbers onNumber={() => changeNumber(si, bi, null)} numAttr={at}/>
                    {view.loopTurn?.at === at && <span className="kg-loop-turn">{view.loopTurn.k}</span>}</div>
                  <div className="kg-loop-body">
                    {(b.children || []).map((c, ci) => {
                      const cat = `${si}:${bi}:${ci}`, csrc = drag?.payload.source === 'strip' && drag.payload.from.strip === si && drag.payload.from.inside === bi && drag.payload.from.index === ci;
                      return <div key={c.id} className={`kg-block ${running1 === cat ? 'kg-running' : ''}`} data-kg-blk={cat} role="button" aria-label={t(lang, 'a_code', {b: blockLabel(c, lang)})} {...(csrc ? {'data-kg-dragsrc': ''} : {})}
                        onPointerDown={(e) => { e.stopPropagation(); onPress(e, {source: 'strip', tpl: c, from: {strip: si, index: ci, inside: bi}}); }}>
                        <BlockFace block={c} numbers={numbers} onNumber={numbers && KG_BLOCKS[c.type].num ? () => changeNumber(si, ci, bi) : undefined} numAttr={cat}/>
                      </div>;
                    })}
                    <div className="kg-slot kg-slot-in" aria-hidden="true"/>
                  </div>
                </div>;
                return <div key={b.id} className={`kg-block ${running1 === at ? 'kg-running' : ''}`} data-kg-blk={at} role="button" aria-label={t(lang, 'a_code', {b: blockLabel(b, lang)})} {...(isSrc ? {'data-kg-dragsrc': ''} : {})}
                  onPointerDown={(e) => { e.stopPropagation(); setActiveStrip(si); onPress(e, {source: 'strip', tpl: b, from: {strip: si, index: bi, inside: null}}); }}>
                  <BlockFace block={b} numbers={numbers} onNumber={numbers && KG_BLOCKS[b.type].num ? () => changeNumber(si, bi, null) : undefined} numAttr={at}/>
                </div>;
              })}
              <div className="kg-slot" data-kg-slot={si} aria-hidden="true"/>
            </div>
          </div>;
        })}
        <div className={`kg-bin ${drag?.payload.source === 'strip' ? 'kg-bin-show' : ''} ${drag?.over?.kind === 'bin' ? 'kg-bin-over' : ''}`} data-kg-bin aria-label={t(lang, 'a_bin')}>
          <span dangerouslySetInnerHTML={{__html: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 18h40M26 18v-6h12v6M16 18l3 36q0 4 4 4h18q4 0 4-4l3-36"/><path d="M27 28v20M37 28v20"/></svg>'}}/>
        </div>
      </div>}
    </div>
    {drag && <div ref={ghostRef} className="kg-ghost" style={{transform: `translate(${drag.x}px, ${drag.y}px)`, width: drag.w, height: drag.h}}><div className="kg-block"><BlockFace block={drag.payload.tpl} numbers={numbers}/></div></div>}
    {hint && hintGeom && <HintHand geom={hintGeom} hint={hint} numbers={numbers}/>}
    {reward && <div className="kg-reward" role="dialog" aria-label={t(lang, 'a_wellDone')} data-kg-stars={reward.stars}>
      <Confetti/>
      <div className="kg-reward-card">
        <div className="kg-reward-stars">{[1, 2, 3].map((i) => <span key={i} className={`kg-star ${i <= reward.stars ? 'kg-star-on' : ''}`} style={{'--d': `${i * .25}s`}} dangerouslySetInnerHTML={{__html: ICONS.star}}/>)}</div>
        <img className="kg-reward-hero" alt="" src={artURL(zuniPose('cheer'))}/>
        <div className="kg-reward-actions">
          <button className="kg-round" aria-label={t(lang, 'a_playAgain')} {...press(() => { setReward(null); reset(); })}><span dangerouslySetInnerHTML={{__html: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M16 30a17 17 0 1 0 6-14"/><path d="M14 8v12h12"/></svg>'}}/></button>
          {onFree && !tapLesson && <button className="kg-round kg-free" aria-label={t(lang, 'a_freePlay')} {...press(() => onFree(program))}><span dangerouslySetInnerHTML={{__html: ICONS.paint}}/></button>}
          {onExit && mode !== 'class' && <button className="kg-round" aria-label={t(lang, 'a_map')} {...press(onExit)}><span dangerouslySetInnerHTML={{__html: ICONS.home}}/></button>}
          {onNext && <button className="kg-round kg-next" aria-label={t(lang, 'next')} {...press(onNext)}><span dangerouslySetInnerHTML={{__html: ICONS.right}}/></button>}
        </div>
      </div>
    </div>}
  </div>;
}

/** Where the hint hand starts and ends (palette block → place in the line, block → bin, or a tap on a number). */
function useHintGeometry(root, hint, program, palette) {
  const [geom, setGeom] = useState(null);
  useEffect(() => {
    if (!hint) { setGeom(null); return undefined; }
    const frame = requestAnimationFrame(() => {
      const box = root.current; if (!box) return;
      const rect = (sel) => box.querySelector(sel)?.getBoundingClientRect() || null;
      const center = (r) => r && {x: r.left + r.width / 2, y: r.top + r.height / 2};
      if (hint.tapOnly) {
        const a = (hint.actor && box.querySelector(`[data-kg-stage="main"] [data-kg-actor="${hint.actor}"]`)) || box.querySelector('[data-kg-stage="main"] .kg-tappable') || box.querySelector('[data-kg-stage="main"] .kg-balloon:not(.kg-popped)') || box.querySelector('[data-kg-stage="main"] .kg-balloon');
        const r = a?.getBoundingClientRect(); if (r) setGeom({kind: 'tap', to: center(r)}); return;
      }
      if (hint.play) { const r = rect('[data-kg-play]'); if (r) setGeom({kind: 'tap', to: center(r)}); return; }
      const path = hint.inside === null ? `${hint.strip}:${hint.index}` : `${hint.strip}:${hint.inside}:${hint.index}`;
      if (hint.action === 'number') { const r = rect(`[data-kg-num="${path}"]`) || rect(`[data-kg-blk="${path}"]`); if (r) setGeom({kind: 'number', to: center(r), value: hint.block.value}); return; }
      if (hint.action === 'remove') {
        const from = rect(`[data-kg-blk="${path}"]`), bin = rect('[data-kg-bin]');
        if (from && bin) setGeom({kind: 'drag', from: center(from), to: center(bin), block: hint.block, bin: true}); return;
      }
      const from = rect(`[data-kg-pal="${tplKey(hint.block)}"]`);
      const container = hint.inside === null ? box.querySelector(`[data-kg-strip="${hint.strip}"] > .kg-strip-body`) : box.querySelector(`[data-kg-loop="${hint.strip}:${hint.inside}"] > .kg-loop-body`);
      const kids = container ? [...container.querySelectorAll(':scope > [data-kg-blk]')] : [];
      let to;
      if (kids[hint.index]) { const r = kids[hint.index].getBoundingClientRect(); to = {x: r.left + 6, y: r.top + r.height / 2}; }
      else { const slot = container?.querySelector(':scope > .kg-slot'); const r = slot?.getBoundingClientRect(); to = r && center(r); }
      if (from && to) setGeom({kind: 'drag', from: center(from), to, block: hint.block});
    });
    return () => cancelAnimationFrame(frame);
  }, [hint, program, palette]);
  return geom;
}

const HAND = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M24 60q-10-8-12-20l-3-10q-1-5 3-6t6 4l4 8V12q0-5 4-5t4 5v18-6q0-4 4-4t4 4v8-4q0-4 4-4t4 4v6-2q0-4 4-4t4 4v14q0 14-8 24Z" fill="#ffe0bd" stroke="#3d2c4e" stroke-width="3" stroke-linejoin="round"/></svg>';
function HintHand({geom, hint, numbers}) {
  const el = useRef(null);
  useEffect(() => {
    const node = el.current; if (!node || !node.animate) return undefined;
    let anim;
    if (geom.kind === 'drag') {
      anim = node.animate([
        {transform: `translate(${geom.from.x}px, ${geom.from.y}px) scale(1)`, opacity: 0, offset: 0},
        {transform: `translate(${geom.from.x}px, ${geom.from.y}px) scale(.9)`, opacity: 1, offset: .15},
        {transform: `translate(${geom.to.x}px, ${geom.to.y}px) scale(.9)`, opacity: 1, offset: .65},
        {transform: `translate(${geom.to.x}px, ${geom.to.y}px) scale(1)`, opacity: 0, offset: 1},
      ], {duration: 2200, iterations: 2, easing: 'ease-in-out'});
    } else {
      anim = node.animate([
        {transform: `translate(${geom.to.x}px, ${geom.to.y}px) scale(1)`, opacity: 0},
        {transform: `translate(${geom.to.x}px, ${geom.to.y}px) scale(.8)`, opacity: 1, offset: .4},
        {transform: `translate(${geom.to.x}px, ${geom.to.y}px) scale(1)`, opacity: 1, offset: .7},
        {transform: `translate(${geom.to.x}px, ${geom.to.y}px) scale(1)`, opacity: 0},
      ], {duration: 1100, iterations: 4});
    }
    return () => anim?.cancel();
  }, [geom]);
  return <div className="kg-hint-layer" aria-hidden="true" data-kg-hint={hint.action || (hint.play ? 'play' : 'tap')}>
    <div ref={el} className="kg-hand">
      {geom.kind === 'drag' && !geom.bin && <div className="kg-block kg-hand-block"><BlockFace block={{...geom.block, value: geom.block.value || 1}} numbers={numbers}/></div>}
      {geom.kind === 'number' && <span className="kg-hand-num">{Array.from({length: geom.value}, (_, i) => <i key={i}/>)}</span>}
      <span className="kg-hand-img" dangerouslySetInnerHTML={{__html: HAND}}/>
    </div>
  </div>;
}
