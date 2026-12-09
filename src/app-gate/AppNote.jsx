// Build 27: a page of DUET Jugnu's Android app for a part that needs a computer (real boards, classroom sharing):
// what works where, in the language chosen, and – for boards – the way to the virtual board. Never an error page.
import React from 'react';
import {ArrowRight} from 'lucide-react';
import {useLang} from '../i18n/lang.js';
import {st} from '../i18n/shell.js';

const KINDS = {
  boards: {title: 'appBoardsTitle', body: 'appBoardsNote', action: 'appBoardsBtn'},
  classroom: {title: 'appClassroomTitle', body: 'appClassroomNote'},
};

export default function AppNote({kind, icon: Icon, onAction}) {
  useLang();
  const k = KINDS[kind];
  if (!k) return null;
  return <section className="app-note" data-app-note={kind}>
    <div className="app-note-card">
      {Icon && <div className="banner-icon"><Icon size={33}/></div>}
      <h1>{st(k.title)}</h1>
      <p>{st(k.body)}</p>
      {k.action && onAction && <button className="button primary" onClick={onAction}>{st(k.action)} <ArrowRight size={16}/></button>}
    </div>
  </section>;
}
