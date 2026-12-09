// Build 21 – the step debugger's record. The worker runs the program once with the step recorder
// (debugtrace.py) and returns every step; the page walks through that record: next step, a step back, back to the
// start, play / pause, or run to a chosen line. The program is never paused inside the worker, so a step can
// never freeze the page, and the recorder stops a program at STEP_LIMIT steps.

export const STEP_LIMIT = 2000;

// Steps from the recorded events. A step is "about to run this line", with every variable's value at that moment.
// The last step is the end of the program (all drawing done, final values).
export function buildSteps(events) {
  const steps = [];
  let globals = {}, returned = null;
  const apply = delta => {
    if (!delta || !Object.keys(delta).length) return globals;
    const next = {...globals};
    for (const [name, value] of Object.entries(delta)) {if (value === null) delete next[name]; else next[name] = value;}
    return next;
  };
  (events || []).forEach((event, index) => {
    const kind = event[0];
    if (kind === 'L') {
      globals = apply(event[4]);
      steps.push({index, line: event[6], depth: event[2], func: event[3] || '', globals, locals: event[3] ? event[5] || {} : null, returned});
      returned = null;
    } else if (kind === 'R') returned = {name: event[3], value: event[4]};
    else if (kind === 'E') globals = apply(event[2]);
  });
  steps.push({index: (events || []).length, line: null, depth: 0, func: '', globals, locals: null, returned, end: true});
  return steps;
}

// The variable box: a function's own names first (when inside one), then the program's. A value that differs from
// the step before is marked as changed.
export function variableRows(steps, k) {
  const step = steps[k];
  if (!step) return [];
  const before = k > 0 ? steps[k - 1] : null;
  const rows = [];
  const add = (scope, values, old) => {
    for (const [name, value] of Object.entries(values || {}).sort(([a], [b]) => a.localeCompare(b))) {
      const was = old?.[name];
      rows.push({scope, name, text: value[0], kind: value[1], length: value[2], changed: Boolean(before) && (!was || was[0] !== value[0])});
    }
  };
  if (step.locals) add('local', step.locals, before && before.func === step.func && before.depth === step.depth ? before.locals : null);
  add('global', step.globals, before?.globals);
  return rows;
}

// The values a name has at a step: the function's own name first.
export function valuesAt(step) {
  if (!step) return {};
  return {...(step.globals || {}), ...(step.locals || {})};
}

// The next step (after k) on one of these lines, or -1.
export function runToLine(steps, k, lines) {
  const want = new Set([].concat(lines).filter(Number.isInteger));
  for (let i = k + 1; i < steps.length; i++) if (want.has(steps[i].line)) return i;
  return -1;
}

// Everything printed before a step.
export function outputUpTo(events, index) {
  const out = [];
  for (let i = 0; i < Math.min(index, (events || []).length); i++) {
    const event = events[i];
    if (event[0] === 'O') out.push({text: event[2], note: event[1] === 1});
  }
  return out;
}

// Which names each line of a program sets (for the values shown beside the Python lines): name = …, name += …,
// for name in …, and a function's inputs on its def line.
export function assignedNames(code) {
  const map = new Map();
  String(code || '').split('\n').forEach((line, i) => {
    const names = [];
    const set = /^\s*([A-Za-z_]\w*)\s*(?:[-+*/%@&|^]|\/\/|\*\*|<<|>>)?=(?!=)/.exec(line);
    if (set) names.push(set[1]);
    const loop = /^\s*for\s+([A-Za-z_]\w*)\s+in\b/.exec(line);
    if (loop) names.push(loop[1]);
    const def = /^\s*def\s+\w+\s*\(([^)]*)\)/.exec(line);
    if (def) names.push(...def[1].split(',').map(part => part.trim()).filter(part => /^[A-Za-z_]\w*$/.test(part)));
    const append = /^\s*([A-Za-z_]\w*)\.append\(/.exec(line);
    if (append) names.push(append[1]);
    if (names.length) map.set(i + 1, names);
  });
  return map;
}

// "name = value" notes for the lines of the Python view at a step.
export function lineNotes(code, step) {
  const values = valuesAt(step), notes = {};
  for (const [line, names] of assignedNames(code)) {
    const shown = names.filter(name => values[name]).map(name => `${name} = ${values[name][0]}`);
    if (shown.length) notes[line] = shown.join(', ');
  }
  return notes;
}

// Clamp a step number to the record.
export const clampStep = (steps, k) => Math.max(0, Math.min((steps?.length || 1) - 1, k));
