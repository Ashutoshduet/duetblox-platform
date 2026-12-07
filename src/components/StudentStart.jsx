import React from 'react';
import {BookOpen, Cpu, Shapes} from 'lucide-react';
import {useLang} from '../i18n/lang.js';
import {st} from '../i18n/shell.js';
import './student-start.css';

export default function StudentStart({onStartStory, onLearn, onCircuits, busy}) {
  const lang = useLang(), T = key => st(key, {}, lang);
  return <section className="student-start" aria-labelledby="student-start-title">
    <div className="student-start-heading"><div><span className="eyebrow">{T('ssEyebrow')}</span><h2 id="student-start-title">{T('ssTitle')}</h2></div><p>{T('ssNoNeed')}</p></div>
    <div className="student-activities">
      <article><Shapes aria-hidden="true"/><span className="activity-time">{T('ss1Time')}</span><h3>{T('ss1Title')}</h3><p>{T('ss1Body')}</p><button className="button primary" disabled={busy} onClick={onStartStory}>{T('ss1Btn')}</button><small>{T('ss1Note')}</small></article>
      <article><BookOpen aria-hidden="true"/><span className="activity-time">{T('ss2Time')}</span><h3>{T('ss2Title')}</h3><p>{T('ss2Body')}</p><button className="button secondary" disabled={busy} onClick={onLearn}>{T('ss2Btn')}</button><small>{T('ss2Note')}</small></article>
      <article><Cpu aria-hidden="true"/><span className="activity-time">{T('ss3Time')}</span><h3>{T('ss3Title')}</h3><p>{T('ss3Body')}</p><button className="button secondary" disabled={busy} onClick={onCircuits}>{T('ss3Btn')}</button><small>{T('ss3Note')}</small></article>
    </div>
  </section>;
}
