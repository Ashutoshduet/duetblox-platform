// Build 18: two children, one board – who starts where, whose turn it is, own stars, and the turn's voice line.
import test from 'node:test';
import assert from 'node:assert/strict';
import {firstLessonFor, startRound, nextTurn, turnLine} from './turns.js';
import {LESSONS} from './lessons.js';
import {createKGStore} from './store.js';

test('a new pair starts at the first lesson; a pair with progress at the first lesson open for both that one has not done', () => {
  assert.equal(firstLessonFor(LESSONS, {stars: {}}, {stars: {}}), 'w1');
  assert.equal(firstLessonFor(LESSONS, {stars: {w1: 3, w2: 3}}, {stars: {w1: 2}}), 'w2');
  assert.equal(firstLessonFor(LESSONS, {stars: {w1: 3}}, {stars: {w1: 3}}), 'w2');
});

test('turns: each child plays the same lesson in turn; then the next lesson starts with the other child', () => {
  let r = startRound('w1', 0);
  assert.equal(r.turn, 0);
  r = nextTurn(r, LESSONS, true); assert.deepEqual([r.lessonId, r.turn], ['w1', 1], 'A passed: B plays w1');
  r = nextTurn(r, LESSONS, true); assert.deepEqual([r.lessonId, r.turn, r.first], ['w2', 1, 1], 'both passed: w2, B starts');
  r = nextTurn(r, LESSONS, false); assert.deepEqual([r.lessonId, r.turn], ['w2', 0], 'B gave the turn away: A plays w2');
  r = nextTurn(r, LESSONS, true); assert.deepEqual([r.lessonId, r.turn], ['w2', 1], 'A passed, B has not played w2 yet');
  r = nextTurn(r, LESSONS, true); assert.deepEqual([r.lessonId, r.turn], ['w3', 0]);
  const last = nextTurn(nextTurn(startRound(LESSONS[LESSONS.length - 1].id, 0), LESSONS, true), LESSONS, true);
  assert.equal(last.done, true, 'after the last lesson the turns end');
});

test('each child keeps their own stars on the shared board', () => {
  const m = new Map(), s = createKGStore({getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v))});
  const a = s.addProfile('lion', 0), b = s.addProfile('cat', 3);
  s.record(a, 'w1', 3); s.record(b, 'w1', 2);
  assert.equal(s.snapshot().profiles[a].stars.w1, 3); assert.equal(s.snapshot().profiles[b].stars.w1, 2);
});

test('the voice names the animal whose turn it is, or the colour when both chose the same animal', () => {
  const profiles = {'lion-0': {animal: 'lion', color: 0}, 'cat-3': {animal: 'cat', color: 3}, 'lion-4': {animal: 'lion', color: 4}};
  assert.equal(turnLine(['lion-0', 'cat-3'], profiles, 1), 'p.turn.cat');
  assert.equal(turnLine(['lion-0', 'lion-4'], profiles, 1), 'p.col.4');
  assert.equal(turnLine(['lion-0', 'lion-4'], profiles, 0), 'p.col.0');
});
