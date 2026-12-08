// Every KG lesson's checker against our own (right) solution, a partly right one and a wrong one, plus the other
// promises of the course: the solution can be built from the lesson's own picture blocks, no reading is needed for
// numbers before Unit 5, hints lead to the solution, and the starter blocks never pass on their own.
import test from 'node:test';
import assert from 'node:assert/strict';
import {LESSONS, UNITS, freePalette} from './lessons.js';
import {checkLesson, nextHint, solutionProgram, starterProgram, simulate, KG_BLOCKS, blockValue, countBlocks, normalizeProgram} from './engine.js';
import {PLANS, planFor} from './plans.js';

const program = (lesson, blocks) => ({scripts: lesson.strips.map((s, i) => ({blocks: blocks[i] || []}))});
const run = (lesson, x) => lesson.kind === 'tap' ? checkLesson(lesson, {scripts: []}, x) : checkLesson(lesson, program(lesson, x));
const rows = [];

test('the course has a warm-up and at least 72 lessons in picture units (Build 18: 32 more, Unit 8 "find and fix")', () => {
  const lessons = LESSONS.filter((l) => l.unit !== 'w');
  assert.ok(lessons.length >= 72, `${lessons.length} lessons`);
  assert.equal(UNITS.length, 9);
  // a sensible curve: the new lessons come after a unit's first six, Unit 8 lessons start from blocks that need fixing
  for (const l of LESSONS.filter((x) => x.unit === 'u8')) assert.ok(l.starter, `${l.id} starts from a program to fix`);
  const at = (id) => LESSONS.findIndex((l) => l.id === id);
  for (const u of ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7']) assert.ok(at(`${u}-7`) < 0 || at(`${u}-7`) > at(`${u}-6`), u);
  assert.ok(LESSONS.filter((l) => l.unit === 'w').length >= 2);
  for (const u of UNITS) assert.ok(LESSONS.some((l) => l.unit === u.id), u.id);
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
});

for (const lesson of LESSONS) {
  test(`${lesson.id}: right, partly right and wrong solutions`, () => {
    const right = lesson.kind === 'tap' ? checkLesson(lesson, {scripts: []}) : checkLesson(lesson, solutionProgram(lesson));
    assert.equal(right.pass, true, 'our solution passes');
    assert.equal(right.stars, 3, 'our solution earns 3 stars');
    const partial = run(lesson, lesson.check.partial);
    assert.equal(partial.pass, false, 'partly right does not pass');
    assert.ok(partial.progress > 0 && partial.progress < 1, `partly right shows progress (${partial.progress})`);
    const wrong = run(lesson, lesson.check.wrong);
    assert.equal(wrong.pass, false, 'wrong does not pass');
    assert.equal(wrong.stars, 0);
    assert.ok(wrong.progress < 1);
    if (lesson.check.also) { const also = run(lesson, lesson.check.also); assert.equal(also.pass, true, 'another right way passes'); assert.ok(also.stars >= 1); }
    if (lesson.check.over) { const over = run(lesson, lesson.check.over); assert.equal(over.pass, false, 'too many does not pass'); }
    rows.push(`${lesson.id.padEnd(5)} right ${right.stars}★ (${right.blocks} blocks)  partly ${Math.round(partial.progress * 100)}%  wrong ${Math.round(wrong.progress * 100)}%${lesson.check.also ? `  other way ${run(lesson, lesson.check.also).stars}★` : ''}`);
  });
  if (lesson.kind === 'tap') continue;
  test(`${lesson.id}: buildable from its picture blocks, hints lead to the solution`, () => {
    const has = (b) => lesson.palette.some((p) => p.type === b.type && (p.choice || null) === (b.choice || null));
    const walk = (list) => { for (const b of list) { assert.ok(has(b), `${b.type} ${b.choice || ''} is in the palette`); if (!lesson.numbers && KG_BLOCKS[b.type].num && b.type !== 'repeat') assert.equal(blockValue(b), 1, 'no numbers before Unit 5'); if (b.children) walk(b.children); } };
    for (const blocks of lesson.solution) walk(blocks);
    assert.equal(nextHint(lesson, solutionProgram(lesson)), null, 'no hint once solved');
    // follow the hints from the starter: they must reach a passing program in a few steps
    let prog = normalizeProgram(lesson, starterProgram(lesson));
    assert.equal(checkLesson(lesson, prog).pass, false, 'the starter alone does not pass');
    for (let i = 0; i < 30; i++) {
      const h = nextHint(lesson, prog); if (!h) break;
      const list = h.inside === null ? prog.scripts[h.strip].blocks : prog.scripts[h.strip].blocks[h.inside].children;
      if (h.action === 'add') list.splice(h.index, 0, JSON.parse(JSON.stringify({...h.block, ...(h.block.children ? {children: []} : {})})));
      else if (h.action === 'remove') list.splice(h.index, 1);
      else list[h.index].value = h.block.value;
    }
    assert.equal(checkLesson(lesson, prog).pass, true, 'following the hint hand solves the lesson');
    assert.ok(countBlocks(prog) <= 12);
  });
}

test('free play offers the lesson blocks and more', () => {
  for (const lesson of LESSONS.filter((l) => l.kind !== 'tap')) {
    const free = freePalette(lesson);
    for (const p of lesson.palette) assert.ok(free.some((f) => f.type === p.type && (f.choice || null) === (p.choice || null)), `${lesson.id} free play has ${p.type}`);
    assert.ok(free.length > lesson.palette.length && free.length <= 14, `${lesson.id} free play has more blocks (${free.length})`);
  }
});

test('the engine refuses unknown blocks and stops runaway programs', () => {
  const l = LESSONS.find((x) => x.id === 'u1-1');
  assert.throws(() => checkLesson(l, {scripts: [{blocks: [{type: 'fly'}]}]}));
  assert.throws(() => checkLesson(l, {scripts: [{blocks: Array.from({length: 30}, () => ({type: 'hop'}))}]}));
  const msg = LESSONS.find((x) => x.id === 'u6-5');
  const loop = {scripts: [{blocks: [{type: 'message', choice: 'orange'}]}, {blocks: [{type: 'message', choice: 'orange'}]}]};
  const {trace} = simulate(msg, loop);
  assert.ok(trace.runs.length < 10, 'a message that sends itself stops');
});

test('every lesson has a lesson plan in English, Hindi and Hinglish', () => {
  for (const lesson of LESSONS) for (const lang of ['en', 'hi', 'hg']) {
    const p = planFor(lesson.id, lang);
    for (const k of ['title', 'goal', 'activity', 'unplugged', 'say']) assert.ok(p[k] && p[k].length > (k === 'title' ? 3 : 8), `${lesson.id} ${lang} ${k}`);
    if (lang === 'hi') assert.match(p.goal + p.activity, /[ऀ-ॿ]/, `${lesson.id} Hindi is in Devanagari`);
  }
  assert.equal(Object.keys(PLANS).length, LESSONS.length);
});

test.after(() => { if (process.env.KG_TABLE) console.log('\n' + rows.join('\n')); });
