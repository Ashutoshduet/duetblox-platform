// Build 18: NCF-FS 2022 goal tags – every lesson tagged with real competency codes only, every goal and competency in
// three languages, the source cited, home ideas for every unit, the parent card's facts, the floor-mat lessons.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NCF_DOMAINS, NCF_GOALS, NCF_COMPETENCIES, NCF_TAGS, HOME_IDEAS, tagsOf, goalsOf, goalOf, cardFacts} from './ncf.js';
import {LESSONS, UNITS, fitsMat} from './lessons.js';

const DEV = /[ऀ-ॿ]/;
const three = (row, where) => {
  assert.equal(row.length, 3, where);
  assert.ok(row[0] && !DEV.test(row[0]), `${where}: English`);
  assert.ok(DEV.test(row[1]), `${where}: Hindi`);
  assert.ok(row[2] && !DEV.test(row[2]), `${where}: Hinglish in Latin letters`);
};

test('the 13 NCF-FS curricular goals under their domains, in three languages', () => {
  assert.deepEqual(Object.keys(NCF_GOALS), Array.from({length: 13}, (_, i) => `CG-${i + 1}`));
  const dom = {phy: ['CG-1', 'CG-2', 'CG-3'], sed: ['CG-4', 'CG-5', 'CG-6'], cog: ['CG-7', 'CG-8'], lan: ['CG-9', 'CG-10', 'CG-11'], aes: ['CG-12'], plh: ['CG-13']};
  for (const [d, gs] of Object.entries(dom)) for (const g of gs) assert.equal(NCF_GOALS[g].domain, d, g);
  for (const [d, row] of Object.entries(NCF_DOMAINS)) three(row, d);
  for (const [g, v] of Object.entries(NCF_GOALS)) { three(v.text, g); three(v.short, g + ' short'); }
  assert.match(NCF_GOALS['CG-7'].text[0], /observation and logical thinking/);
  assert.match(NCF_GOALS['CG-8'].text[0], /quantities, shapes, and measures/);
  for (const [c, row] of Object.entries(NCF_COMPETENCIES)) { three(row, c); assert.ok(NCF_GOALS[goalOf(c)], `${c} belongs to a goal`); }
  assert.match(readFileSync(new URL('./ncf.js', import.meta.url), 'utf8'), /NCF_for_Foundational_Stage_20_October_2022/, 'the source is cited');
});

test('every lesson is tagged with 2–4 real competency codes; no tag for a lesson that does not exist', () => {
  const problems = [];
  for (const l of LESSONS) {
    const tags = tagsOf(l.id);
    if (tags.length < 2 || tags.length > 4) problems.push(`${l.id}: ${tags.length} tags`);
    for (const c of tags) if (!/^C-\d{1,2}\.\d{1,2}$/.test(c) || !NCF_COMPETENCIES[c]) problems.push(`${l.id}: unknown code ${c}`);
    if (new Set(tags).size !== tags.length) problems.push(`${l.id}: a code twice`);
    if (!goalsOf(l.id).length) problems.push(`${l.id}: no goal`);
  }
  for (const id of Object.keys(NCF_TAGS)) if (!LESSONS.some((l) => l.id === id)) problems.push(`tag for unknown lesson ${id}`);
  assert.deepEqual(problems, []);
  // the course reaches goals in four domains
  const goals = new Set(LESSONS.flatMap((l) => goalsOf(l.id)));
  for (const g of ['CG-2', 'CG-7', 'CG-8', 'CG-9', 'CG-12', 'CG-13']) assert.ok(goals.has(g), g);
});

test('2–3 things to try at home after every unit, in three languages', () => {
  for (const u of UNITS) {
    const ideas = HOME_IDEAS[u.id];
    assert.ok(ideas && ideas.length >= 2 && ideas.length <= 3, u.id);
    ideas.forEach((row, i) => three(row, `${u.id} idea ${i + 1}`));
  }
});

test('the parent card: what the child did, the goals practised, the unit now – from this device\'s stars only', () => {
  const none = cardFacts({stars: {}, last: null});
  assert.deepEqual([none.done, none.stars, none.goals.length, none.unitNow], [0, 0, 0, 'w']);
  const p = {stars: {w1: 3, w2: 3, w3: 2, 'u1-1': 3, 'u1-2': 1}, last: 'u1-2'};
  const f = cardFacts(p, 2);
  assert.equal(f.done, 5); assert.equal(f.stars, 12); assert.equal(f.stories, 2); assert.equal(f.unitNow, 'u1');
  assert.ok(f.goals.length >= 2 && f.goals.length <= 5);
  assert.equal(f.goals[0].goal, 'CG-13', 'the goal most lessons built comes first');
  assert.equal(f.units.find((u) => u.unit === 'w').got, 8);
});

test('floor-mat lessons: arrows (and loops of arrows) only – every Unit 1 lesson and others in Units 2, 3, 5 and 8', () => {
  const mat = LESSONS.filter(fitsMat).map((l) => l.id);
  for (const l of LESSONS.filter((x) => x.unit === 'u1')) assert.ok(mat.includes(l.id), l.id);
  for (const id of ['u3-2', 'u3-4', 'u5-1', 'u8-1']) assert.ok(mat.includes(id), id);
  assert.ok(!mat.includes('w1') && !mat.includes('u4-1') && !mat.includes('u6-1'));
  assert.ok(mat.length >= 25, `${mat.length} lessons`);
});
