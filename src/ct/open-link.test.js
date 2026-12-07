// Build 13: an ?open= link from a DUET Sopaan plan opens the planned item (node --test).
import test from 'node:test';
import assert from 'node:assert/strict';
import {parseOpen, applyOpen, cleanAddress, bootOpen} from './open-link.js';
import {PROGRESS_KEY, normalizeProgress} from '../pyblocks/progress.js';
import {normalizeProgress as learnNormalize} from '../learn/progress.js';
import {CT_TAGS as PY_TAGS, ACTIVITIES} from '../pyblocks/activities.js';
import {CT_TAGS as KG_TAGS} from '../kg/plans.js';
import {LESSONS as KG_LESSONS} from '../kg/lessons.js';
import {CT_TAGS as LEARN_TAGS, LESSONS} from '../learn/lessons.js';
import {ML_CT_ITEMS} from '../ml/ct-tags.js';

const mem = (init = {}) => { const m = new Map(Object.entries(init)); return {getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m}; };

test('parseOpen reads py / learn / ml links only', () => {
  assert.deepEqual(parseOpen('?open=py.square'), {kind: 'py', id: 'square'});
  assert.deepEqual(parseOpen('?lang=hi&open=learn.junior-story'), {kind: 'learn', id: 'junior-story'});
  assert.deepEqual(parseOpen('open=ml.image'), {kind: 'ml', id: 'image'});
  for (const bad of ['', '?open=', '?open=kg.w1', '?open=py.<x>', '?open=py.' + 'a'.repeat(41), '?open=py.SQUARE', '?open=py.a.b']) assert.equal(parseOpen(bad), null, bad);
});

test('a Python Blocks link makes that activity current and keeps saved work', () => {
  const s = mem({[PROGRESS_KEY]: JSON.stringify({version: 1, current: 'line', speed: 4, showTarget: true, showGrid: true, activities: {line: {stars: 3, hints: 0}}})});
  assert.equal(applyOpen({kind: 'py', id: 'tiranga'}, s), 'pyblocks');
  const p = JSON.parse(s.m.get(PROGRESS_KEY));
  assert.equal(p.current, 'tiranga'); assert.equal(p.speed, 4); assert.equal(p.activities.line.stars, 3);
  const e = mem(); assert.equal(applyOpen({kind: 'py', id: 'square'}, e), 'pyblocks'); assert.equal(JSON.parse(e.m.get(PROGRESS_KEY)).current, 'square');
  // an id that is no activity: the page opens and its own store drops the id (no lesson list in the first download)
  const u = mem(); assert.equal(applyOpen({kind: 'py', id: 'no-such'}, u), 'pyblocks');
  assert.equal(normalizeProgress(JSON.parse(u.m.get(PROGRESS_KEY)), new Set(ACTIVITIES.map(a => a.id))).current, null);
});

test('a Learn link selects the lesson; an ML link opens ML Studio', () => {
  const s = mem(); assert.equal(applyOpen({kind: 'learn', id: 'image-detective'}, s), 'learn');
  assert.equal(JSON.parse(s.m.get('duetblox-learning-v1')).selected, 'image-detective');
  assert.equal(applyOpen({kind: 'ml', id: 'pose'}, mem()), 'ml');
  assert.equal(applyOpen({kind: 'ml', id: 'dance'}, mem()), null);
  assert.equal(learnNormalize({version: 1, selected: 'nope'}).selected, LESSONS[0].id);
});

test('the address loses ?open= and keeps ?lang=', () => {
  assert.equal(cleanAddress('https://duetpower.in/duetblox/?open=py.square&lang=hi', 'pyblocks'), '/duetblox/?lang=hi#/pyblocks');
  assert.equal(cleanAddress('https://duetpower.in/duetblox/?open=py.x', null), '/duetblox/');
  const calls = []; const win = {location: {search: '?open=py.kite', href: 'https://x.in/duetblox/?open=py.kite'}, localStorage: mem(), history: {state: null, replaceState: (...a) => calls.push(a)}};
  assert.equal(bootOpen(win), 'pyblocks'); assert.equal(calls[0][2], '/duetblox/#/pyblocks');
  assert.equal(bootOpen({location: {search: '', href: 'https://x.in/duetblox/'}}), null);
});

const STRANDS = new Set(['abs', 'pat', 'dec', 'alg', 'ai6-1', 'ai6-2', 'ai6-3', 'ai6-4', 'ai7-1', 'ai7-2', 'ai7-3', 'ai7-4', 'ai8-1', 'ai8-2', 'ai8-3', 'ai8-4', 'prj']);
const okTag = (t, kg) => Array.isArray(t) && t.length === 3 && (kg ? ['nursery', 'lkg', 'ukg'].includes(t[0]) : /^[3-8](-[3-8])?$/.test(t[0]))
  && t[1].split(' ').every(x => STRANDS.has(x)) && Number.isInteger(t[2]) && t[2] >= 5 && t[2] <= 120;
test('opening a link loads no lesson list (they stay out of the first download)', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('./open-link.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /from '\.\.\/(?:pyblocks\/activities|learn\/lessons|kg\/lessons)\.js'/);
});

test('every KG lesson, Python Blocks activity, Learn lesson and ML Studio kind has a CBSE CT & AI tag', () => {
  for (const a of ACTIVITIES) assert.ok(okTag(PY_TAGS[a.id]), 'pyblocks ' + a.id);
  for (const l of KG_LESSONS) assert.ok(okTag(KG_TAGS[l.id], true), 'kg ' + l.id);
  for (const l of LESSONS) assert.ok(okTag(LEARN_TAGS[l.id]), 'learn ' + l.id);
  for (const m of ML_CT_ITEMS) assert.ok(okTag(m.tag) && m.t.length === 3 && m.t.every(Boolean), 'ml ' + m.id);
  assert.equal(Object.keys(PY_TAGS).length, ACTIVITIES.length); assert.equal(Object.keys(KG_TAGS).length, KG_LESSONS.length); assert.equal(Object.keys(LEARN_TAGS).length, LESSONS.length);
});
