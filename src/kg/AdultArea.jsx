import React, {useEffect, useMemo, useRef, useState} from 'react';
import Stage from './Stage.jsx';
import {BlockFace, triggerIcon, actorArt} from './LessonPlayer.jsx';
import {LESSONS, UNITS} from './lessons.js';
import {planFor} from './plans.js';
import {t, unitTitle, unitAbout, htmlLang} from './i18n.js';
import {initialView} from './view.js';
import {solutionProgram, bestBlocks} from './engine.js';
import {AVATARS, AVATAR_COLORS, ICONS, ITEMS, MARKS, artURL} from './art.js';
import {totalStars} from './store.js';
import {localVoice} from './voice.js';
import {kgToJunior} from './junior-export.js';
import {setLang, useLang} from '../i18n/lang.js';

const WORDS = {
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
  hi: ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ'],
  hg: ['shunya', 'ek', 'do', 'teen', 'chaar', 'paanch', 'chhah', 'saat', 'aath', 'nau'],
};
function question(rand = Math.random) {
  const a = 3 + Math.floor(rand() * 7), b = 3 + Math.floor(rand() * 7), right = a * b;
  const options = new Set([right]);
  for (const c of [right + a, right - b, a + b, right + 10, right - 1, (a + 1) * b]) if (options.size < 4 && c > 0 && !options.has(c)) options.add(c);
  return {a, b, right, options: [...options].sort(() => rand() - .5)};
}

// after a wrong answer the gate stays shut for 10 seconds – also when it is closed and opened again, or the page
// is reloaded (kept for this browser tab only)
const LOCK_KEY = 'duetblox:kg:gatelock';
let lockUntil = 0;
const readLock = () => { try { lockUntil = Math.max(lockUntil, Number(globalThis.sessionStorage?.getItem(LOCK_KEY)) || 0); } catch { /* memory only */ } return lockUntil; };
const writeLock = (t) => { lockUntil = t; try { globalThis.sessionStorage?.setItem(LOCK_KEY, String(t)); } catch { /* memory only */ } };
const secondsLeft = () => Math.max(0, Math.min(10, Math.ceil((readLock() - Date.now()) / 1000)));

/** A grown-up check: two multiplication questions written in words. A wrong answer waits 10 seconds. */
export function AdultGate({lang, onPass, onCancel}) {
  const [step, setStep] = useState(0), [q, setQ] = useState(() => question()), [wait, setWait] = useState(secondsLeft);
  useEffect(() => { if (!wait) return undefined; const id = setTimeout(() => setWait(Math.max(0, Math.min(wait - 1, secondsLeft()))), 1000); return () => clearTimeout(id); }, [wait]);
  const words = WORDS[lang] || WORDS.en;
  const answer = (n) => {
    if (wait) return;
    if (n !== q.right) { writeLock(Date.now() + 10000); setWait(10); setStep(0); setQ(question()); return; }
    if (step === 1) onPass(); else { setStep(1); setQ(question()); }
  };
  return <div className="kg-gate-back" role="dialog" aria-modal="true" aria-label={t(lang, 'gateTitle')} lang={htmlLang(lang)}>
    <div className="kg-gate">
      <h2>{t(lang, 'gateTitle')}</h2>
      <p className="kg-gate-step">{t(lang, 'gateStep', {n: step + 1})}</p>
      <p className="kg-gate-q" data-kg-gate-q={`${q.a}x${q.b}`}>{t(lang, 'gateAsk', {q: t(lang, 'times', {a: words[q.a], b: words[q.b]})})}</p>
      {wait ? <p className="kg-gate-wait" role="status">{t(lang, 'gateWait', {s: wait})}</p> :
        <div className="kg-gate-options">{q.options.map((n) => <button key={n} onClick={() => answer(n)} data-kg-answer={n}>{n}</button>)}</div>}
      <button className="kg-text-btn" onClick={onCancel}>{t(lang, 'cancel')}</button>
    </div>
  </div>;
}

function Blocks({blocks, numbers}) {
  return <span className="kg-mini-blocks">{blocks.map((b, i) => b.type === 'repeat'
    ? <span key={i} className="kg-mini-loop"><span className="kg-block kg-block-xs"><BlockFace block={b} numbers small/></span>{(b.children || []).map((c, j) => <span key={j} className="kg-block kg-block-xs"><BlockFace block={c} numbers={numbers} small/></span>)}</span>
    : <span key={i} className="kg-block kg-block-xs"><BlockFace block={b} numbers={numbers} small/></span>)}</span>;
}
function Answer({lesson}) {
  if (lesson.kind === 'tap') return <span className="kg-mini-blocks"><span className="kg-block kg-block-xs"><span className="kg-face kg-face-small" style={{'--bc': '#12b886'}}><span className="kg-ico" dangerouslySetInnerHTML={{__html: ICONS.tap}}/></span></span> × {lesson.goal[0].popped}</span>;
  const sol = solutionProgram(lesson);
  return <span className="kg-answer">{sol.scripts.map((s, i) => <span key={i} className="kg-answer-strip">
    <span className="kg-block kg-block-xs kg-start-xs"><span className="kg-face kg-face-small" style={{'--bc': '#12b886'}}><span className="kg-ico" dangerouslySetInnerHTML={{__html: triggerIcon(s.trigger)}}/></span></span>
    <img className="kg-answer-who" alt="" src={artURL(actorArt(lesson.scene.actors.find((a) => a.id === s.actor)?.art))}/>
    <Blocks blocks={s.blocks} numbers={lesson.numbers}/></span>)}</span>;
}
const levelOf = (lesson) => UNITS.find((u) => u.id === lesson.unit).level;
const lessonNo = (lesson) => lesson.id.split('-').pop().replace(/^w/, '');

function Plans({lang, onTeacherLesson, onOpenJunior}) {
  const [unit, setUnit] = useState('u1');
  return <div className="kg-adult-section">
    <div className="kg-chips">{UNITS.map((u) => <button key={u.id} className={`kg-chip ${unit === u.id ? 'on' : ''}`} style={{'--uc': u.color}} onClick={() => setUnit(u.id)}>{u.id === 'w' ? t(lang, 'warmup') : t(lang, 'unit', {n: u.n})}</button>)}</div>
    <h3>{unitTitle(lang, unit)}</h3><p className="kg-muted">{unitAbout(lang, unit)} · {t(lang, 'level', {level: t(lang, UNITS.find((u) => u.id === unit).level)})}</p>
    {LESSONS.filter((l) => l.unit === unit).map((l) => { const p = planFor(l.id, lang); return <article key={l.id} className="kg-plan" data-kg-plan={l.id}>
      <header><span className="kg-plan-no">{lessonNo(l)}</span><h4>{p.title}</h4><span className="kg-muted">{t(lang, levelOf(l))}</span></header>
      <dl>
        <dt>{t(lang, 'goal')}</dt><dd>{p.goal}</dd>
        <dt>{t(lang, 'activity')}</dt><dd>{p.activity}</dd>
        <dt>{t(lang, 'unplugged')}</dt><dd>{p.unplugged}</dd>
        <dt>{t(lang, 'say')}</dt><dd>{p.say}</dd>
        {l.palette.length > 0 && <><dt>{t(lang, 'blocksUsed')}</dt><dd><Blocks blocks={l.palette} numbers={l.numbers}/></dd></>}
        <dt>{t(lang, 'ourSolution')}</dt><dd><Answer lesson={l}/></dd>
      </dl>
      <div className="kg-plan-actions">
        <button className="kg-btn" onClick={() => onTeacherLesson(l.id)}>{t(lang, 'openLesson')}</button>
        {onOpenJunior && l.kind !== 'tap' && <button className="kg-btn kg-btn-light" title={t(lang, 'openJuniorNote')} onClick={() => onOpenJunior(kgToJunior(l, solutionProgram(l), `KG ${l.id} · ${planFor(l.id, 'en').title}`))}>{t(lang, 'openJunior')}</button>}
      </div>
    </article>; })}
  </div>;
}

/** Printable picture worksheets for a unit (print to PDF from the browser). */
export function PrintSheets({unit, lang}) {
  const lessons = LESSONS.filter((l) => l.unit === unit);
  const pairs = [];
  for (let i = 0; i < lessons.length; i += 2) pairs.push(lessons.slice(i, i + 2));
  const cards = [];
  const seen = new Set();
  for (const l of lessons) for (const b of l.palette) { const k = `${b.type}:${b.choice || ''}`; if (!seen.has(k)) { seen.add(k); cards.push(b); } }
  const numbers = lessons.some((l) => l.numbers);
  return <div className="kg-print-area" data-kg-print={unit} lang={htmlLang(lang)}>
    {pairs.map((pair, pi) => <section key={pi} className="kg-sheet">
      <div className="kg-sheet-head"><b>{t(lang, 'courseShort')} · {unit === 'w' ? t(lang, 'warmup') : t(lang, 'unit', {n: unit.slice(1)})}: {unitTitle(lang, unit)}</b><span>{t(lang, 'nameLine')}</span></div>
      {pair.map((l) => <div key={l.id} className="kg-ws">
        <div className="kg-ws-title"><span className="kg-plan-no">{lessonNo(l)}</span>{planFor(l.id, lang).title}</div>
        <div className="kg-ws-pic"><Stage lesson={l} view={initialView(l)} mini/>
          {l.scene.card && <span className="kg-countcard kg-countcard-print"><img alt="" src={artURL(MARKS[l.scene.card.kind] || ITEMS[l.scene.card.kind])}/><span>{Array.from({length: l.scene.card.n}, (_, i) => <i key={i}/>)}</span></span>}</div>
        {l.kind === 'tap' ? <div className="kg-ws-boxes"><span className="kg-ws-hint" dangerouslySetInnerHTML={{__html: ICONS.tap.replace(/#fff/g, '#3d2c4e')}}/></div> :
          l.strips.map((s, si) => <div key={si} className="kg-ws-boxes">
            <span className="kg-block kg-block-xs kg-start-xs"><span className="kg-face kg-face-small" style={{'--bc': '#12b886'}}><span className="kg-ico" dangerouslySetInnerHTML={{__html: triggerIcon(s.trigger)}}/></span></span>
            <img className="kg-answer-who" alt="" src={artURL(actorArt(l.scene.actors.find((a) => a.id === s.actor)?.art))}/>
            {Array.from({length: Math.max(1, (solutionProgram(l).scripts[si]?.blocks || []).reduce((n, b) => n + 1 + (b.children?.length || 0), 0))}, (_, i) => <span key={i} className="kg-ws-box"/>)}
          </div>)}
      </div>)}
    </section>)}
    <section className="kg-sheet">
      <div className="kg-sheet-head"><b>{t(lang, 'cards')}</b><span>{unitTitle(lang, unit)}</span></div>
      <div className="kg-cards">{cards.flatMap((b) => Array.from({length: 4}, (_, i) => <span key={`${b.type}${b.choice || ''}${i}`} className="kg-card-cut"><span className="kg-block"><BlockFace block={{...b, value: b.value || (b.type === 'repeat' ? 2 : 1)}} numbers={numbers}/></span></span>))}</div>
      <div className="kg-sheet-head kg-key"><b>{t(lang, 'ourSolution')}</b></div>
      <div className="kg-keylist">{lessons.map((l) => <div key={l.id}><span className="kg-plan-no">{lessonNo(l)}</span><Answer lesson={l}/></div>)}</div>
    </section>
  </div>;
}

function PrintTab({lang}) {
  const [unit, setUnit] = useState('u1');
  // only while this tab is open does printing show just the worksheets (other DUETBlox pages print as before)
  useEffect(() => { document.documentElement.classList.add('kg-print-on'); return () => document.documentElement.classList.remove('kg-print-on'); }, []);
  return <div className="kg-adult-section">
    <p className="kg-muted">{t(lang, 'printIntro')}</p>
    <div className="kg-chips">{UNITS.map((u) => <button key={u.id} className={`kg-chip ${unit === u.id ? 'on' : ''}`} style={{'--uc': u.color}} onClick={() => setUnit(u.id)}>{u.id === 'w' ? t(lang, 'warmup') : t(lang, 'unit', {n: u.n})}</button>)}</div>
    <button className="kg-btn" data-kg-printbtn onClick={() => window.print()}>{t(lang, 'print')}</button>
    <div className="kg-print-preview"><PrintSheets unit={unit} lang={lang}/></div>
  </div>;
}

function ClassTab({lang, onClass}) {
  const [at, setAt] = useState('u1-1');
  return <div className="kg-adult-section">
    <p className="kg-muted">{t(lang, 'classIntro')}</p>
    <label className="kg-field">{t(lang, 'startAt')}<select value={at} onChange={(e) => setAt(e.target.value)} data-kg-classpick>
      {UNITS.map((u) => <optgroup key={u.id} label={`${u.id === 'w' ? t(lang, 'warmup') : t(lang, 'unit', {n: u.n})} – ${unitTitle(lang, u.id)}`}>
        {LESSONS.filter((l) => l.unit === u.id).map((l) => <option key={l.id} value={l.id}>{lessonNo(l)}. {planFor(l.id, lang).title}</option>)}
      </optgroup>)}
    </select></label>
    <button className="kg-btn" data-kg-classstart onClick={() => onClass(at)}>{t(lang, 'startClass')}</button>
  </div>;
}

function ChildrenTab({lang, data, store}) {
  const [confirm, setConfirm] = useState(null), [msg, setMsg] = useState('');
  const ask = (key, fn) => { if (confirm === key) { fn(); setConfirm(null); setMsg(t(lang, 'done')); } else { setConfirm(key); setMsg(''); } };
  const entries = Object.entries(data.profiles);
  return <div className="kg-adult-section">
    <p className="kg-muted">{t(lang, 'childrenIntro')}</p>
    {!entries.length && <p>{t(lang, 'noChildren')}</p>}
    <div className="kg-children">{entries.map(([id, p]) => {
      const done = LESSONS.filter((l) => p.stars[l.id]).length;
      return <div key={id} className="kg-child" data-kg-child={id}>
        <span className="kg-avatar kg-avatar-m" style={{background: AVATAR_COLORS[p.color]}}><img alt="" src={artURL(AVATARS[p.animal])}/></span>
        <div><b>{t(lang, 'starsDone', {stars: totalStars(p), done, total: LESSONS.length})}</b>
          <div className="kg-child-units">{UNITS.map((u) => { const ls = LESSONS.filter((l) => l.unit === u.id); const got = ls.reduce((n, l) => n + (p.stars[l.id] || 0), 0); return <span key={u.id} style={{'--uc': u.color}} title={unitTitle(lang, u.id)}>{got}/{ls.length * 3}</span>; })}</div></div>
        <button className="kg-btn kg-btn-light" onClick={() => ask('r' + id, () => store.resetProgress(id))}>{confirm === 'r' + id ? t(lang, 'confirmReset') : t(lang, 'resetChild')}</button>
        <button className="kg-btn kg-btn-light" onClick={() => ask('d' + id, () => store.removeProfile(id))}>{confirm === 'd' + id ? t(lang, 'confirmReset') : t(lang, 'removeChild')}</button>
      </div>;
    })}</div>
    {entries.length > 0 && <button className="kg-btn kg-btn-warn" data-kg-resetall onClick={() => ask('all', () => store.resetProgress(null))}>{confirm === 'all' ? t(lang, 'confirmReset') : t(lang, 'resetAll')}</button>}
    {msg && <p role="status">{msg}</p>}
  </div>;
}

function SettingsTab({lang, data, store, onExit}) {
  const s = data.settings;
  const [voiceOk, setVoiceOk] = useState(() => Boolean(localVoice(lang === 'en' ? 'en' : 'hi')));
  useEffect(() => {
    const check = () => setVoiceOk(Boolean(localVoice(lang === 'en' ? 'en' : 'hi')));
    check(); const synth = globalThis.speechSynthesis; synth?.addEventListener?.('voiceschanged', check);
    return () => synth?.removeEventListener?.('voiceschanged', check);
  }, [lang]);
  return <div className="kg-adult-section">
    <label className="kg-check"><input type="checkbox" checked={s.voice} disabled={!voiceOk && !s.voice} onChange={(e) => store.setSettings({voice: e.target.checked})}/>{t(lang, 'voiceOn')}</label>
    <p className="kg-muted">{voiceOk ? t(lang, 'voiceOk') : t(lang, 'voiceNone')}</p>
    <p className="kg-muted" data-kg-voicelangs>{t(lang, 'voiceLangs')}</p>
    <label className="kg-check"><input type="checkbox" checked={s.sound} onChange={(e) => store.setSettings({sound: e.target.checked})}/>{t(lang, 'soundsOn')}</label>
    <label className="kg-check"><input type="checkbox" checked={s.openAll} data-kg-openall onChange={(e) => store.setSettings({openAll: e.target.checked})}/>{t(lang, 'openAll')}</label>
    <p className="kg-muted">{t(lang, 'privacy')}</p>
    {!store.persisted() && <p className="kg-warn">{t(lang, 'storageOff')}</p>}
    {onExit && <button className="kg-btn kg-btn-light" onClick={onExit}>{t(lang, 'exitDuet')}</button>}
  </div>;
}

/** The teacher / parent area (behind the gate). */
export default function AdultArea({store, data, onClose, onExit, onClass, onTeacherLesson, onOpenJunior}) {
  const lang = useLang(); // the one DUET Jugnu language
  const [tab, setTab] = useState('plans');
  const top = useRef(null);
  useEffect(() => { top.current?.focus?.(); }, []);
  const tabs = [['plans', 'tabPlans'], ['print', 'tabPrint'], ['class', 'tabClass'], ['children', 'tabChildren'], ['settings', 'tabSettings']];
  return <div className="kg-adult" data-kg-screen="adult" data-kg-tab={tab}>
    <header className="kg-adult-head" ref={top} tabIndex={-1}>
      <div><h1>{t(lang, 'course')}</h1><p className="kg-muted">{t(lang, 'intro')}</p></div>
      <div className="kg-langs" role="group" aria-label={t(lang, 'language')}>{[['en', 'English'], ['hi', 'हिन्दी'], ['hg', 'Hinglish']].map(([id, label]) => <button key={id} className={`kg-chip ${lang === id ? 'on' : ''}`} aria-pressed={lang === id} data-kg-lang={id} onClick={() => { setLang(id); store.setSettings({lang: id}); }}>{label}</button>)}</div>
      <button className="kg-btn" data-kg-close onClick={onClose}>{t(lang, 'close')}</button>
    </header>
    <nav className="kg-tabs" role="tablist">{tabs.map(([id, key]) => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} data-kg-tabbtn={id} onClick={() => setTab(id)}>{t(lang, key)}</button>)}</nav>
    {tab === 'plans' && <Plans lang={lang} onTeacherLesson={onTeacherLesson} onOpenJunior={onOpenJunior}/>}
    {tab === 'print' && <PrintTab lang={lang}/>}
    {tab === 'class' && <ClassTab lang={lang} onClass={onClass}/>}
    {tab === 'children' && <ChildrenTab lang={lang} data={data} store={store}/>}
    {tab === 'settings' && <SettingsTab lang={lang} data={data} store={store} onExit={onExit}/>}
  </div>;
}
