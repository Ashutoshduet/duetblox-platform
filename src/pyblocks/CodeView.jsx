import React, {useEffect, useMemo, useRef} from 'react';

const KEYWORDS = new Set(['and', 'as', 'break', 'continue', 'def', 'elif', 'else', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'not', 'or', 'pass', 'return', 'while', 'with', 'try', 'except', 'finally', 'class', 'True', 'False', 'None']);
const BUILTINS = new Set(['print', 'input', 'range', 'int', 'float', 'str', 'len', 'abs', 'round', 'min', 'max', 'sum', 'list', 'enumerate']);
// Every character must land in some group (the last one catches anything left), so
// nothing typed can disappear from the coloured layer: 1e5, 0x10, 1_000, 10forward.
const TOKEN = /(#.*$)|('(?:\\.|[^'\\])*'?|"(?:\\.|[^"\\])*"?)|(\b0[xXoObB][\da-fA-F_]+|\b\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?\d+)?[jJ]?)|([A-Za-z_]\w*)|(\s+)|([^\sA-Za-z_\d'"#]+)|([\s\S])/g;

// Tiny Python highlighter: enough colour for children to see the structure.
export function highlight(line) {
  const parts = [];
  let match, previous = '';
  TOKEN.lastIndex = 0;
  while ((match = TOKEN.exec(line))) {
    const [text, comment, string, number, word] = match;
    let kind = null;
    if (comment) kind = 'comment';
    else if (string) kind = 'string';
    else if (number) kind = 'number';
    else if (word) kind = KEYWORDS.has(word) ? 'keyword' : BUILTINS.has(word) ? 'builtin' : word === 'turtle' || word === 'random' ? 'module' : previous === '.' ? 'method' : null;
    parts.push(kind ? <span key={parts.length} className={`tok-${kind}`}>{text}</span> : text);
    if (!/^\s+$/.test(text)) previous = text.endsWith('.') ? '.' : text;
  }
  return parts;
}

// Build 21 (step debugger): notes = {line: 'size = 40'} shown beside the lines; here = the line "Run to here" goes to.
export default function CodeView({code, editable = false, onChange, onRun, runningLine = null, errorLine = null, onLineClick, label, helpId, notes = null, here = null}) {
  const scroller = useRef(null), input = useRef(null), escape = useRef(false);
  const lines = useMemo(() => code.split('\n'), [code]);
  const rendered = useMemo(() => lines.map(line => highlight(line)), [lines]);

  // Keep the running line in view.
  useEffect(() => {
    const line = runningLine || errorLine;
    if (!line || !scroller.current) return;
    const row = scroller.current.querySelector(`[data-line="${line}"]`);
    if (!row) return;
    const box = scroller.current.getBoundingClientRect(), rect = row.getBoundingClientRect();
    if (rect.top < box.top + 8 || rect.bottom > box.bottom - 8) scroller.current.scrollTop += (rect.top - box.top - box.height / 3) / (scroller.current.currentCSSZoom || 1);
  }, [runningLine, errorLine]);

  const replaceSelection = (text, start, end, caret) => {
    onChange(code.slice(0, start) + text + code.slice(end));
    requestAnimationFrame(() => input.current?.setSelectionRange(caret, caret));
  };
  const keyDown = event => {
    if (event.key === 'Escape') {escape.current = true; return;}
    if (event.key === 'Tab' && escape.current) {escape.current = false; return;}
    escape.current = false;
    const element = event.currentTarget, start = element.selectionStart, end = element.selectionEnd;
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {event.preventDefault(); onRun?.(); return;}
    if (event.key === 'Tab') {
      event.preventDefault();
      const lineStart = code.lastIndexOf('\n', start - 1) + 1;
      if (event.shiftKey) {
        const spaces = /^ {1,4}/.exec(code.slice(lineStart))?.[0].length || 0;
        if (spaces) replaceSelection('', lineStart, lineStart + spaces, Math.max(lineStart, start - spaces));
      } else replaceSelection('    ', start, end, start + 4);
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      const lineStart = code.lastIndexOf('\n', start - 1) + 1, current = code.slice(lineStart, start);
      let indent = /^\s*/.exec(current)[0];
      if (/:\s*$/.test(current)) indent += '    ';
      replaceSelection('\n' + indent, start, end, start + 1 + indent.length);
    }
  };

  return <div className={`pyb-code ${editable ? 'is-editable' : ''}`} ref={scroller}>
    <div className="pyb-code-inner">
      <div className="pyb-gutter" aria-hidden="true">{lines.map((_, index) => <div key={index} className={`${index + 1 === runningLine ? 'is-running' : index + 1 === errorLine ? 'is-error' : ''}${index + 1 === here ? ' is-here' : ''}` || undefined}>{index + 1}</div>)}</div>
      <div className="pyb-code-area">
        <pre className="pyb-code-pre" aria-hidden={editable ? 'true' : undefined} translate="no">{rendered.map((parts, index) => <div key={index} data-line={index + 1} className={`pyb-line ${index + 1 === runningLine ? 'is-running' : ''} ${index + 1 === errorLine ? 'is-error' : ''} ${index + 1 === here ? 'is-here' : ''}`} {...(onLineClick && !editable ? {
          // Lines that point to a block work from the keyboard too (Enter or Space).
          role: 'button', tabIndex: 0, onClick: () => onLineClick(index + 1),
          onKeyDown: event => {if (event.key === 'Enter' || event.key === ' ') {event.preventDefault(); onLineClick(index + 1);}}
        } : {})}>{parts.length ? parts : ' '}{notes?.[index + 1] && <span className="pyb-line-note" aria-hidden="true">{notes[index + 1]}</span>}</div>)}</pre>
        {editable && <textarea ref={input} className="pyb-code-input" value={code} onChange={event => onChange(event.target.value)} onKeyDown={keyDown} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" aria-label={label} aria-describedby={helpId} translate="no"/>}
      </div>
    </div>
  </div>;
}
