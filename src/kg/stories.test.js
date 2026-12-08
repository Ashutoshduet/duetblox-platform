// Build 18 story maker: stories kept per picture avatar on this device only, cleaned on load, at most six per child,
// deleted only by a grown-up (the store's remove; the children's screens have no delete), and they play.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createStoryStore, cleanStory, storyLesson, STORY_KEY, MAX_STORIES, STORY_PLACES, STORY_CAST, STORY_PALETTE} from './stories.js';
import {simulate, KG_BLOCKS} from './engine.js';
import {ACTORS, AVATARS} from './art.js';

const memory = () => { const m = new Map(); return {getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), raw: m}; };
const story = (extra = {}) => ({place: 'village', cast: ['zuni', 'cow'], triggers: ['flag', 'tap'], program: {scripts: [{blocks: [{type: 'right', value: 1, id: 'k1'}, {type: 'hop'}]}, {blocks: [{type: 'sound', choice: 'drum'}]}]}, ...extra});

test('save and load per avatar: a lion\'s story is not the cat\'s; a reload reads it back; nothing but pictures and blocks', () => {
  const ls = memory(), s = createStoryStore(ls);
  const id = s.save('lion-0', story());
  assert.match(id, /^s[a-z0-9]+$/);
  assert.equal(s.list('cat-1').length, 0);
  const again = createStoryStore(ls);
  const back = again.get('lion-0', id);
  assert.deepEqual(back.cast, ['zuni', 'cow']); assert.deepEqual(back.triggers, ['flag', 'tap']);
  assert.deepEqual(back.program.scripts[0].blocks, [{type: 'right', value: 1}, {type: 'hop'}], 'block ids are not kept');
  assert.doesNotMatch(ls.raw.get(STORY_KEY), /name|email|phone/i);
  // a change keeps the same story
  assert.equal(again.save('lion-0', {...back, place: 'farm'}), id);
  assert.equal(again.list('lion-0').length, 1); assert.equal(again.get('lion-0', id).place, 'farm');
});

test('six stories per child; the seventh waits until a grown-up deletes one; delete one or all', () => {
  const s = createStoryStore(memory());
  const ids = Array.from({length: MAX_STORIES}, () => s.save('owl-2', story()));
  assert.equal(new Set(ids).size, MAX_STORIES); assert.ok(s.full('owl-2'));
  assert.equal(s.save('owl-2', story()), null, 'the shelf is full');
  s.remove('owl-2', ids[0]); assert.equal(s.list('owl-2').length, MAX_STORIES - 1);
  assert.ok(s.save('owl-2', story()));
  s.removeAll('owl-2'); assert.equal(s.list('owl-2').length, 0);
  assert.equal(s.save('<x>', story()), null, 'only picture avatars');
});

test('bad or foreign saved data is cleaned: unknown places, friends and blocks go; blocked storage works for the visit', () => {
  const ls = memory();
  ls.setItem(STORY_KEY, JSON.stringify({version: 1, profiles: {'lion-0': [{id: 'sok1', place: 'moon', cast: ['zuni']}, {id: 'sok2', place: 'pond', cast: ['dragon', 'frog', 'cow', 'cat', 'rabbit'], program: {scripts: [{blocks: [{type: 'fly'}]}]}}], '<b>': [story({id: 'sx'})]}}));
  const d = createStoryStore(ls).snapshot();
  assert.deepEqual(Object.keys(d.profiles), ['lion-0']);
  assert.equal(d.profiles['lion-0'].length, 1);
  assert.deepEqual(d.profiles['lion-0'][0].cast, ['frog', 'cow', 'cat'], 'at most three known friends');
  assert.deepEqual(d.profiles['lion-0'][0].program.scripts.map((x) => x.blocks), [[], [], []], 'an unknown block empties the story, never breaks it');
  assert.equal(cleanStory({place: 'village', cast: []}), null);
  const broken = createStoryStore({getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }});
  assert.ok(broken.save('cat-1', story())); assert.equal(broken.persisted(), false);
});

test('a story plays: Play runs the green-button lines, a tap runs a friend\'s tap line', () => {
  const c = cleanStory({...story(), id: 's1'}), lesson = storyLesson(c);
  assert.equal(lesson.scene.actors.length, 2); assert.deepEqual(lesson.strips.map((x) => x.trigger), ['flag', 'tap']);
  const {trace} = simulate(lesson, c.program, ['flag', 'tap:a1']);
  assert.deepEqual(trace.actions.map((a) => `${a.actor}:${a.kind}`), ['a0:move', 'a0:hop', 'a1:sound']);
});

test('places, friends and blocks are our own art and the KG blocks; no delete on the children\'s screen', () => {
  for (const p of STORY_PLACES) assert.match(p, /^[a-z]+$/);
  for (const a of STORY_CAST) assert.ok(ACTORS[a] || AVATARS[a] || a === 'zuni', a);
  for (const b of STORY_PALETTE) assert.ok(KG_BLOCKS[b.type], b.type);
  const ui = readFileSync(new URL('./StoryMaker.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /\.remove(All)?\(/, 'children cannot delete');
  assert.match(readFileSync(new URL('./AdultArea.jsx', import.meta.url), 'utf8'), /stories\.remove\(id, s\.id\)/, 'the adult area (behind the gate) deletes');
});
