import React, {useEffect, useMemo, useState, useSyncExternalStore} from 'react';
import './kg.css';
import LessonPlayer from './LessonPlayer.jsx';
import StoryMaker, {THEATRE} from './StoryMaker.jsx';
import TurnPlay from './Turns.jsx';
import {createStoryStore, STORY_KEY} from './stories.js';
import {press} from './press.js';
import AdultArea, {AdultGate} from './AdultArea.jsx';
import {LESSONS, UNITS, lessonById} from './lessons.js';
import {createKGStore, ANIMALS, MAX_PROFILES, unlockedLessons, totalStars} from './store.js';
import {AVATARS, AVATAR_COLORS, ICONS, MARKS, ITEMS, ACTORS, ROCKS, artURL, zuniPose} from './art.js';
import {setSoundEnabled, setVoiceWanted, unlockAudio, play} from './sound.js';
import {speak, stopSpeaking, voiceLang} from './voice.js';
import {planFor} from './plans.js';
import {kgDrafts} from './drafts.js';
import {t, htmlLang, animalName} from './i18n.js';
import {useLang} from '../i18n/lang.js';
// Build 27: in the Android app's free demo the warm-up and Unit 1 are open; the other units, the story maker and turn-taking
// play bring up the DUET STEM code screen (the website: everything open, as before)
import {kgLessonAllowed, requireFull, useFull} from '../app-gate/gate.js';

export const kgStore = createKGStore();
export const storyStore = createStoryStore();
const PAIR = '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5"><circle cx="22" cy="24" r="10" fill="#fff" fill-opacity=".3"/><circle cx="44" cy="24" r="10" fill="#fff" fill-opacity=".3"/><path d="M6 54q2-16 16-16t16 16M28 54q2-16 16-16t16 16" stroke-linecap="round"/></svg>';
const LOCK = '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><rect x="14" y="28" width="36" height="28" rx="6" fill="#fff" fill-opacity=".25"/><path d="M22 28v-8a10 10 0 0 1 20 0v8"/></svg>';
const PLUS = '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"><path d="M32 12v40M12 32h40"/></svg>';
const SWITCH = '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22h36l-8-8M52 42H16l8 8"/></svg>';

export function lessonArt(icon) {
  const custom = {dance: zuniPose('cheer'), stairs: MARKS.kite, diya: ITEMS.diyaLit, rangoli: MARKS.flower, path: MARKS.house, square: null, rectangle: null, basket: ITEMS.mango, friends: ACTORS.parrot, rock: ROCKS.rock, bin: null, paint: null, bell: null, clap: null};
  if (icon in custom && custom[icon]) return {src: artURL(custom[icon])};
  if (MARKS[icon] || ITEMS[icon] || ACTORS[icon]) return {src: artURL(MARKS[icon] || ITEMS[icon] || ACTORS[icon])};
  const icons = {square: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="6"><rect x="14" y="14" width="36" height="36" rx="3"/></svg>', rectangle: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="6"><rect x="8" y="18" width="48" height="28" rx="3"/></svg>', bin: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M12 18h40M16 18l3 36h26l3-36M26 18v-6h12v6"/></svg>', paint: ICONS.paint, bell: ICONS.bell, clap: ICONS.clap};
  return {html: icons[icon] || ICONS.star};
}
const unitIcon = {hand: ICONS.tap, arrows: ICONS.right, story: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M10 14h12v12H10zM26 26h12v12H26zM42 38h12v12H42z" fill="#fff" fill-opacity=".3"/><path d="M22 20h6v6M38 32h6v6"/></svg>', loop: ICONS.repeat, music: ICONS.drum, count: '<svg viewBox="0 0 64 64"><g fill="#fff"><circle cx="16" cy="32" r="7"/><circle cx="32" cy="32" r="7"/><circle cx="48" cy="32" r="7"/></g></svg>', tap: ICONS.tap, magic: ICONS.star,
  fix: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><circle cx="26" cy="26" r="15" fill="#fff" fill-opacity=".25"/><path d="M37 37l17 17"/><path d="M19 26l5 5 9-10"/></svg>'};

function Avatar({profile, size = 'm'}) {
  return <span className={`kg-avatar kg-avatar-${size}`} style={{background: AVATAR_COLORS[profile.color]}}><img alt="" src={artURL(AVATARS[profile.animal])}/></span>;
}

function ProfilePicker({data, onPick, onAdult, onPair, onLeave, say}) {
  const lang = useLang();
  const [adding, setAdding] = useState(Object.keys(data.profiles).length === 0);
  const [animal, setAnimal] = useState(null);
  const [pair, setPair] = useState(null); // Build 18: two friends, one board – the pictures tapped so far
  const profiles = Object.entries(data.profiles).sort((a, b) => a[1].created - b[1].created);
  // every child has their own picture: an animal + colour already taken on this device cannot be picked again
  const taken = (a, i) => Boolean(data.profiles[`${a}-${i}`]);
  const full = profiles.length >= MAX_PROFILES;
  const create = (a, i) => { let id = null; try { id = kgStore.addProfile(a, i); } catch { /* full or unknown: stay here */ } if (id) { play('cheer'); say('m.hello'); onPick(id); } else { play('hmm'); setAdding(false); } };
  const tapChild = (id) => {
    unlockAudio(); play('pop');
    if (!pair) { onPick(id); return; }
    if (pair.includes(id)) { setPair(pair.filter((x) => x !== id)); return; }
    const next = [...pair, id];
    if (next.length === 2) { setPair(null); onPair(next); } else setPair(next);
  };
  return <div className="kg-screen kg-picker" data-kg-screen="picker">
    <div className="kg-screen-top">
      {onLeave && (!adding || profiles.length === 0) && <button className="kg-back-btn kg-exit" aria-label={t(lang, 'a_leaveKG')} data-kg-leave {...press(onLeave)}><span dangerouslySetInnerHTML={{__html: ICONS.left}}/><b>{t(lang, 'a_back')}</b></button>}
      <img className="kg-logo-zuni" alt="" src={artURL(zuniPose('hello'))}/>
      <span className="kg-grow"/>
      {!adding && profiles.length >= 2 && <button className={`kg-round kg-pair-btn ${pair ? 'kg-on' : ''}`} aria-label={t(lang, 'a_pair')} aria-pressed={Boolean(pair)} data-kg-pair {...press(() => { unlockAudio(); if (pair) setPair(null); else { setPair([]); say('p.choose'); } })}><span dangerouslySetInnerHTML={{__html: PAIR}}/></button>}
      <button className="kg-adult-btn" aria-label={t(lang, 'a_grownups')} {...press(onAdult)}><span dangerouslySetInnerHTML={{__html: LOCK}}/></button>
    </div>
    {!adding && <div className={`kg-avatar-grid ${pair ? 'kg-pairing' : ''}`} aria-label={t(lang, 'a_who')}>
      {profiles.map(([id, p]) => { const n = pair ? pair.indexOf(id) : -1; return <button key={id} className={`kg-avatar-btn ${n >= 0 ? 'kg-picked' : ''}`} aria-label={n >= 0 ? `${t(lang, 'a_pickN', {n: n + 1})}: ${t(lang, 'a_child', {animal: animalName(lang, p.animal), color: p.color})}` : t(lang, 'a_child', {animal: animalName(lang, p.animal), color: p.color})} data-kg-profile={id} {...press(() => tapChild(id))}>
        <Avatar profile={p} size="l"/><span className="kg-avatar-stars"><i dangerouslySetInnerHTML={{__html: ICONS.star}}/>{totalStars(p)}</span>
        {n >= 0 && <span className="kg-pick-n" aria-hidden="true">{Array.from({length: n + 1}, (_, i) => <i key={i}/>)}</span>}
      </button>; })}
      {!full && !pair && <button className="kg-avatar-btn kg-avatar-add" aria-label={t(lang, 'a_newChild')} data-kg-add {...press(() => { unlockAudio(); setAdding(true); setAnimal(null); say('m.animal'); })}><span className="kg-avatar kg-avatar-l kg-plus" dangerouslySetInnerHTML={{__html: PLUS}}/></button>}
    </div>}
    {adding && <div className="kg-new">
      {!animal && <div className="kg-animal-grid" aria-label={t(lang, 'a_choosePicture')}>
        {ANIMALS.map((a) => { const none = AVATAR_COLORS.every((_, i) => taken(a, i)); return <button key={a} className={`kg-animal ${none ? 'kg-taken' : ''}`} disabled={none} aria-label={t(lang, 'a_picture', {animal: animalName(lang, a)})} data-kg-animal={a} {...press(() => { if (none) return; unlockAudio(); play('pop'); setAnimal(a); say('m.colour'); })}><img alt="" src={artURL(AVATARS[a])}/></button>; })}
      </div>}
      {animal && <div className="kg-color-row" aria-label={t(lang, 'a_chooseColour')}>
        {AVATAR_COLORS.map((c, i) => <button key={c} className={`kg-color-pick ${taken(animal, i) ? 'kg-taken' : ''}`} disabled={taken(animal, i)} aria-label={t(lang, 'a_colour', {n: i})} data-kg-color={i} style={{background: c}} {...press(() => { if (!taken(animal, i)) create(animal, i); })}><img alt="" src={artURL(AVATARS[animal])}/></button>)}
      </div>}
      {profiles.length > 0 && <button className="kg-round kg-back" aria-label={t(lang, 'a_back')} {...press(() => (animal ? setAnimal(null) : setAdding(false)))}><span dangerouslySetInnerHTML={{__html: ICONS.left}}/></button>}
    </div>}
  </div>;
}

function LessonStone({lesson, stars, open, current, onOpen, gated = false}) {
  const lang = useLang();
  const art = lessonArt(lesson.icon);
  return <button className={`kg-stone ${open ? '' : 'kg-locked'} ${current ? 'kg-current' : ''} ${gated ? 'kg-gated' : ''}`} disabled={!open} aria-label={t(lang, open && !gated ? 'a_lesson' : 'a_locked', {id: lesson.id})} data-kg-stone={lesson.id} data-stars={stars || 0} {...press(() => { unlockAudio(); onOpen(lesson.id); })}>
    <span className="kg-stone-pic">{art.src ? <img alt="" src={art.src}/> : <span dangerouslySetInnerHTML={{__html: art.html}}/>}</span>
    <span className="kg-stone-stars">{[1, 2, 3].map((i) => <i key={i} className={i <= (stars || 0) ? 'on' : ''} dangerouslySetInnerHTML={{__html: ICONS.star}}/>)}</span>
    {(!open || gated) && <span className="kg-stone-lock" dangerouslySetInnerHTML={{__html: LOCK}}/>}
  </button>;
}

function UnitMap({data, profileId, onOpen, onSwitch, onAdult, onStories, say}) {
  // Build 28: Back (to the children's pictures) and Continue (the lesson this child played last, with its blocks)
  const lang = useLang();
  useFull(); // the demo's locks follow the school code
  const profile = data.profiles[profileId];
  // (a moment later, and only when nothing else is being said: a new child first hears "hello")
  useEffect(() => { const id = setTimeout(() => say('m.map', true), 2200); return () => clearTimeout(id); }, []);
  const open = unlockedLessons(LESSONS, profile, data.settings.openAll);
  const firstOpenNotDone = LESSONS.find((l) => open.has(l.id) && !profile.stars[l.id])?.id;
  const resumeId = profile.last && open.has(profile.last) && kgLessonAllowed(lessonById(profile.last)) ? profile.last : firstOpenNotDone;
  useEffect(() => { document.querySelector(`[data-kg-stone="${firstOpenNotDone}"]`)?.scrollIntoView?.({block: 'center', behavior: 'instant'}); }, []);
  return <div className="kg-screen kg-map" data-kg-screen="map">
    <div className="kg-screen-top">
      <button className="kg-back-btn" aria-label={t(lang, 'a_back')} data-kg-map-back {...press(onSwitch)}><span dangerouslySetInnerHTML={{__html: ICONS.left}}/><b>{t(lang, 'a_back')}</b></button>
      <button className="kg-avatar-switch" aria-label={t(lang, 'a_changeChild')} {...press(onSwitch)}><Avatar profile={profile}/><span dangerouslySetInnerHTML={{__html: SWITCH}}/></button>
      <span className="kg-total" aria-label={t(lang, 'a_stars', {n: totalStars(profile)})}><i dangerouslySetInnerHTML={{__html: ICONS.star}}/><b data-kg-total>{totalStars(profile)}</b></span>
      <span className="kg-grow"/>
      {resumeId && <button className="kg-back-btn kg-resume-btn" aria-label={t(lang, 'a_resume')} data-kg-resume={resumeId} {...press(() => { unlockAudio(); play('pop'); onOpen(resumeId); })}><span dangerouslySetInnerHTML={{__html: ICONS.right}}/><b>{t(lang, 'a_resume')}</b></button>}
      <button className="kg-round kg-story-btn" aria-label={t(lang, 'a_story')} data-kg-stories {...press(() => { unlockAudio(); play('pop'); onStories(); })}><span dangerouslySetInnerHTML={{__html: THEATRE}}/></button>
      <button className="kg-adult-btn" aria-label={t(lang, 'a_grownups')} {...press(onAdult)}><span dangerouslySetInnerHTML={{__html: LOCK}}/></button>
    </div>
    <div className="kg-units">
      {UNITS.map((u) => {
        const lessons = LESSONS.filter((l) => l.unit === u.id), got = lessons.reduce((n, l) => n + (profile.stars[l.id] || 0), 0);
        return <section key={u.id} className="kg-unit" style={{'--uc': u.color}} data-kg-unit={u.id}>
          <div className="kg-unit-badge"><span dangerouslySetInnerHTML={{__html: unitIcon[u.icon]}}/><small aria-label={t(lang, 'a_starsOf', {got, all: lessons.length * 3})}>{got}/{lessons.length * 3}</small></div>
          <div className="kg-unit-path">{lessons.map((l) => <LessonStone key={l.id} lesson={l} stars={profile.stars[l.id]} open={open.has(l.id)} gated={!kgLessonAllowed(l)} current={l.id === firstOpenNotDone} onOpen={onOpen}/>)}</div>
        </section>;
      })}
    </div>
  </div>;
}

/** The DUET KG picture course inside DUETBlox Junior: avatars → unit map → lessons; grown-ups behind a gate. */
export default function KGCourse({onExit, onOpenJunior}) {
  useFull();
  const data = useSyncExternalStore(kgStore.subscribe, kgStore.snapshot, kgStore.snapshot);
  const [screen, setScreen] = useState(data.current ? 'map' : 'picker');
  const [lessonId, setLessonId] = useState(null);
  const [freeProgram, setFreeProgram] = useState(null);
  const [gate, setGate] = useState(false);
  const [adult, setAdult] = useState(false);
  const [classAt, setClassAt] = useState(null);
  const [cmd, setCmd] = useState(null);
  const [runKey, setRunKey] = useState(0);
  const [pair, setPair] = useState(null);
  const settings = data.settings, lang = useLang(); // one language for DUET Jugnu (the KG settings follow it)
  useEffect(() => { setSoundEnabled(settings.sound); }, [settings.sound]);
  useEffect(() => { setVoiceWanted(settings.voiceOn !== false); if (settings.voiceOn === false) stopSpeaking(); }, [settings.voiceOn]);
  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => { const sync = (e) => { if (e.key === null || e.key === 'duetblox:kg:v1') kgStore.reload(); if (e.key === null || e.key === STORY_KEY) storyStore.reload(); }; window.addEventListener('storage', sync); return () => window.removeEventListener('storage', sync); }, []);
  // the recorded voice for the menus (the lessons say their own lines)
  const say = (key, polite = false) => { if (settings.voiceOn !== false) speak(key, voiceLang(settings, lang), {polite}); };
  const profileId = data.current && data.profiles[data.current] ? data.current : null;
  useEffect(() => { if (!profileId && ['map', 'lesson', 'free', 'stories'].includes(screen)) setScreen('picker'); }, [profileId, screen]);
  useEffect(() => { if (screen === 'turns' && !(pair && data.profiles[pair[0]] && data.profiles[pair[1]])) setScreen('picker'); }, [screen, pair, data]);
  const lesson = lessonId ? lessonById(lessonId) : null;
  const nextOf = (id) => LESSONS[LESSONS.findIndex((l) => l.id === id) + 1] || null;
  const goClass = (id) => { if (!kgLessonAllowed(lessonById(id))) { requireFull(); return; } setCmd(null); setClassAt(id); };
  const openLesson = (id) => { if (!kgLessonAllowed(lessonById(id))) { requireFull(); return; } setLessonId(id); setFreeProgram(null); setRunKey((k) => k + 1); setScreen('lesson'); if (profileId) kgStore.setLast(profileId, id); };

  if (adult) return <div className="kg-root" lang={htmlLang(lang)}><AdultArea store={kgStore} stories={storyStore} data={data} onClose={() => setAdult(false)} onExit={onExit}
    onClass={(id) => { setAdult(false); goClass(id); setScreen('class'); }}
    onTeacherLesson={(id) => { setAdult(false); goClass(id); setScreen('class'); }}
    onOpenJunior={onOpenJunior}/></div>;

  let body;
  if (screen === 'class' && classAt) {
    const L = lessonById(classAt), i = LESSONS.indexOf(L), p = planFor(L.id, lang);
    const bar = <div className="kg-classbar">
      <button className="kg-round" aria-label={t(lang, 'prev')} disabled={i === 0} {...press(() => goClass(LESSONS[i - 1].id))}><span dangerouslySetInnerHTML={{__html: ICONS.left}}/></button>
      <div className="kg-classbar-title"><b>{L.unit === 'w' ? t(lang, 'warmup') : t(lang, 'unit', {n: L.unit.slice(1)})} · {t(lang, 'lesson', {n: L.id.split('-').pop().replace(/^w/, '')})}</b><span>{p.title}</span></div>
      <button className="kg-round" aria-label={t(lang, 'next')} disabled={i === LESSONS.length - 1} {...press(() => goClass(LESSONS[i + 1].id))}><span dangerouslySetInnerHTML={{__html: ICONS.right}}/></button>
      <span className="kg-grow"/>
      <button className="kg-pill" {...press(() => setCmd({type: 'goal', k: Date.now()}))}>{t(lang, 'showGoal')}</button>
      <button className="kg-pill" {...press(() => setCmd({type: 'hint', k: Date.now()}))}>{t(lang, 'showHint')}</button>
      <button className="kg-pill" {...press(() => { setClassAt(null); setScreen(profileId ? 'map' : 'picker'); setAdult(true); })}>{t(lang, 'endClass')}</button>
    </div>;
    body = <LessonPlayer key={'class-' + classAt} lesson={L} mode="class" settings={settings} classBar={bar} command={cmd} onNext={i < LESSONS.length - 1 ? () => goClass(LESSONS[i + 1].id) : null}/>;
  } else if (screen === 'lesson' && lesson && profileId) {
    const next = nextOf(lesson.id);
    body = <LessonPlayer key={`${lesson.id}-${runKey}`} lesson={lesson} mode="child" settings={settings} avatar={data.profiles[profileId]}
      initialProgram={kgDrafts.get(profileId, lesson.id) || undefined} onProgramChange={(program) => kgDrafts.put(profileId, lesson.id, program)}
      onPass={(stars) => kgStore.record(profileId, lesson.id, stars)} onExit={() => setScreen('map')}
      onNext={next ? () => openLesson(next.id) : () => setScreen('map')} onFree={(prog) => { setFreeProgram(prog); setScreen('free'); }}/>;
  } else if (screen === 'free' && lesson && profileId) {
    body = <LessonPlayer key={`free-${lesson.id}-${runKey}`} lesson={lesson} mode="free" settings={settings} avatar={data.profiles[profileId]} initialProgram={freeProgram}
      onExit={() => setScreen('map')} onBackToLesson={() => openLesson(lesson.id)}/>;
  } else if (screen === 'stories' && profileId) {
    body = <StoryMaker profileId={profileId} profile={data.profiles[profileId]} store={storyStore} settings={settings} onExit={() => setScreen('map')}/>;
  } else if (screen === 'turns' && pair && data.profiles[pair[0]] && data.profiles[pair[1]]) {
    body = <TurnPlay pair={pair} data={data} store={kgStore} settings={settings} onExit={() => { setPair(null); setScreen('picker'); }}/>;
  } else if (screen === 'map' && profileId) {
    body = <UnitMap data={data} profileId={profileId} onOpen={openLesson} onSwitch={() => { kgStore.select(null); setScreen('picker'); say('m.pick'); }} onAdult={() => setGate(true)} onStories={() => { if (requireFull()) setScreen('stories'); }} say={say}/>;
  } else {
    body = <ProfilePicker data={data} onPick={(id) => { kgStore.select(id); setScreen('map'); }} onAdult={() => setGate(true)} say={say} onLeave={onExit}
      onPair={(ids) => { if (!requireFull()) { setPair(null); return; } setPair(ids); setScreen('turns'); }}/>;
  }
  return <div className={`kg-root ${screen === 'class' ? 'kg-class' : ''} ${screen === 'turns' ? 'kg-class kg-turnmode' : ''}`} lang={htmlLang(lang)} data-kg-root>
    {body}
    {gate && <AdultGate lang={lang} onPass={() => { setGate(false); setAdult(true); }} onCancel={() => setGate(false)}/>}
  </div>;
}
