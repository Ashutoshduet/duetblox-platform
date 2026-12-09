import React, {useEffect, useMemo, useRef, useState, useSyncExternalStore} from 'react';
import LessonPlayer, {actorArt} from './LessonPlayer.jsx';
import Stage from './Stage.jsx';
import {press} from './press.js';
import {STORY_PLACES, STORY_CAST, MAX_CAST, MAX_STORIES, storyLesson} from './stories.js';
import {initialView} from './view.js';
import {AVATARS, AVATAR_COLORS, ICONS, artURL, background} from './art.js';
import {play, unlockAudio} from './sound.js';
import {speak, voiceLang} from './voice.js';
import {t, placeName, castName} from './i18n.js';
import {useLang} from '../i18n/lang.js';

// The story maker (Build 18; working name "Kahani Kona" – the owner picks the name): a child's own puppet theatre.
// Shelf of the child's stories (each in a little theatre with curtains) → choose a place → choose up to three friends →
// make the story with picture blocks (the KG course's own blocks, one line per friend, a tap on a start picture switches
// between the green button and a tap on the friend) → play and stop. Saved per picture avatar on this device at every
// change. No words on these screens: pictures, and the recorded voice. Deleting is for grown-ups (behind the gate).
const TICK = '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 34l12 12 24-26"/></svg>';
const PLUS = '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"><path d="M32 12v40M12 32h40"/></svg>';
const LOCK = '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><rect x="14" y="28" width="36" height="28" rx="6" fill="#fff" fill-opacity=".25"/><path d="M22 28v-8a10 10 0 0 1 20 0v8"/></svg>';
export const THEATRE = '<svg viewBox="0 0 64 64" fill="none" stroke-linejoin="round"><rect x="6" y="8" width="52" height="48" rx="5" fill="#fff" fill-opacity=".18" stroke="#fff" stroke-width="4"/><path d="M8 26q9 4 10 28H8Z" fill="#ffd8a8"/><path d="M56 26q-9 4-10 28h10Z" fill="#ffd8a8"/><path d="M8 10h48v10q-4 6-8 0-4 6-8 0-4 6-8 0-4 6-8 0-4 6-8 0-4 6-8 0Z" fill="#ffd43b" stroke="#fff" stroke-width="2"/><path d="m32 33 3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1Z" fill="#fff"/></svg>';
const SCENE = '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="12" width="48" height="40" rx="6"/><path d="M8 42l14-12 12 10 8-6 14 12"/><circle cx="44" cy="24" r="5" fill="#fff"/></svg>';

function Placeholder({place}) {
  // a place shown as a round window (its own background picture)
  return <svg viewBox="0 0 300 300" className="kg-place-pic" aria-hidden="true" dangerouslySetInnerHTML={{__html: background(place, 300, 300, 'pick')}}/>;
}

export default function StoryMaker({profileId, profile, store, settings, onExit}) {
  const lang = useLang();
  const data = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
  const stories = data.profiles[profileId] || [];
  const [step, setStep] = useState('shelf'); // shelf | place | cast | make
  const [draft, setDraft] = useState(null);   // {id?, place, cast, triggers, program}
  const [k, setK] = useState(0);
  const say = (key) => { if (settings?.voiceOn !== false) speak(key, voiceLang(settings, lang)); };
  const justSaved = useRef(false); // back from a story: the child hears "your story is saved", not the shelf's line
  useEffect(() => { if (step === 'shelf' && !justSaved.current) say('st.shelf'); justSaved.current = false; if (step === 'place') say('st.place'); if (step === 'cast') say('st.cast'); }, [step]);
  const save = (s) => { const id = store.save(profileId, s); if (id && !s.id) setDraft((d) => (d ? {...d, id} : d)); return id; };
  const lesson = useMemo(() => (draft ? storyLesson(draft) : null), [draft?.place, draft?.cast?.join(), draft?.triggers?.join()]);
  const latest = useRef(draft); latest.current = draft;

  const top = (extra) => <div className="kg-screen-top">
    <button className="kg-back-btn kg-map-btn" aria-label={t(lang, 'a_back')} data-kg-back {...press(onExit)}><span dangerouslySetInnerHTML={{__html: ICONS.left}}/><b>{t(lang, 'a_back')}</b></button>
    <span className="kg-mini-avatar" style={{background: AVATAR_COLORS[profile.color]}}><img alt="" src={artURL(AVATARS[profile.animal])}/></span>
    <span className="kg-story-mark" aria-hidden="true" dangerouslySetInnerHTML={{__html: THEATRE}}/>
    <span className="kg-grow"/>
    {extra}
  </div>;

  if (step === 'make' && draft && lesson) {
    const extra = <button className="kg-round kg-story-scene-btn" aria-label={t(lang, 'a_editStage')} data-kg-story-scene {...press(() => { const cur = latest.current; save(cur); setDraft({...cur, oldCast: cur.cast}); setStep('place'); })}><span dangerouslySetInnerHTML={{__html: SCENE}}/></button>;
    return <div className="kg-story" data-kg-screen="story-make" data-kg-story={draft.id || ''}>
      <LessonPlayer key={`story-${k}`} lesson={lesson} mode="story" settings={settings} avatar={profile} initialProgram={draft.program}
        topExtra={extra}
        onProgramChange={(program) => { const next = {...latest.current, program}; latest.current = next; setDraft(next); save(next); }}
        onToggleTrigger={(si) => { const cur = latest.current; const triggers = cur.triggers.map((x, i) => (i === si ? (x === 'tap' ? 'flag' : 'tap') : x)); const next = {...cur, triggers}; latest.current = next; setDraft(next); save(next); play('snap'); }}
        onExit={() => { save(latest.current); say('st.saved'); justSaved.current = true; setDraft(null); setStep('shelf'); }}/>
    </div>;
  }

  if (step === 'place') {
    return <div className="kg-screen kg-story-pick" data-kg-screen="story-place">
      {top(<button className="kg-round kg-back" aria-label={t(lang, 'a_back')} {...press(() => setStep(draft?.id ? 'make' : 'shelf'))}><span dangerouslySetInnerHTML={{__html: ICONS.left}}/></button>)}
      <div className="kg-place-grid">{STORY_PLACES.map((p) => <button key={p} className={`kg-place ${draft?.place === p ? 'kg-on' : ''}`} aria-label={t(lang, 'a_place', {p: placeName(lang, p)})} aria-pressed={draft?.place === p} data-kg-place={p}
        {...press(() => { unlockAudio(); play('pop'); setDraft((d) => ({...(d || {cast: [], triggers: [], program: {scripts: []}}), place: p})); setStep('cast'); })}><Placeholder place={p}/></button>)}</div>
    </div>;
  }

  if (step === 'cast' && draft) {
    const cast = draft.cast || [];
    const toggle = (a) => {
      unlockAudio();
      const i = cast.indexOf(a);
      if (i < 0 && cast.length >= MAX_CAST) { play('hmm'); return; }
      play(i < 0 ? 'pop' : 'snap');
      setDraft((d) => ({...d, cast: i < 0 ? [...cast, a] : cast.filter((x) => x !== a)}));
    };
    const done = () => {
      if (!cast.length) { play('hmm'); return; }
      // every friend keeps its blocks and its start when the friends change
      const old = latest.current, oldCast = old.oldCast || [];
      const scripts = cast.map((a) => { const j = oldCast.indexOf(a); return {blocks: j >= 0 ? old.program?.scripts?.[j]?.blocks || [] : []}; });
      const triggers = cast.map((a) => { const j = oldCast.indexOf(a); return j >= 0 ? old.triggers?.[j] || 'flag' : 'flag'; });
      const next = {id: old.id, place: old.place, cast, triggers, program: {scripts}};
      const id = save(next); if (!id) { say('st.full'); setStep('shelf'); return; }
      play('cheer'); setDraft({...next, id, oldCast: cast}); setK((x) => x + 1); setStep('make');
    };
    return <div className="kg-screen kg-story-pick" data-kg-screen="story-cast">
      {top(<button className="kg-round kg-back" aria-label={t(lang, 'a_back')} {...press(() => setStep('place'))}><span dangerouslySetInnerHTML={{__html: ICONS.left}}/></button>)}
      <div className="kg-cast-grid">{STORY_CAST.map((a) => { const n = cast.indexOf(a); return <button key={a} className={`kg-cast ${n >= 0 ? 'kg-on' : ''}`} aria-label={t(lang, 'a_friend', {f: castName(lang, a)})} aria-pressed={n >= 0} data-kg-cast={a} {...press(() => toggle(a))}>
        <img alt="" src={artURL(actorArt(a))}/>{n >= 0 && <span className="kg-cast-n" aria-hidden="true">{Array.from({length: n + 1}, (_, i) => <i key={i}/>)}</span>}
      </button>; })}</div>
      <button className="kg-play kg-story-ok" disabled={!cast.length} aria-label={t(lang, 'a_ready')} data-kg-cast-ok {...press(done)}><span dangerouslySetInnerHTML={{__html: TICK}}/></button>
    </div>;
  }

  // the shelf: this child's stories
  const full = stories.length >= MAX_STORIES;
  return <div className="kg-screen kg-story-shelf" data-kg-screen="stories">
    {top(null)}
    <div className="kg-shelf">
      {stories.map((s, i) => { const L = storyLesson(s); return <button key={s.id} className="kg-theatre" aria-label={t(lang, 'a_openStory', {n: i + 1})} data-kg-story-open={s.id}
        {...press(() => { unlockAudio(); play('pop'); setDraft({...s, oldCast: s.cast}); setK((x) => x + 1); setStep('make'); })}>
        <span className="kg-theatre-stage"><Stage lesson={L} view={initialView(L)} mini/></span>
      </button>; })}
      {full ? <button className="kg-theatre kg-theatre-full" aria-label={t(lang, 'a_storyFull')} data-kg-story-full {...press(() => { play('hmm'); say('st.full'); })}><span className="kg-theatre-icon" dangerouslySetInnerHTML={{__html: LOCK}}/></button>
        : <button className="kg-theatre kg-theatre-new" aria-label={t(lang, 'a_newStory')} data-kg-story-new {...press(() => { unlockAudio(); play('pop'); setDraft({place: null, cast: [], triggers: [], program: {scripts: []}, oldCast: []}); setStep('place'); })}><span className="kg-theatre-icon" dangerouslySetInnerHTML={{__html: PLUS}}/></button>}
    </div>
  </div>;
}
