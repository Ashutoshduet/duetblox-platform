// Build 21 – the step debugger (node --test): the record of steps and values, from made-up events and, when the
// pinned Python runtime is present (npm run offline:download), from real programs: loops, functions, lists, input,
// a drawing, an error and the step limit.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSteps, variableRows, runToLine, outputUpTo, assignedNames, lineNotes, valuesAt, clampStep, STEP_LIMIT} from './debug.js';
import {finalPicture} from './machine.js';
import {loadPython, runtimeAvailable} from './headless.js';
import {t, PYB_TEXT} from './i18n.js';

const hasRuntime = await runtimeAvailable();
const run = hasRuntime ? await loadPython() : null;
const needsPython = {skip: hasRuntime ? false : 'Pyodide runtime not restored (run npm run offline:download)'};
const v = (text, kind = 'n', length = 0) => [text, kind, length];

test('steps from made-up events: values carry over, change, disappear; the last step is the end', () => {
  const events = [
    ['N', 0, 1, 1],
    ['L', -1, 1, '', {}, null, 2],
    ['L', -1, 1, '', {size: v('10')}, null, 3],
    ['M', 0, 10, 0, 3],
    ['L', -1, 2, 'grow', {}, {n: v('2')}, 6],
    ['R', -1, 2, 'grow', v('12'), 6],
    ['L', -1, 1, '', {size: v('12'), temp: v("'x'", 's', 1)}, null, 4],
    ['O', 0, 'hi\n', 4],
    ['L', -1, 1, '', {temp: null}, null, 5],
    ['E', -1, {}, 0]
  ];
  const steps = buildSteps(events);
  assert.equal(steps.length, 6, 'five lines and the end');
  assert.deepEqual(steps.map(s => s.line), [2, 3, 6, 4, 5, null]);
  assert.deepEqual(steps[1].globals, {size: v('10')});
  assert.equal(steps[2].func, 'grow');
  assert.deepEqual(steps[2].locals, {n: v('2')});
  assert.deepEqual(steps[3].returned, {name: 'grow', value: v('12')}, 'a value given back is shown on the next step');
  assert.deepEqual(steps[4].globals, {size: v('12')}, 'temp is gone');
  assert.equal(steps.at(-1).end, true);
  assert.equal(steps.at(-1).index, events.length);
  // the variable box: the function's own names first, and what changed since the step before
  const rows = variableRows(steps, 2);
  assert.deepEqual(rows.map(r => [r.scope, r.name, r.text, r.changed]), [['local', 'n', '2', true], ['global', 'size', '10', false]]);
  assert.deepEqual(variableRows(steps, 3).map(r => [r.name, r.text, r.changed]), [['size', '12', true], ['temp', "'x'", true]]);
  assert.deepEqual(valuesAt(steps[2]), {size: v('10'), n: v('2')});
  // run to here, printed output and the step number limits
  assert.equal(runToLine(steps, 0, [4]), 3);
  assert.equal(runToLine(steps, 3, [4]), -1, 'line 4 does not run again');
  assert.equal(runToLine(steps, 0, [6, 5]), 2);
  assert.deepEqual(outputUpTo(events, 8), [{text: 'hi\n', note: false}]);
  assert.deepEqual(outputUpTo(events, 7), []);
  assert.equal(clampStep(steps, -3), 0);
  assert.equal(clampStep(steps, 99), steps.length - 1);
  // debugger events draw nothing and add no turtle
  const picture = finalPicture(events);
  assert.equal(picture.items.length, 1);
  assert.deepEqual([...picture.turtles.keys()], [0]);
});

test('the Python view shows name = value beside the lines that set a name', () => {
  const code = 'size = 10\nfor i in range(3):\n    size += 5\ndef grow(n, m):\n    return n\nmarks.append(4)\nif size == 3:\n    pass\n';
  assert.deepEqual([...assignedNames(code)], [[1, ['size']], [2, ['i']], [3, ['size']], [4, ['n', 'm']], [6, ['marks']]]);
  const notes = lineNotes(code, {globals: {size: v('15'), i: v('1'), marks: v('[4]', 'l', 1)}, locals: null});
  assert.deepEqual(notes, {1: 'size = 15', 2: 'i = 1', 3: 'size = 15', 6: 'marks = [4]'});
});

test('the debugger texts exist in three languages', () => {
  for (const key of ['debug', 'stepNext', 'stepBack', 'stepFirst', 'stepPlay', 'stepPause', 'runToHere', 'stepExit', 'variablesTitle', 'stepLimit', 'notReached', 'insideFunction'])
    assert.equal(PYB_TEXT[key]?.length, 3, key);
  assert.match(t('hi', 'stepOf', {n: 3, total: 9}), /3/);
  assert.match(t('hg', 'stepLimit', {n: STEP_LIMIT}), /2000/);
});

test('a real loop: one step per line, the loop variable and the total as they change', needsPython, async () => {
  const code = 'total = 0\nfor n in [4, 5, 6]:\n    total = total + n\nprint(total)\n';
  const result = await run(code, {trace: true});
  assert.equal(result.error, null);
  assert.equal(result.limited, false);
  const steps = buildSteps(result.events);
  // line 1, then (for, body) × 3, the for line once more to finish, print, end
  assert.deepEqual(steps.map(s => s.line), [1, 2, 3, 2, 3, 2, 3, 2, 4, null]);
  assert.deepEqual(steps.map(s => s.globals.total?.[0] ?? '-'), ['-', '0', '0', '4', '4', '9', '9', '15', '15', '15']);
  assert.deepEqual(steps.map(s => s.globals.n?.[0] ?? '-'), ['-', '-', '4', '4', '5', '5', '6', '6', '6', '6']);
  assert.deepEqual(outputUpTo(result.events, steps.at(-1).index).map(o => o.text).join(''), '15\n');
});

test('a real function: its own names inside, its value given back, depth', needsPython, async () => {
  const code = 'def square(x):\n    y = x * x\n    return y\n\nside = 7\narea = square(side)\nprint(area)\n';
  const steps = buildSteps((await run(code, {trace: true})).events);
  const inside = steps.find(s => s.func === 'square' && s.line === 3);
  assert.ok(inside, steps.map(s => `${s.func}:${s.line}`).join(' '));
  assert.deepEqual(inside.locals, {x: ['7', 'n', 0], y: ['49', 'n', 0]});
  assert.equal(inside.depth, 2);
  assert.equal(inside.globals.side[0], '7');
  // the value given back is shown on the step right after the call (line 7), and only there
  const back = steps[steps.findIndex(s => s === inside) + 1];
  assert.equal(back.line, 7);
  assert.deepEqual(back.returned, {name: 'square', value: ['49', 'n', 0]});
  assert.equal(steps.filter(s => s.returned).length, 1);
  assert.equal(steps.at(-1).globals.area[0], '49');
  assert.equal(steps.at(-1).globals.square, undefined, 'functions are not shown as variables');
});

test('real lists are shown short, with their length; text and True / False keep their kind', needsPython, async () => {
  const code = "marks = list(range(1, 21))\nname = 'Asha Kumari from Jabalpur district'\nok = len(marks) > 10\nempty = None\n";
  const end = buildSteps((await run(code, {trace: true})).events).at(-1);
  assert.deepEqual(end.globals.marks, ['[1, 2, 3, 4, 5, 6, …]', 'l', 20]);
  assert.equal(end.globals.name[1], 's');
  assert.ok(end.globals.name[0].length <= 26 && end.globals.name[0].includes('…'), end.globals.name[0]);
  assert.deepEqual(end.globals.ok, ['True', 'b', 0]);
  assert.deepEqual(end.globals.empty, ['None', 'z', 0]);
});

test('a real drawing: drawing steps sit between the line steps, and input() answers are used', needsPython, async () => {
  const code = "import turtle\nname = input('Name? ')\nfor count in range(4):\n    turtle.forward(50)\n    turtle.left(90)\nturtle.write(name)\n";
  const result = await run(code, {trace: true, input: 'Ravi\n'});
  assert.equal(result.error, null);
  const steps = buildSteps(result.events);
  const firstForward = steps.findIndex(s => s.line === 4);
  const second = steps.findIndex((s, i) => i > firstForward && s.line === 5);
  const between = result.events.slice(steps[firstForward].index, steps[second].index).filter(e => e[0] === 'M');
  assert.equal(between.length, 1, 'one move between "forward" and "left"');
  assert.equal(steps.at(-1).globals.name[0], "'Ravi'");
  assert.equal(finalPicture(result.events).items.filter(i => i.k === 'line').length, 4);
});

test('an error: the steps stop at the line that went wrong', needsPython, async () => {
  const result = await run('a = 5\nb = 0\nc = a / b\nprint(c)\n', {trace: true});
  assert.equal(result.error.kind, 'ZeroDivisionError');
  const steps = buildSteps(result.events);
  assert.deepEqual(steps.map(s => s.line), [1, 2, 3, null]);
});

test('the step limit stops a loop that never ends, and the next run is normal again', needsPython, async () => {
  const started = Date.now();
  const result = await run('n = 0\nwhile True:\n    n = n + 1\n', {trace: true, limit: 500});
  assert.equal(result.limited, true);
  assert.equal(result.error, null);
  const steps = buildSteps(result.events);
  assert.ok(steps.length <= 502, `${steps.length} steps`);
  assert.ok(Date.now() - started < 15000, 'stopped quickly');
  // a program with `except Exception` cannot hide the limit
  const sneaky = await run('while True:\n    try:\n        x = 1\n    except Exception:\n        pass\n', {trace: true, limit: 300});
  assert.equal(sneaky.limited, true);
  // the recorder is off again: a normal run has no step events
  const normal = await run('x = 1\nprint(x)\n');
  assert.equal(normal.events.filter(e => ['L', 'R', 'E'].includes(e[0])).length, 0);
  assert.equal(normal.limited, false);
});
