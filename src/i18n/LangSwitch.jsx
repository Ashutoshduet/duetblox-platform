import React from 'react';
import {Languages} from 'lucide-react';
import {LANGS, LANG_NAMES, htmlLang, setLang, useLang} from './lang.js';
import './lang-switch.css';

// The language switch of the shell and the editors: one tap changes every page at once (no reload) and is kept on
// this device. Each language is named in its own script, so a child who cannot read English still finds Hindi.
export default function LangSwitch({className = '', compact = false}) {
  const lang = useLang();
  return <label className={`lang-switch ${compact ? 'lang-switch-compact' : ''} ${className}`} title="Language · भाषा · Bhasha">
    <Languages size={16} aria-hidden="true"/>
    <select aria-label="Language · भाषा · Bhasha" data-lang-switch value={lang} onChange={event => setLang(event.target.value)}>
      {LANGS.map(id => <option key={id} value={id} lang={htmlLang(id)}>{LANG_NAMES[id]}</option>)}
    </select>
  </label>;
}
