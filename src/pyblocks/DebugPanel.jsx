import React from 'react';
import {SkipBack, StepBack, StepForward, Play, Pause, MapPin, X} from 'lucide-react';
import {t} from './i18n.js';
import {variableRows} from './debug.js';

// Build 21 – the step debugger's controls and variable box. Big buttons for fingers on phones and on 65"/75"
// classroom panels; the keyboard works too (→ next step, ← step back, Home start, Esc close).
export default function DebugPanel({locale, steps, index, lineText, here, playing, limited, problem, onFirst, onBack, onNext, onPlay, onRunToHere, onExit}) {
  const L = (key, values) => t(locale, key, values);
  const step = steps[index];
  const rows = variableRows(steps, index);
  const local = rows.filter(row => row.scope === 'local'), global = rows.filter(row => row.scope === 'global');
  const atEnd = index >= steps.length - 1;
  const keys = event => {
    if (event.target.closest('input, textarea')) return;
    if (event.key === 'ArrowRight') {event.preventDefault(); onNext();}
    else if (event.key === 'ArrowLeft') {event.preventDefault(); onBack();}
    else if (event.key === 'Home') {event.preventDefault(); onFirst();}
    else if (event.key === 'Escape') {event.preventDefault(); onExit();}
  };
  const where = step.end ? (problem ? L('stepError') : L('stepEnd')) : L('lineNow', {n: step.line});
  const table = (title, list) => <div className="pyb-vars-group">
    <div className="pyb-vars-title">{title}</div>
    <table className="pyb-vars">
      <tbody>{list.map(row => <tr key={`${row.scope}.${row.name}`} className={row.changed ? 'is-changed' : undefined} data-var={row.name}>
        <th scope="row" translate="no">{row.name}</th>
        <td translate="no"><span className={`pyb-var-value kind-${row.kind}`}>{row.text}</span>
          {(row.kind === 'l' || row.kind === 't' || row.kind === 'd') && <small className="pyb-var-count">{L('items', {n: row.length})}</small>}
          {row.changed && <span className="pyb-var-changed">{L('changedNow')}</span>}</td>
      </tr>)}</tbody>
    </table>
  </div>;
  return <section className="pyb-debug" aria-label={L('debugTitle')} onKeyDown={keys}>
    <div className="pyb-debug-bar" role="toolbar" aria-label={L('debugTitle')}>
      <button className="pyb-debug-button" onClick={onFirst} disabled={index === 0} aria-label={L('stepFirst')} title={L('stepFirst')}><SkipBack size={20}/></button>
      <button className="pyb-debug-button" onClick={onBack} disabled={index === 0} aria-label={L('stepBack')} title={L('stepBack')}><StepBack size={20}/></button>
      <button className="pyb-debug-button is-main" onClick={onNext} disabled={atEnd} aria-label={L('stepNext')} title={L('stepNext')} data-debug="next"><StepForward size={22}/><span>{L('stepNext')}</span></button>
      <button className="pyb-debug-button" onClick={onPlay} disabled={atEnd && !playing} aria-pressed={playing} aria-label={playing ? L('stepPause') : L('stepPlay')} title={playing ? L('stepPause') : L('stepPlay')}>{playing ? <Pause size={20}/> : <Play size={20}/>}</button>
      <button className="pyb-debug-button" onClick={onRunToHere} disabled={!here || atEnd} aria-label={here ? L('hereLine', {n: here}) : L('runToHere')} title={here ? L('hereLine', {n: here}) : L('runToHereHelp')} data-debug="here"><MapPin size={20}/><span>{here ? L('hereLine', {n: here}) : L('runToHere')}</span></button>
      <button className="pyb-debug-button is-close" onClick={onExit} aria-label={L('stepExit')} title={L('stepExit')}><X size={20}/></button>
    </div>
    <div className="pyb-debug-where" aria-live="polite">
      <strong>{L('stepOf', {n: index + 1, total: steps.length})}</strong> · <span>{where}</span>
      {step.func && <span className="pyb-debug-func"> · {L('insideFunction', {name: step.func})}</span>}
    </div>
    {lineText && !step.end && <pre className="pyb-debug-line" translate="no"><span>{step.line}</span>{lineText.trim()}</pre>}
    {step.returned && <p className="pyb-debug-returned">{L('returned', {name: step.returned.name, value: step.returned.value[0]})}</p>}
    {limited && <p className="pyb-debug-limit" role="status">{limited}</p>}
    {!here && !atEnd && <p className="pyb-debug-help">{L('runToHereHelp')}</p>}
    <div className="pyb-debug-box">
      <div className="pyb-debug-box-head">{L('variablesTitle')}</div>
      {!rows.length && <p className="pyb-muted pyb-vars-empty">{L('noVariables')}</p>}
      {local.length > 0 && table(L('insideFunction', {name: step.func}), local)}
      {global.length > 0 && table(L('programScope'), global)}
    </div>
  </section>;
}
