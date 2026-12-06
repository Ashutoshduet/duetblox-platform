// Child profiles: pictures only, kept per device and per picture, best stars kept, nothing else stored.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createKGStore, unlockedLessons, totalStars, KG_STORE_KEY} from './store.js';
import {LESSONS} from './lessons.js';
import {pageFromHash} from '../workspace-navigation.js';

const memory = () => { const m = new Map(); return {getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), raw: m}; };

test('two picture profiles keep separate stars; best stars are kept; reload reads them back', () => {
  const ls = memory(), s = createKGStore(ls);
  const lion = s.addProfile('lion', 0), cat = s.addProfile('cat', 3);
  s.record(lion, 'w1', 2); s.record(lion, 'w1', 1); s.record(lion, 'w2', 3); s.record(cat, 'w1', 3);
  const again = createKGStore(ls).snapshot();
  assert.deepEqual(again.profiles[lion].stars, {w1: 2, w2: 3});
  assert.deepEqual(again.profiles[cat].stars, {w1: 3});
  assert.equal(totalStars(again.profiles[lion]), 5);
  assert.doesNotMatch(ls.raw.get(KG_STORE_KEY), /name|email|phone/i);
  s.resetProgress(cat); assert.deepEqual(s.snapshot().profiles[cat].stars, {}); assert.equal(totalStars(s.snapshot().profiles[lion]), 5);
  s.removeProfile(cat); assert.equal(Object.keys(s.snapshot().profiles).length, 1);
});
test('bad or foreign saved data is ignored; blocked storage still works for the visit', () => {
  const ls = memory(); ls.setItem(KG_STORE_KEY, JSON.stringify({version: 1, current: 'x', profiles: {'<b>-1': {animal: 'lion'}, 'lion-0': {animal: 'lion', stars: {w1: 9, 'u1-1': 2, '<script>': 3}}}, settings: {lang: 'xx', openAll: 'yes'}}));
  const d = createKGStore(ls).snapshot();
  assert.deepEqual(Object.keys(d.profiles), ['lion-0']); assert.deepEqual(d.profiles['lion-0'].stars, {'u1-1': 2});
  assert.equal(d.settings.lang, 'en'); assert.equal(d.settings.openAll, false); assert.equal(d.current, null);
  const broken = createKGStore({getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }});
  const id = broken.addProfile('owl', 1); broken.record(id, 'w1', 3);
  assert.equal(broken.snapshot().profiles[id].stars.w1, 3); assert.equal(broken.persisted(), false);
});
test('lessons open one after another unless the grown-up opens all; #/kg is a DUET Jugnu page', () => {
  const open = unlockedLessons(LESSONS, {stars: {w1: 3, w2: 1}});
  assert.ok(open.has('w1') && open.has('w2') && open.has('w3') && !open.has('u1-1'));
  assert.equal(unlockedLessons(LESSONS, {stars: {}}, true).size, LESSONS.length);
  assert.equal(pageFromHash('#/kg'), 'kg');
});
