import test from 'node:test';
import assert from 'node:assert/strict';
import {comparePictures, rasterize, usesIdea, stripComments, codeLines, checkRules, evaluate} from './check.js';
import {TurtleMachine, finalPicture} from './machine.js';
import {createProgressStore, normalizeProgress, PROGRESS_KEY, totals} from './progress.js';
import {describeError, errorHelp} from './errors.js';
import {TurtleRunner} from './runner.js';
import {t} from './i18n.js';
import {tidyGlobalLines, pythonString} from './blocks.js';

// Helpers that write drawing steps the way turtle.py records them.
const square = (size, turn = 90, start = [0, 0]) => {
  const events = [['N', 0, 1, 1]];
  let [x, y] = start, heading = 0;
  if (start[0] || start[1]) events.push(['P', 0, 0, 1], ['M', 0, x, y, 1], ['P', 0, 1, 1]);
  for (let i = 0; i < 4; i++) {
    x += size * Math.cos(heading * Math.PI / 180); y += size * Math.sin(heading * Math.PI / 180);
    events.push(['M', 0, Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000, 2], ['T', 0, turn, 0, 3]);
    heading += turn;
  }
  return events;
};
const items = events => finalPicture(events).items;

test('the same square drawn left, right or elsewhere matches; a different size does not', () => {
  const target = items(square(100));
  assert.equal(comparePictures(items(square(100)), target).pass, true);
  assert.equal(comparePictures(items(square(100, -90)), target).pass, true, 'clockwise square is the same picture moved');
  assert.equal(comparePictures(items(square(100, 90, [-150, 40])), target).pass, true, 'position does not matter by default');
  assert.equal(comparePictures(items(square(100, 90, [-150, 40])), target, {position: true}).pass, false);
  assert.equal(comparePictures(items(square(130)), target).pass, false);
  assert.equal(comparePictures(items(square(100).slice(0, 5)), target).pass, false, 'two sides are not a square');
});

test('mirror images count only when flips are allowed', () => {
  const triangle = turn => {const out = [['N', 0, 1, 1]]; let x = 0, y = 0, h = 0; for (let i = 0; i < 3; i++) {x += 120 * Math.cos(h * Math.PI / 180); y += 120 * Math.sin(h * Math.PI / 180); out.push(['M', 0, x, y, 2], ['T', 0, turn, 0, 3]); h += turn;} return out;};
  const target = items(triangle(120));
  assert.equal(comparePictures(items(triangle(-120)), target).pass, false);
  assert.equal(comparePictures(items(triangle(-120)), target, {flips: true}).pass, true);
});

test('colours: a big filled area does not hide missing small details', () => {
  const face = [['N', 0, 1, 1], ['F', 0, '#ffff00', 1], ['BF', 0, 1], ...Array.from({length: 36}, (_, i) => ['M', 0, 100 * Math.cos(i * Math.PI / 18), 100 * Math.sin(i * Math.PI / 18), 2]), ['EF', 0, 3]];
  const eyes = [['D', 0, -35, 30, 25, '#000000', 4], ['D', 0, 35, 30, 25, '#000000', 5]];
  const target = items([...face, ...eyes]);
  assert.equal(comparePictures(items(face), target, {colours: true}).pass, false);
  assert.equal(comparePictures(items([...face, ...eyes]), target, {colours: true}).pass, true);
  const wrongEyes = eyes.map(event => event.map(value => value === '#000000' ? '#ff0000' : value));
  const result = comparePictures(items([...face, ...wrongEyes]), target, {colours: true});
  assert.equal(result.pass, false);
  assert.equal(result.colourOk, false);
});

test('fills use the non-zero rule and lines drawn during a fill stay on top', () => {
  const machine = new TurtleMachine();
  for (const event of [['N', 0, 1, 1], ['BF', 0, 1], ['M', 0, 50, 0, 2], ['M', 0, 50, 50, 2], ['M', 0, 0, 50, 2], ['M', 0, 0, 0, 2], ['EF', 0, 3]]) machine.apply(event);
  assert.equal(machine.items[0].k, 'fill');
  assert.equal(machine.items.filter(item => item.k === 'line').length, 4);
  const grid = rasterize(machine.items);
  assert.ok(grid.filter(Boolean).length > 150);
});

test('clear removes only that turtle\'s drawing; output is recorded with its line', () => {
  const machine = finalPicture([['N', 0, 1, 1], ['N', 1, 1, 1], ['M', 0, 10, 0, 2], ['M', 1, 0, 10, 3], ['CL', 0, 4], ['O', 0, 'hi\n', 5]]);
  assert.deepEqual(machine.items.map(item => item.t), [1]);
  assert.deepEqual(machine.output, [{stream: 'out', text: 'hi\n', line: 5}]);
});

test('ideas are found in Python text, ignoring comments but not colour strings', () => {
  assert.equal(usesIdea('for i in range(4):\n    pass', 'loop'), true);
  assert.equal(usesIdea('# for i in range(4):', 'loop'), false);
  assert.equal(usesIdea('for a in range(2):\n    for b in range(3):\n        pass', 'nested'), true);
  assert.equal(usesIdea('for a in range(2):\n    pass\nfor b in range(3):\n    pass', 'nested'), false);
  assert.equal(usesIdea('def star():\n    pass\nstar()', 'function'), true);
  assert.equal(usesIdea('def star():\n    pass', 'function'), false, 'a function must also be called');
  assert.equal(usesIdea("c = ['red', '#4b0082']", 'list'), true);
  assert.equal(stripComments("x = '#ff9933'  # saffron"), "x = '#ff9933'  ");
  assert.equal(codeLines('import turtle\n\nturtle.forward(10)  # go\n# note\nturtle.done()\n'), 1);
});

test('rule checks count dots, colours and spread for open activities', () => {
  const events = [['N', 0, 1, 1], ...Array.from({length: 12}, (_, i) => ['D', 0, i * 40 - 220, (i % 3) * 120 - 120, 20, ['#ff0000', '#00ff00', '#0000ff'][i % 3], 2])];
  const machine = finalPicture(events);
  assert.equal(checkRules({minDots: 10, minColours: 3, spread: 200, uses: ['random']}, machine, 'random.randint(1, 2)').pass, true);
  const failing = checkRules({minDots: 20, uses: ['random']}, machine, 'x = 1');
  assert.equal(failing.pass, false);
  assert.deepEqual(failing.results.map(result => result.ok), [false, false]);
});

test('stars: picture, key idea and neat code', () => {
  const activity = {idea: 'loop', check: {flips: true}};
  const target = square(100);
  assert.equal(evaluate({activity, events: target, targetEvents: target, code: 'for i in range(4):\n  pass', size: 3, solutionSize: 3}).stars, 3);
  assert.equal(evaluate({activity, events: target, targetEvents: target, code: 'x', size: 8, solutionSize: 3}).stars, 1);
  assert.equal(evaluate({activity, events: target, targetEvents: target, code: 'for i in range(4):\n  pass', size: 9, solutionSize: 3}).stars, 2);
  assert.equal(evaluate({activity, events: target, targetEvents: target, code: 'for i in range(4):\n  pass', size: 3, solutionSize: 3, usedSolution: true}).stars, 1);
  assert.equal(evaluate({activity, events: square(60), targetEvents: target, code: 'for', size: 3, solutionSize: 3}).stars, 0);
});

test('Python errors point to the student\'s own line with a friendly hint', () => {
  const traceback = 'Traceback (most recent call last):\n  File "/lib/python314.zip/_pyodide/_base.py", line 619, in eval_code_async\n    await CodeRunner(\n  File "my_drawing.py", line 3, in <module>\n    turtle.pencolor("blu")\n  File "/duetblox/turtle.py", line 144, in _colour\n    raise TurtleGraphicsError(\'bad color string: %s\' % spec)\nturtle.TurtleGraphicsError: bad color string: blu';
  const error = describeError(traceback);
  assert.equal(error.line, 3);
  assert.equal(error.kind, 'TurtleGraphicsError');
  assert.equal(error.message, 'TurtleGraphicsError: bad color string: blu');
  assert.match(error.detail, /line 3/);
  assert.doesNotMatch(error.detail, /_base\.py|duetblox\/turtle/);
  for (const locale of ['en', 'hi', 'hg']) assert.ok(errorHelp('NameError', locale).length > 10);
});

test('progress keeps stars and work per activity and survives bad data', () => {
  const data = new Map();
  const storage = {getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value)};
  const known = new Set(['a', 'b']);
  const store = createProgressStore(storage, known);
  store.setCurrent('a');
  store.saveWork('a', {mode: 'text', text: 'print(1)'});
  store.recordResult('a', 2);
  store.recordResult('a', 1);
  store.useHint('a');
  const reloaded = createProgressStore(storage, known).snapshot().progress;
  assert.equal(reloaded.current, 'a');
  assert.deepEqual(reloaded.activities.a, {stars: 2, hints: 1, mode: 'text', text: 'print(1)'});
  assert.deepEqual(totals(reloaded, [{id: 'a'}, {id: 'b'}]), {done: 1, stars: 2, total: 2, maxStars: 6});
  assert.deepEqual(normalizeProgress({version: 1, current: 'zzz', speed: 99, activities: {zzz: {stars: 3}, a: {stars: 9, text: 5}}}, known).activities, {a: {stars: 3, hints: 0}});
  data.set(PROGRESS_KEY, '{not json');
  assert.equal(createProgressStore(storage, known).snapshot().storageError, true);
});

test('runner queues runs, stops and times out without stale results', async () => {
  const workers = [];
  const runner = new TurtleRunner({runTimeout: 30, workerFactory: () => {
    const worker = {sent: [], terminated: false, postMessage(message) {this.sent.push(message);}, terminate() {this.terminated = true;}, reply(type, extra = {}) {this.onmessage({data: {id: this.sent.at(-1).id, type, ...extra}});}};
    workers.push(worker);
    return worker;
  }});
  const loaded = runner.load();
  workers[0].reply('ready');
  await loaded;
  const first = runner.run('print(1)');
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(workers[0].sent.at(-1).type, 'run');
  workers[0].reply('result', {events: [], error: null, elapsed: 1});
  assert.deepEqual((await first).events, []);
  const second = runner.run('while True: pass');
  await new Promise(resolve => setTimeout(resolve, 0));
  runner.stop();
  await assert.rejects(second, error => error.reason === 'stopped');
  assert.equal(workers[0].terminated, true);
  const third = runner.run('x');
  await new Promise(resolve => setTimeout(resolve, 0));
  workers[1].reply('ready');
  await new Promise(resolve => setTimeout(resolve, 0));
  await assert.rejects(third, error => error.reason === 'timeout');
  runner.dispose();
});

test('generated Python helpers keep globals tidy and quote text safely', () => {
  const lines = ['def grow(size):', '    global n, colour', '    n = n + 1', '    turtle.forward(size)', '', 'n = 0'];
  assert.deepEqual(tidyGlobalLines(lines), ['def grow(size):', '    global n', '    n = n + 1', '    turtle.forward(size)', '', 'n = 0']);
  assert.deepEqual(tidyGlobalLines(['def f():', '    global a', '    print(a)']), ['def f():', null, '    print(a)']);
  assert.equal(pythonString("it's\n"), "'it\\'s\\n'");
});

test('interface text exists in all three languages', () => {
  for (const key of ['run', 'stop', 'notYet', 'missing', 'toBlocksSome', 'rule_minDots']) {   // Build 21: toBlocksConfirm became toBlocksSome
    const values = ['en', 'hi', 'hg'].map(locale => t(locale, key, {value: 1, need: 2}));
    assert.equal(new Set(values).size >= 2 || key === 'rule_minDots', true, key);
    for (const value of values) assert.ok(value && !value.includes('{value}'), key);
  }
});

// --- Fixes from the Google AI Studio review of Build 3 ---------------------------

test('network lock cannot be undone by deleting fetch or calling the prototype copy', async () => {
  const realFetch = async () => 'network';
  const proto = {fetch: realFetch, importScripts() {return 'loaded';}};
  const scope = Object.create(proto);
  scope.fetch = realFetch; scope.XMLHttpRequest = function XHR() {}; scope.navigator = Object.create({sendBeacon: () => true});
  const {lockNetwork} = await import('./network-lock.js');
  lockNetwork(() => {throw new Error('blocked');}, scope);
  await assert.rejects(scope.fetch('x'), /blocked/);
  assert.throws(() => {delete scope.fetch;}, TypeError); // strict mode: a locked property cannot be deleted
  await assert.rejects(Object.getPrototypeOf(scope).fetch.call(scope, 'x'), /blocked/);
  assert.throws(() => Object.getPrototypeOf(scope).importScripts('x'), /blocked/);
  assert.throws(() => new scope.XMLHttpRequest(), /blocked/);
  assert.equal(scope.navigator.sendBeacon('x', 'y'), false);
});

test('nested-loop idea: an ended loop does not count as outer; loops in called functions do', async () => {
  const {hasNestedLoop} = await import('./check.js');
  assert.equal(usesIdea('for i in range(4):\n    for j in range(3):\n        t.forward(5)', 'nested'), true);
  assert.equal(usesIdea('for i in range(4):\n    t.forward(5)\nif x > 0:\n    for j in range(4):\n        t.left(90)', 'nested'), false);
  assert.equal(hasNestedLoop('def sq():\n    for i in range(4):\n        t.forward(5)\nfor k in range(6):\n    sq()'), true);
  assert.equal(hasNestedLoop('def sq():\n    for i in range(4):\n        t.forward(5)\nsq()\nfor k in range(6):\n    t.left(60)'), false);
  assert.equal(hasNestedLoop('def sq():\n    for i in range(4):\n        t.forward(5)\nfor k in range(6): sq()'), true, 'single-line loop body');
  assert.equal(hasNestedLoop('def sq():\n    for i in range(4):\n        t.forward(5)\ndef flower():\n    sq()\n    t.left(30)\nfor k in range(6):\n    flower()'), true, 'loop reached through another function');
});

test('a target that only writes text is marked by the text alone', () => {
  const textEvent = text => [['N', 0, 1, 1], ['X', 0, 0, 0, text, 'left', 12, 'normal', '#000000', 2]];
  const target = textEvent('Hello');
  const activity = {check: {}, idea: null};
  assert.ok(finalPicture(target).items.some(item => item.k === 'text'));
  assert.equal(evaluate({activity, events: textEvent('Hello'), targetEvents: target, code: 't.write("Hello")', size: 1, solutionSize: 1}).picture.pass, true);
  assert.equal(evaluate({activity, events: textEvent('Bye'), targetEvents: target, code: 't.write("Bye")', size: 1, solutionSize: 1}).picture.pass, false);
});

test('clearing one turtle keeps another turtle\'s open fill in the right place', () => {
  const machine = finalPicture([['N', 0, 1, 1], ['N', 1, 1, 1], ['M', 0, 10, 0, 2], ['BF', 1, 3], ['M', 1, 0, 10, 4], ['M', 1, 10, 10, 5],
    ['CL', 0, 6], ['M', 1, 0, 0, 7], ['EF', 1, 8]]);
  const kinds = machine.items.map(item => item.k);
  assert.equal(kinds[0], 'fill');
  assert.ok(machine.items.every(item => item.t === 1));
});

test('error detail keeps the student line even when it is indented inside a loop', () => {
  const trace = 'Traceback (most recent call last):\n  File "my_drawing.py", line 3, in <module>\n        t.forwrd(10)\nAttributeError: \'Turtle\' object has no attribute \'forwrd\'';
  assert.match(describeError(trace).detail, /t\.forwrd\(10\)/);
});

test('runner: Stop works while Python is loading, and a failed start is tried again', async () => {
  const workers = [];
  const runner = new TurtleRunner({workerFactory: () => {
    const worker = {sent: [], terminated: false, postMessage(message) {this.sent.push(message);}, terminate() {this.terminated = true;}, reply(type, extra = {}) {this.onmessage({data: {id: this.sent.at(-1).id, type, ...extra}});}};
    workers.push(worker);
    return worker;
  }});
  const waiting = runner.run('print(1)');
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(runner.state, 'loading');
  runner.stop();
  await assert.rejects(waiting, error => error.reason === 'stopped');
  workers[0].reply('ready');
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(workers[0].sent.filter(message => message.type === 'run').length, 0, 'a stopped run is never sent');
  runner.dispose();

  const second = [];
  const retry = new TurtleRunner({workerFactory: () => {
    const worker = {sent: [], postMessage(message) {this.sent.push(message);}, terminate() {}, reply(type, extra = {}) {this.onmessage({data: {id: this.sent.at(-1).id, type, ...extra}});}};
    second.push(worker);
    return worker;
  }});
  const first = retry.load();
  second[0].reply('failed', {message: 'offline pack missing'});
  await assert.rejects(first);
  const again = retry.load();
  assert.equal(second.length, 2, 'a new worker is started after a failed load');
  second[1].reply('ready');
  await again;
  retry.dispose();
});
