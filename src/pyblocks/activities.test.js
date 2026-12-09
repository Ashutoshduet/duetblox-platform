// Checks every activity with the real Blockly Python generator and, when the
// pinned Pyodide runtime is present (npm run offline:download), real Python.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ACTIVITIES, LEVELS, FREE_PLAY} from './activities.js';
import {evaluate, codeLines} from './check.js';
import {setup, generate, loadPython, runtimeAvailable} from './headless.js';
import {LOCALES, BLOCK_JSON, messages} from './blocks.js';

setup('en');
const hasRuntime = await runtimeAvailable();
const run = hasRuntime ? await loadPython() : null;
const needsPython = {skip: hasRuntime ? false : 'Pyodide runtime not restored (run npm run offline:download)'};

// Build 11: we say the true count everywhere (the home page banner) – change that text if this changes.
// Build 21: 64 drawing activities in 11 levels + 13 Data and AI activities (Level 12) = 77 in 12 levels.
test('there are 77 activities in 12 levels with unique ids, valid levels and full text in three languages', () => {
  assert.equal(ACTIVITIES.length, 77, `${ACTIVITIES.length} activities`);
  assert.equal(LEVELS.length, 12, `${LEVELS.length} levels`);
  assert.equal(new Set(ACTIVITIES.map(activity => activity.id)).size, ACTIVITIES.length);
  const levels = new Set(LEVELS.map(level => level.id));
  for (const activity of [...ACTIVITIES, FREE_PLAY]) {
    if (activity !== FREE_PLAY) {
      assert.ok(levels.has(activity.level), activity.id);
      assert.ok(activity.hints.length >= 1 && activity.hints.length <= 3, `${activity.id} hints`);
      assert.ok(activity.check, activity.id);
    }
    for (const field of ['title', 'goal', 'explain']) for (const locale of LOCALES) assert.ok(activity[field][locale]?.trim(), `${activity.id} ${field} ${locale}`);
    for (const hint of activity.hints) for (const locale of LOCALES) assert.ok(hint[locale]?.trim(), `${activity.id} hint ${locale}`);
    assert.match(activity.title.hi + activity.goal.hi, /[ऀ-ॿ]/, `${activity.id} Hindi uses Devanagari`);
  }
  for (const level of LEVELS) assert.ok(ACTIVITIES.some(activity => activity.level === level.id), `level ${level.id} has activities`);
  for (const locale of LOCALES) assert.equal(new Set(ACTIVITIES.map(activity => activity.title[locale])).size, ACTIVITIES.length, `${locale} titles are unique`);
});

test('every custom block has a message in every language', () => {
  const keys = new Set(BLOCK_JSON.flatMap(block => [block.message0, block.message1, block.tooltip].filter(Boolean)).flatMap(text => [...text.matchAll(/%\{BKY_(\w+)\}/g)].map(match => match[1])));
  for (const locale of LOCALES) {
    const table = messages(locale);
    for (const key of keys) assert.ok(table[key], `${locale} ${key}`);
  }
});

test('starter and solution blocks turn into Python', () => {
  for (const activity of ACTIVITIES) {
    const solution = generate(activity.solution), starter = generate(activity.starter);
    assert.ok(solution.code.includes('turtle.'), activity.id);
    assert.notEqual(solution.code, starter.code, `${activity.id} starter differs from solution`);
    assert.equal(solution.lineBlocks.length, solution.code.split('\n').length + 1, `${activity.id} line map`);
    if (activity.idea === 'loop' || activity.idea === 'nested') assert.match(solution.code, /^\s*(for|while) /m, activity.id);
  }
});

test('each solution passes its own check with three stars and each starter does not', needsPython, async () => {
  for (const activity of ACTIVITIES) {
    const solution = generate(activity.solution), starter = generate(activity.starter);
    const target = await run(solution.code, {input: activity.input || '', seed: 7});
    assert.equal(target.error, null, `${activity.id}: ${target.error?.message}`);
    const again = await run(solution.code, {input: activity.input || ''});
    const verdict = evaluate({activity, events: again.events, targetEvents: target.events, code: solution.code, size: solution.blocks, solutionSize: solution.blocks});
    assert.equal(verdict.pass, true, `${activity.id} solution passes`);
    assert.equal(verdict.stars, 3, `${activity.id} solution earns 3 stars`);
    const textVerdict = evaluate({activity, events: again.events, targetEvents: target.events, code: solution.code, size: codeLines(solution.code), solutionSize: codeLines(solution.code), mode: 'text'});
    assert.equal(textVerdict.stars, 3, `${activity.id} solution typed as text earns 3 stars`);
    const tried = await run(starter.code, {input: activity.input || ''});
    assert.equal(tried.error, null, `${activity.id} starter runs: ${tried.error?.message}`);
    const starterVerdict = evaluate({activity, events: tried.events, targetEvents: target.events, code: starter.code, size: starter.blocks, solutionSize: solution.blocks});
    assert.equal(starterVerdict.pass, false, `${activity.id} starter must not pass`);
  }
});

test('other correct programs pass and near misses do not', needsPython, async () => {
  const byId = id => ACTIVITIES.find(activity => activity.id === id);
  const target = async id => (await run(generate(byId(id).solution).code, {seed: 7})).events;
  const verdict = async (id, code) => evaluate({activity: byId(id), events: (await run(code)).events, targetEvents: await target(id), code, size: 1, solutionSize: 9});
  assert.equal((await verdict('square-loop', 'import turtle\nt = turtle.Turtle()\nfor side in range(4):\n    t.forward(100)\n    t.right(90)\n')).pass, true, 'clockwise square with a Turtle object');
  assert.equal((await verdict('square-loop', 'from turtle import *\nfor side in range(4):\n    fd(130)\n    lt(90)\n')).pass, false, 'square of 130 is not 100');
  assert.equal((await verdict('circle', 'import turtle\nturtle.pencolor("blue")\nturtle.pensize(3)\nfor i in range(72):\n    turtle.forward(6.98)\n    turtle.left(5)\n')).pass, true, 'circle made of small steps');
  assert.equal((await verdict('star', 'import turtle\nfor i in range(5):\n    turtle.forward(200)\n    turtle.left(144)\n')).pass, true, 'star turning left');
  assert.equal((await verdict('octagon', 'import turtle\nturtle.fillcolor("blue")\nturtle.begin_fill()\nfor i in range(8):\n    turtle.forward(60)\n    turtle.left(45)\nturtle.end_fill()\n')).pass, false, 'blue octagon is the wrong colour');
  assert.equal((await verdict('smile', generate(byId('smile').starter).code)).pass, false, 'face without eyes and smile');
});

test('turtle module behaves like standard turtle for common programs', needsPython, async () => {
  const out = await run('import turtle\nturtle.colormode(255)\nturtle.pencolor(255, 0, 0)\nprint(turtle.position(), turtle.heading())\nturtle.left(450)\nprint(round(turtle.heading()))\nname = input("Name? ")\nturtle.write(name)\n', {input: 'Ravi\n'});
  assert.equal(out.error, null);
  const printed = out.events.filter(event => event[0] === 'O').map(event => event[2]).join('');
  assert.match(printed, /\(0\.00,0\.00\) 0\.0\n90\n/);
  assert.ok(out.events.some(event => event[0] === 'X' && event[4] === 'Ravi'));
  assert.ok(out.events.some(event => event[0] === 'C' && event[2] === '#ff0000'));
  const bad = await run('import turtle\nturtle.forward(5)\nturtle.pencolor("blu")\n');
  assert.equal(bad.error.line, 3);
  assert.equal(bad.error.kind, 'TurtleGraphicsError');
  const endless = await run('import turtle\nwhile True:\n    turtle.forward(1)\n');
  assert.match(endless.error.message, /more than 60000 steps/);
  const blocked = await run('import js\nprint(hasattr(js, "fetch"))\n');
  assert.match(blocked.events.filter(event => event[0] === 'O').map(event => event[2]).join(''), /False/);
});
