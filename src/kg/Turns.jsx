import React, {useEffect, useState} from 'react';
import LessonPlayer from './LessonPlayer.jsx';
import {press} from './press.js';
import {LESSONS, lessonById} from './lessons.js';
import {firstLessonFor, startRound, nextTurn, turnLine} from './turns.js';
import {AVATARS, AVATAR_COLORS, ICONS, artURL} from './art.js';
import {play} from './sound.js';
import {t, animalName} from './i18n.js';
import {useLang} from '../i18n/lang.js';

const SWAP = '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22h36l-8-8M52 42H16l8 8"/></svg>';

/** Whose turn it is: both pictures, the one playing big in its own colour with a bouncing arrow. */
function TurnBadge({pair, profiles, turn, onSwap}) {
  const lang = useLang();
  const who = profiles[pair[turn]];
  return <div className="kg-turnbar" role="status" aria-label={t(lang, 'a_turn', {who: animalName(lang, who.animal)})} data-kg-turnbar={pair[turn]}>
    {pair.map((id, i) => { const p = profiles[id]; return <span key={id} className={`kg-turn-kid ${i === turn ? 'kg-on' : ''}`} style={{'--kid': AVATAR_COLORS[p.color]}} data-kg-turnkid={id}>
      <img alt="" src={artURL(AVATARS[p.animal])}/>{i === turn && <i className="kg-turn-arrow" aria-hidden="true"/>}</span>; })}
    <button className="kg-round kg-turn-swap" aria-label={t(lang, 'a_swap')} data-kg-swap {...press(onSwap)}><span dangerouslySetInnerHTML={{__html: SWAP}}/></button>
  </div>;
}

/**
 * Two children, one board (Build 18): the same lesson for each child in turn, each with their own stars; then the next
 * lesson, started by the other child. The whole screen is framed in the colour of the child whose turn it is.
 */
export default function TurnPlay({pair, data, store, settings, onExit}) {
  const profiles = data.profiles;
  const [round, setRound] = useState(() => startRound(firstLessonFor(LESSONS, profiles[pair[0]], profiles[pair[1]], data.settings.openAll)));
  const [k, setK] = useState(0), [banner, setBanner] = useState(true);
  const me = pair[round.turn], kid = profiles[me];
  useEffect(() => { setBanner(true); const id = setTimeout(() => setBanner(false), 1600); return () => clearTimeout(id); }, [round.turn, round.lessonId, k]);
  useEffect(() => { if (round.done) onExit(); }, [round.done]);
  if (!kid || !profiles[pair[1 - round.turn]]) return null;
  const lesson = lessonById(round.lessonId);
  const advance = (passed) => { play('chime'); setRound((r) => nextTurn(r, LESSONS, passed)); setK((x) => x + 1); };
  // the first turn starts with "two friends, one board", every later one names the child
  const intro = k === 0 ? 'p.start' : turnLine(pair, profiles, round.turn);
  return <div className="kg-turns" style={{'--turn': AVATAR_COLORS[kid.color]}} data-kg-screen="turns" data-kg-turn={me} data-kg-turn-lesson={lesson.id}>
    <LessonPlayer key={`${round.lessonId}-${round.turn}-${k}`} lesson={lesson} mode="child" settings={settings} avatar={kid} intro={intro}
      topExtra={<TurnBadge pair={pair} profiles={profiles} turn={round.turn} onSwap={() => advance(false)}/>}
      onPass={(stars) => store.record(me, lesson.id, stars)} onExit={onExit} onNext={() => advance(true)}/>
    {banner && <div className="kg-turn-banner" aria-hidden="true"><span style={{background: AVATAR_COLORS[kid.color]}}><img alt="" src={artURL(AVATARS[kid.animal])}/></span><i dangerouslySetInnerHTML={{__html: ICONS.tap}}/></div>}
  </div>;
}
