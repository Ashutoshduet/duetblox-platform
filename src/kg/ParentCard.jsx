import React, {useEffect, useState} from 'react';
import {UNITS} from './lessons.js';
import {NCF_SOURCE, HOME_IDEAS, goalShort, cardFacts} from './ncf.js';
import {AVATARS, AVATAR_COLORS, ICONS, artURL} from './art.js';
import {t, unitTitle, htmlLang} from './i18n.js';

/** the page size while a print view is open (the floor mat can be A3; everything else prints on A4) */
export function usePageSize(size) {
  useEffect(() => {
    const html = document.documentElement, style = document.createElement('style');
    style.dataset.kgPage = size; style.textContent = `@page{size:${size} portrait;margin:6mm}`;
    html.classList.add('kg-print-on'); document.head.appendChild(style);
    return () => { html.classList.remove('kg-print-on'); style.remove(); };
  }, [size]);
}

/** One printable A4 page for the child's family, in the adult's language. The first name is typed only for this print. */
export default function ParentCard({lang, profileId, profile, storyCount, onBack}) {
  const [name, setName] = useState(''); // never saved: it lives only while this page is open
  usePageSize('A4');
  const f = cardFacts(profile, storyCount);
  const ideas = HOME_IDEAS[f.unitNow] || HOME_IDEAS.w;
  const date = new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {day: 'numeric', month: 'long', year: 'numeric'});
  return <div className="kg-adult-section">
    <div className="kg-plan-actions">
      <button className="kg-btn kg-btn-light" data-kg-cardback onClick={onBack}>{t(lang, 'backList')}</button>
      <button className="kg-btn" data-kg-printcard onClick={() => window.print()}>{t(lang, 'printCard')}</button>
    </div>
    <label className="kg-field">{t(lang, 'firstName')}<input type="text" value={name} maxLength={24} autoComplete="off" spellCheck={false} data-kg-cardname onChange={(e) => setName(e.target.value.replace(/[^\p{L}\p{M} .'-]/gu, ''))}/></label>
    <div className="kg-print-preview"><div className="kg-print-area" data-kg-card={profileId} lang={htmlLang(lang)}>
      <section className="kg-sheet kg-pcard">
        <header className="kg-pcard-head">
          <span className="kg-avatar kg-avatar-l" style={{background: AVATAR_COLORS[profile.color]}}><img alt="" src={artURL(AVATARS[profile.animal])}/></span>
          <div><h2>{t(lang, 'parentCardTitle')}</h2><p className="kg-pcard-name">{t(lang, 'nameOnCard')}: <b data-kg-cardname-out>{name.trim() || '__________________'}</b></p><p className="kg-muted">{t(lang, 'courseShort')} · DUET Jugnu</p></div>
        </header>
        <h3>{t(lang, 'pcDid')}</h3>
        <p className="kg-pcard-sum" data-kg-card-sum>{t(lang, 'pcSummary', {done: f.done, stars: f.stars, stories: f.stories})}</p>
        {f.done === 0 && <p>{t(lang, 'pcNone')}</p>}
        <div className="kg-pcard-units">{f.units.map((u) => <span key={u.unit} className="kg-pcard-unit" style={{'--uc': UNITS.find((x) => x.id === u.unit).color}}>
          <b>{unitTitle(lang, u.unit)}</b><span className="kg-pcard-bar"><i style={{width: `${Math.round(100 * u.got / u.all)}%`}}/></span><small><i dangerouslySetInnerHTML={{__html: ICONS.star}}/> {u.got}/{u.all}</small></span>)}</div>
        <h3>{t(lang, 'pcSkills')}</h3>
        <ul className="kg-pcard-goals" data-kg-card-goals>{f.goals.map((g) => <li key={g.goal}><b>{g.goal}</b> {goalShort(lang, g.goal)} <small>· {t(lang, 'nLessons', {n: g.lessons})}</small></li>)}</ul>
        <h3>{t(lang, 'pcHome')}</h3>
        <ol className="kg-pcard-home">{ideas.map((row, i) => <li key={i}>{row[lang === 'hi' ? 1 : lang === 'hg' ? 2 : 0]}</li>)}</ol>
        <footer className="kg-pcard-foot">{t(lang, 'pcFoot', {date})} {NCF_SOURCE}.</footer>
      </section>
    </div></div>
  </div>;
}
