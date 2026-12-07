import React, {useId} from 'react';
import {RotateCcw, X} from 'lucide-react';
import Mascot from './Mascot.jsx';
import './celebrations.css';
import {useLang} from '../i18n/lang.js';
import {st} from '../i18n/shell.js';

/** A non-modal companion: callers own timing, sound, persistence and success checks. */
export default function CelebrationCard({event, mascot = 'zuni', palette = 'lilac', motionReduced = false, playing = false, playKey = 0, onReplay, onSkip}) {
  useLang(); // the words follow the DUET Jugnu language switch
  const headingId = useId();
  const name = {zuni: 'Zuni', duvi: 'Duvi', tiko: 'Tiko'}[mascot] || 'Zuni';
  if (!event) return null;
  return <section className="celebration-card" aria-label={st('ccLabel')} data-playing={playing && !motionReduced ? 'true' : 'false'} data-testid="mascot-celebration">
    <div className="celebration-portrait">
      <Mascot key={`${event.id}:${playKey}`} mascot={mascot} palette={palette} dance={event.dance} playing={playing} motionReduced={motionReduced}/>
    </div>
    <div className="celebration-copy" role="status" aria-live="polite" aria-atomic="true">
      <span className="celebration-eyebrow">{name} celebrates with you</span>
      <h3 id={headingId}>{event.title}</h3>
      <p>{event.message}</p>
    </div>
    <div className="celebration-actions">
      <button type="button" onClick={onReplay} aria-label={st('ccReplay')}><RotateCcw size={15} aria-hidden="true"/>{st('ccReplayBtn')}</button>
      <button type="button" onClick={onSkip} aria-label={st('ccSkipLabel')}><X size={15} aria-hidden="true"/>{playing ? st('ccSkip') : st('ccDone')}</button>
    </div>
  </section>;
}
