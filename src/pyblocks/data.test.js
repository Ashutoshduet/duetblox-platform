// Build 21 – Level 12 "Data and AI" (node --test): every new activity is checked right, partly right and wrong.
// Right = our solution (3 stars). Partly = the solution with one small mistake (a spacing, a rule, a print): the
// check must say "not yet". Wrong = the starter. Needs the pinned Python runtime (npm run offline:download).
import test from 'node:test';
import assert from 'node:assert/strict';
import {ACTIVITIES, LEVELS, CT_TAGS, text} from './activities.js';
import {evaluate, codeLines, printedNumbers, numbersMatch} from './check.js';
import {finalPicture} from './machine.js';
import {setup, generate, loadPython, runtimeAvailable} from './headless.js';

setup('en');
const hasRuntime = await runtimeAvailable();
const run = hasRuntime ? await loadPython() : null;
const needsPython = {skip: hasRuntime ? false : 'Pyodide runtime not restored (run npm run offline:download)'};
const DATA = ACTIVITIES.filter(activity => activity.level === 12);

// One small mistake in each solution: [text in the solution's Python, what it becomes]
const PARTLY = {
  'rain-chart': ['x = x + 80', 'x = x + 60'],
  'top-seller': ["print('Most mangoes: ' + str(top))", "print('Most mangoes')"],
  'sleep-survey': ['avg = total / len(sleep)', 'avg = total / 10'],
  'fruit-votes': ['guava = guava + 1', 'pass'],
  'day-pie': ['h * 15', 'h * 14'],
  'mango-sorter': ['touch[i] >= 6', 'touch[i] >= 3'],
  'rain-predictor': ['limit = 72', 'limit = 60'],
  'fair-data': ["    examples.append('apple')\n", ''],
  'harvest-trend': ["print('Years with a bigger harvest: ' + str(ups))", "print('done')"],
  'study-line': ['slope = 7', 'slope = 5'],
  'pixel-heart': ["== '1'", "== '0'"],
  'nearest-club': ['d < bestd', 'd > bestd'],
  'clean-sensor': ['t <= 50', 't <= 1000']
};

test('Level 12 "Data and AI": 13 activities for Classes 6–8, CBSE AI tags, our own words in three languages', () => {
  assert.equal(DATA.length, 13);
  assert.deepEqual(text(LEVELS.find(level => level.id === 12).title, 'en'), 'Data and AI');
  for (const activity of DATA) {
    const [classes, strands] = CT_TAGS[activity.id];
    assert.match(classes, /^[678](-[678])?$/, `${activity.id} is for Classes 6–8`);
    assert.match(strands, /\bai[678]-[1-4]\b/, `${activity.id} has a CBSE AI unit`);
    assert.ok(activity.check.colours, `${activity.id} checks colours`);
    assert.ok(PARTLY[activity.id], `${activity.id} has a partly-right case below`);
    // no other programme's phrases (the originality guard checks the whole app as well)
    const words = JSON.stringify([activity.title, activity.goal, activity.explain, activity.hints]);
    assert.doesNotMatch(words, /block-based python programming|block-to-text conversion|graphical python activities|ai connect/i);
  }
});

test('printed numbers: only the numbers count, in any words', () => {
  const machine = finalPicture([['O', 0, 'Average sleep: 8.0\n', 3], ['O', 1, 'Note: 99\n', 4]]);
  assert.deepEqual(printedNumbers(machine), [8]);
  assert.equal(numbersMatch([8, 3], [8]), true);
  assert.equal(numbersMatch([8.004], [8]), true, 'rounded to 2 places');
  assert.equal(numbersMatch([7.9], [8]), false);
  assert.equal(numbersMatch([8], [8, 8]), false, 'printed twice in the target, twice needed');
  assert.deepEqual(printedNumbers(finalPicture([['O', 0, 'औसत नींद: 8.0\n', 3]])), [8]);
});

test('each Data and AI activity: right gives 3 stars, partly right and wrong are "not yet"', needsPython, async () => {
  for (const activity of DATA) {
    const solution = generate(activity.solution), starter = generate(activity.starter);
    const target = await run(solution.code, {seed: 7});
    assert.equal(target.error, null, `${activity.id}: ${target.error?.message}`);
    const check = async (code, size) => {
      const result = await run(code, {seed: 7});
      assert.equal(result.error, null, `${activity.id}: ${result.error?.message}\n${code}`);
      return evaluate({activity, events: result.events, targetEvents: target.events, code, size, solutionSize: solution.blocks});
    };
    const right = await check(solution.code, solution.blocks);
    assert.equal(right.pass, true, `${activity.id} right`);
    assert.equal(right.stars, 3, `${activity.id} right: 3 stars`);
    const [from, to] = PARTLY[activity.id];
    assert.ok(solution.code.includes(from), `${activity.id}: "${from}" is in\n${solution.code}`);
    const partly = await check(solution.code.replace(from, to), solution.blocks);
    assert.equal(partly.pass, false, `${activity.id} partly right must not pass`);
    assert.equal(partly.stars, 0);
    const wrong = await check(starter.code, starter.blocks);
    assert.equal(wrong.pass, false, `${activity.id} starter must not pass`);
    // typed as text, the solution earns 3 stars too
    const typed = evaluate({activity, events: (await run(solution.code, {seed: 7})).events, targetEvents: target.events, code: solution.code, size: codeLines(solution.code), solutionSize: codeLines(solution.code), mode: 'text'});
    assert.equal(typed.stars, 3, `${activity.id} as text`);
    if (activity.check.numbers) assert.ok(printedNumbers(finalPicture(target.events)).length > 0, `${activity.id} prints a number`);
  }
});
