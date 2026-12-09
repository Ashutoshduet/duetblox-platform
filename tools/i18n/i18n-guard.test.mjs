// Translation-completeness guard (Build 12): DUET Jugnu shows every word in English, हिन्दी and Hinglish.
// It fails when a user-visible text exists in one language and not in the other two, when the Hindi is just the
// English copied, when Hinglish is written in Devanagari, when {placeholders} differ between languages, and when a
// screen that is already translated gets new hard-coded English. Run: node --test tools/i18n/i18n-guard.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SHELL} from '../../src/i18n/shell.js';
import {JT, say, words, BLOCK_TEXT, HELP_TEXT, UNIT_TEXT, TRIGGER_TEXT, CONDITION_TEXT, MODEL_TEXT, CATEGORY_TEXT, CHOICE_TEXT, CHALLENGE_TEXT} from '../../src/junior/i18n.js';
import {BLOCK_TYPES, TRIGGERS, CONDITION_TYPES, JUNIOR_MODEL_TYPES, MESSAGE_COLORS, JUNIOR_KEYS, JUNIOR_BLOCK_HELP} from '../../src/junior/model.js';
import {JUNIOR_CHALLENGES} from '../../src/celebrations/junior-milestones.js';
import {KG_TEXT, ANIMAL_TEXT, KG_BLOCK_TEXT, ITEM_TEXT, PLACE_TEXT, CAST_TEXT, UNIT_TEXT as KG_UNITS, countCardLabel} from '../../src/kg/i18n.js';
import {NCF_DOMAINS, NCF_GOALS, NCF_COMPETENCIES, HOME_IDEAS} from '../../src/kg/ncf.js';
import {STORY_PLACES, STORY_CAST} from '../../src/kg/stories.js';
import {UNITS as KG_UNIT_LIST} from '../../src/kg/lessons.js';
import {LESSONS as KG_LESSONS} from '../../src/kg/lessons.js';
import {ANIMALS} from '../../src/kg/store.js';
import {KG_BLOCKS} from '../../src/kg/engine.js';
import {PYB_TEXT} from '../../src/pyblocks/i18n.js';
import {SERVER_TEXT, serverText} from '../../src/challenge/errors.js';
import {langFromCode, langFromAddress, initialLang, openedFromLms, createLangStore, followStorage, LANG_KEY, LMS_LANG_KEY} from '../../src/i18n/lang.js';

const DEV = /[ऀ-ॿ]/;
// English that may stay the same in Hindi: names, technical words and numbers used as-is in our LMS glossary.
const SAME_OK = /^(?:[\s\d{}()[\].,:;·%°…–—\-/+×#?!'"“”’]|\{\w+\}|if|else|input|print|Python|Blocks|AI|LKG|UKG|KG|SPICE|ML|DUET|STEM|Jugnu|PWM|X|Y|Hinglish|English|हिन्दी|EN|Hing|Space)*$/;
const holes = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');

function checkRow(where, en, hi, hg, problems) {
  if (typeof en !== 'string' || !en.trim()) problems.push(`${where}: English is missing`);
  if (typeof hi !== 'string' || !hi.trim()) { problems.push(`${where}: हिन्दी is missing`); return; }
  if (typeof hg !== 'string' || !hg.trim()) { problems.push(`${where}: Hinglish is missing`); return; }
  if (!SAME_OK.test(en) && (hi === en || !DEV.test(hi))) problems.push(`${where}: the Hindi is the English copied ("${hi}")`);
  if (DEV.test(hg) && !DEV.test(en)) problems.push(`${where}: Hinglish must be in Latin letters ("${hg}")`);
  if (holes(en) !== holes(hi) || holes(en) !== holes(hg)) problems.push(`${where}: {placeholders} differ between the languages`);
}
function checkTable(name, table, problems) {
  for (const [key, row] of Object.entries(table)) {
    assert.ok(Array.isArray(row), `${name}.${key} is not a [English, हिन्दी, Hinglish] row`);
    if (row.length !== 3) problems.push(`${name}.${key}: needs exactly 3 languages, has ${row.length}`);
    checkRow(`${name}.${key}`, row[0], row[1], row[2], problems);
  }
}
function checkPairs(name, table, english, problems) {  // rows [हिन्दी, Hinglish] beside an English source
  for (const [key, en] of Object.entries(english)) {
    const row = table[key];
    if (!row) { problems.push(`${name}.${key}: no Hindi / Hinglish for "${en}"`); continue; }
    checkRow(`${name}.${key}`, en, row[0], row[1], problems);
  }
  for (const key of Object.keys(table)) if (!(key in english)) problems.push(`${name}.${key}: no English source (left over?)`);
}

test('every shell, Titli Blocks, KG and Python Blocks text has English, हिन्दी and Hinglish', () => {
  const problems = [];
  checkTable('shell', SHELL, problems);
  checkTable('titli', JT, problems);
  checkTable('titli.category', CATEGORY_TEXT, problems);
  checkTable('kg', KG_TEXT, problems);
  checkTable('kg.animal', ANIMAL_TEXT, problems);
  checkTable('kg.block', KG_BLOCK_TEXT, problems);
  checkTable('kg.item', ITEM_TEXT, problems);
  // Build 18: the story maker's places and friends, the NCF-FS goals and the ideas to try at home
  checkTable('kg.place', PLACE_TEXT, problems);
  checkTable('kg.cast', CAST_TEXT, problems);
  checkTable('kg.ncf.domain', NCF_DOMAINS, problems);
  checkTable('kg.ncf.competency', NCF_COMPETENCIES, problems);
  for (const [g, v] of Object.entries(NCF_GOALS)) { checkRow(`kg.ncf.${g}`, ...v.text, problems); checkRow(`kg.ncf.${g}.short`, ...v.short, problems); }
  for (const [u, ideas] of Object.entries(HOME_IDEAS)) ideas.forEach((row, i) => checkRow(`kg.home.${u}.${i + 1}`, ...row, problems));
  for (const id of STORY_PLACES) if (!PLACE_TEXT[id]) problems.push(`kg.place.${id}: missing`);
  for (const id of STORY_CAST) if (!CAST_TEXT[id]) problems.push(`kg.cast.${id}: missing`);
  for (const u of KG_UNIT_LIST) if (!KG_UNITS[u.id]) problems.push(`kg.unit.${u.id}: missing`);
  checkTable('pyblocks', PYB_TEXT, problems);
  for (const [code, row] of Object.entries(SERVER_TEXT)) checkRow(`challenge.server.${code}`, row.en, row.hi, row.hg, problems);
  for (const [id, [title, about]] of Object.entries(KG_UNITS)) { checkRow(`kg.unit.${id}.title`, ...title, problems); checkRow(`kg.unit.${id}.about`, ...about, problems); }
  assert.deepEqual(problems, []);
});

// the codes challenge.php sends (the same as before Build 12), the keys beside them, and the answers of the server itself
const SERVER_CODES = ['csrf', 'login', 'profile', 'server', 'db', 'json', 'method', 'origin', 'perm', 'unknown', 'not_installed', 'bad_op', 'forbidden', 'school', 'round', 'student', 'closed', 'soon', 'band', 'task', 'join', 'tries', 'data', 'who', 'score', 'start', 'certs', 'rate', 'sub', 'open', 'late', 'decided', 'named', 'entry', 'name', 'dates', 'tasks', 'type'];
const SERVER_KEYS = ['teachers_only', 'admins_only', 'not_allowed', 'no_school', 'which_school', 'band_pick', 'band_empty', 'task_none', 'task_band', 'tries_left', 'tries_range', 'data_empty', 'code_long', 'circuit_bad', 'data_big', 'rate_day', 'rate_wait', 'rate_lookup', 'started_late', 'certs_sent', 'certs_late', 'certs_after', 'open_after', 'late_list', 'late_wait', 'tasks_max', 'tasks_pick', 'tasks_used', 'json_only'];
test('Challenge server answers: words for every code and key; the key first, then the code, then the server\'s text', () => {
  const problems = [];
  for (const k of [...SERVER_CODES, ...SERVER_KEYS]) if (!SERVER_TEXT[k]) problems.push(`challenge.server.${k}: no words`);
  assert.deepEqual(problems, []);
  assert.equal(serverText({code: 'data', key: 'code_long', message: 'The code is too long'}).hi, 'कोड बहुत लंबा है');
  assert.equal(serverText({code: 'data', message: 'The code is too long'}).hg, SERVER_TEXT.data.hg, 'an older server (no key): the code\'s words');
  assert.equal(serverText({code: 'tries', key: 'tries_range', args: {n: 20}, message: 'x'}).hi, 'हर काम के मौक़े: 1 से 20');
  assert.deepEqual(serverText({code: 'late', key: 'late_wait', message: '2 late submission(s) still wait'}), {en: '2 late submission(s) still wait'}, 'words that need a number the server did not send: the server\'s text');
  assert.deepEqual(serverText({code: 'mystery', message: 'Server words'}), {en: 'Server words'});
  // Build 13: only our own words – a code or key like "constructor" is not one of them, so the server's text is shown
  for (const k of ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf']) {
    assert.deepEqual(serverText({code: k, message: 'Server words'}), {en: 'Server words'}, 'code ' + k);
    assert.deepEqual(serverText({key: k, code: 'mystery', message: 'Server words'}), {en: 'Server words'}, 'key ' + k);
  }
  assert.equal(serverText({key: 'constructor', code: 'tries', message: 'x'}).hi, SERVER_TEXT.tries.hi, 'a strange key: the code\'s words');
});

test('a project-library read error keeps its key, so it is said again in the language chosen later (like eStorage)', () => {
  const app = readFileSync(new URL('../../src/App.jsx', import.meta.url), 'utf8');
  assert.match(app, /throw Object\.assign\(new Error\([^)]*\),\{key:'eLibraryRead'\}\)/);
  assert.doesNotMatch(app, /new Error\(st\('eLibraryRead'\)\)/, 'no words of the moment in the error');
  assert.match(app, /setRestoreError\(error\.key\?\{key:error\.key\}:/);
  assert.match(app, /restoreError\?\.key\?st\(restoreError\.key\)/, 'the dialog says the key in the language of the moment');
});

test('Titli Blocks: every block, help text, start event, condition, model and unit is translated', () => {
  const problems = [];
  checkPairs('titli.block', BLOCK_TEXT, Object.fromEntries(Object.entries(BLOCK_TYPES).map(([k, v]) => [k, v.label])), problems);
  checkPairs('titli.help', HELP_TEXT, JUNIOR_BLOCK_HELP, problems);
  for (const k of Object.keys(BLOCK_TYPES)) if (!JUNIOR_BLOCK_HELP[k]) problems.push(`titli.help.${k}: no English help`);
  checkPairs('titli.trigger', TRIGGER_TEXT, TRIGGERS, problems);
  checkPairs('titli.condition', CONDITION_TEXT, CONDITION_TYPES, problems);
  checkPairs('titli.model', MODEL_TEXT, JUNIOR_MODEL_TYPES, problems);
  const units = Object.fromEntries([...new Set(Object.values(BLOCK_TYPES).map(b => b.unit).filter(Boolean))].map(u => [u, u]));
  checkPairs('titli.unit', UNIT_TEXT, units, problems);
  for (const word of [...MESSAGE_COLORS, 'space', 'any', 'up arrow', 'down arrow', 'left arrow', 'right arrow', 'Chime', 'Slow', 'Normal', 'Fast', 'All scripts', 'This script', 'Other scripts here', 'Flip left / right', 'Turn all around', 'Stay upright', 'fox', 'robot', 'star', 'zuni', 'meadow', 'studio', 'space-backdrop']) {
    if (!CHOICE_TEXT[word]) problems.push(`titli.choice.${word}: no Hindi / Hinglish`); else checkRow(`titli.choice.${word}`, word, CHOICE_TEXT[word][0], CHOICE_TEXT[word][1], problems);
  }
  assert.ok(JUNIOR_KEYS.includes('space'));
  for (const id of Object.keys(JUNIOR_CHALLENGES)) for (const part of ['title', 'hint', 'success']) {
    const row = CHALLENGE_TEXT[id]?.[part];
    if (!row) problems.push(`titli.challenge.${id}.${part}: no Hindi / Hinglish`); else checkRow(`titli.challenge.${id}.${part}`, JUNIOR_CHALLENGES[id][part], row[0], row[1], problems);
  }
  for (const id of ANIMALS) if (!ANIMAL_TEXT[id]) problems.push(`kg.animal.${id}: missing`);
  for (const id of Object.keys(KG_BLOCKS)) if (!KG_BLOCK_TEXT[id]) problems.push(`kg.block.${id}: missing`);
  // counting cards: the screen reader says "3 flowers" / "3 फूल" / "3 phool" (plural words: a card shows 2 or more)
  for (const l of KG_LESSONS) { const c = l.scene?.card; if (!c) continue; if (!ITEM_TEXT[c.kind]) problems.push(`kg.item.${c.kind}: no words (lesson ${l.id})`); if (!(c.n >= 2)) problems.push(`lesson ${l.id}: a counting card shows 2 or more (the words are plural)`); }
  assert.deepEqual(problems, []);
});

// Texts written inline as t3('English', 'हिन्दी', 'Hinglish') (Challenge) or copy(locale, 'English', 'हिन्दी', 'Hinglish') (lessons).
const STR = String.raw`'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|\x60(?:[^\x60\\]|\\.)*\x60`;
function inlineTriples(file, fn) {
  const src = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
  const re = new RegExp(`\\b${fn}\\(\\s*(?:locale\\s*,\\s*)?(${STR})\\s*,\\s*(${STR})\\s*(?:,\\s*(${STR}))?\\s*\\)`, 'g');
  const unq = s => s && s.slice(1, -1).replace(/\$\{[^}]*\}/g, '{x}');
  return [...src.matchAll(re)].map(m => [unq(m[1]), unq(m[2]), m[3] ? unq(m[3]) : null]);
}
test('inline three-language texts (Challenge t3, lesson copy) are complete', () => {
  const problems = [];
  const t3 = inlineTriples('src/challenge/ChallengeStudio.jsx', 't3');
  assert.ok(t3.length > 40, `found only ${t3.length} t3() texts`);
  t3.forEach(([en, hi, hg], i) => checkRow(`challenge t3 #${i + 1} "${en}"`, en, hi, hg ?? '', problems));
  const copies = inlineTriples('src/learn/LearnCenter.jsx', 'copy');
  assert.ok(copies.length > 10, `found only ${copies.length} copy() texts`);
  copies.forEach(([en, hi, hg], i) => { if (hg !== null) checkRow(`learn copy #${i + 1} "${en}"`, en, hi, hg, problems); else if (!SAME_OK.test(en) && !DEV.test(hi)) problems.push(`learn copy #${i + 1} "${en}": Hindi missing`); });
  assert.deepEqual(problems, []);
});

// The screens translated in Build 12 must not get new hard-coded English: JSX text and aria-label / title / alt /
// placeholder written as plain English fail here. Add the words to src/i18n/shell.js or src/junior/i18n.js instead.
// (Build 18: every KG screen, the grown-ups' area included)
const TRANSLATED = ['src/App.jsx', 'src/components/StudentStart.jsx', 'src/components/ZuniWelcome.jsx', 'src/ProjectLibrary.jsx', 'src/junior/JuniorEditor.jsx', 'src/kg/KGCourse.jsx', 'src/kg/LessonPlayer.jsx', 'src/kg/Stage.jsx', 'src/i18n/LangSwitch.jsx', 'src/celebrations/MascotCompanion.jsx', 'src/celebrations/CelebrationCard.jsx',
  'src/kg/AdultArea.jsx', 'src/kg/StoryMaker.jsx', 'src/kg/Turns.jsx', 'src/kg/ParentCard.jsx', 'src/kg/FloorMat.jsx',
  'src/pyblocks/DebugPanel.jsx'];   // Build 21: the step debugger
const ALLOWED_LITERALS = new Set(['DUET', 'Language · भाषा · Bhasha']);
// expressions inside a template-literal label: a call of a translation helper, or a value that is already one
const TRANSLATED_EXPR = /^(?:st|jt|t|T|text|words|blockHelp|animalName|kgBlockWord|unitTitle|unitAbout|countCardLabel|[a-z]\w*Label)\(/;
const ALLOWED_EXPR = new Set(['name']);   // JuniorEditor block row: name = blockLabel(block.type)
test('translated screens have no new hard-coded English', () => {
  const problems = [];
  for (const file of TRANSLATED) {
    const src = readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
    for (const m of src.matchAll(/(?:aria-label|title|placeholder|alt)="([^"]*[A-Za-z]{2}[^"]*)"/g)) if (!ALLOWED_LITERALS.has(m[1])) problems.push(`${file}: ${m[0]}`);
    // …also written as {`…${x}…`} or {'…'}: no English words outside ${}, and every ${} comes from a translation helper
    // (a bare ${card.kind} is an English id: it fails here)
    for (const m of src.matchAll(/(?:aria-label|title|placeholder|alt)=\{\s*(`(?:[^`\\]|\\.)*`|'[^']*'|"[^"]*")\s*\}/g)) {
      const words = m[1].slice(1, -1).replace(/\$\{[^}]*\}/g, ' ');
      if (/[A-Za-z]{2}/.test(words) && !ALLOWED_LITERALS.has(words.trim())) problems.push(`${file}: ${m[0]}`);
      for (const [, expr] of m[1].matchAll(/\$\{([^}]*)\}/g)) if (!TRANSLATED_EXPR.test(expr.trim()) && !ALLOWED_EXPR.has(expr.trim())) problems.push(`${file}: ${m[0]} – \${${expr}} is not a translated text`);
    }
    for (const m of src.matchAll(/>([^<>{}\n]*[A-Za-z]{3,}[^<>{}\n]*)</g)) {
      const t = m[1];
      if (ALLOWED_LITERALS.has(t) || /[=;&|?'"+]|=>|\(|\)|\w\.\w/.test(t)) continue; // code between tags (comparisons, SVG strings), not text
      problems.push(`${file}: >${t.trim()}<`);
    }
  }
  assert.deepEqual(problems, []);
});

test('language choice: ?lang=, the LMS, the saved choice and older choices, in that order', () => {
  assert.equal(langFromCode('hng'), 'hg'); assert.equal(langFromCode('HI'), 'hi'); assert.equal(langFromCode('en'), 'en'); assert.equal(langFromCode('fr'), null);
  assert.equal(langFromAddress('?lang=hng', ''), 'hg');
  assert.equal(langFromAddress('', '#/kg?lang=hi'), 'hi');
  assert.equal(langFromAddress('?x=1', '#/junior'), null);
  assert.ok(openedFromLms('https://duetpower.in/lms/#/course/x', 'https://duetpower.in'));
  assert.ok(!openedFromLms('https://example.com/lms/', 'https://duetpower.in'));
  const mem = values => ({getItem: k => (k in values ? values[k] : null), setItem: (k, v) => { values[k] = String(v); }});
  assert.deepEqual(initialLang({search: '?lang=hi', storage: mem({[LANG_KEY]: 'en'})}), {lang: 'hi', source: 'address'});
  assert.deepEqual(initialLang({referrer: 'https://duetpower.in/lms/', origin: 'https://duetpower.in', storage: mem({[LANG_KEY]: 'en', 'duetlms.lang': 'hng'})}), {lang: 'hg', source: 'lms'});
  assert.deepEqual(initialLang({storage: mem({[LANG_KEY]: 'hi', 'duetlms.lang': 'en'})}), {lang: 'hi', source: 'saved'});
  assert.deepEqual(initialLang({storage: mem({'duetlms.lang': 'hi'})}), {lang: 'hi', source: 'lms'});
  assert.deepEqual(initialLang({storage: mem({'duetblox-learning-v1': JSON.stringify({version: 1, locale: 'hg'})})}), {lang: 'hg', source: 'older'});
  assert.deepEqual(initialLang({storage: mem({'duetblox:kg:v1': JSON.stringify({settings: {lang: 'hi'}})})}), {lang: 'hi', source: 'older'});
  assert.deepEqual(initialLang({storage: mem({})}), {lang: 'en', source: 'default'});
  const values = {}, store = createLangStore({storage: mem(values), initial: 'en'});
  let calls = 0; store.subscribe(() => calls++);
  store.set('hng'); assert.equal(store.get(), 'hg'); assert.equal(values[LANG_KEY], 'hg'); assert.equal(calls, 1);
  store.set('xx'); assert.equal(store.get(), 'hg');
  // another tab: DUET Jugnu's own choice is followed; the LMS's only while DUET Jugnu has no choice of its own
  const vals = {}, other = createLangStore({storage: mem(vals), initial: 'en'});
  followStorage(other, mem(vals), {key: LMS_LANG_KEY, newValue: 'hng'}); assert.equal(other.get(), 'hg');
  vals[LANG_KEY] = 'hi'; followStorage(other, mem(vals), {key: LANG_KEY, newValue: 'hi'}); assert.equal(other.get(), 'hi');
  followStorage(other, mem(vals), {key: LMS_LANG_KEY, newValue: 'en'}); assert.equal(other.get(), 'hi', 'own choice wins over the LMS');
  assert.equal(vals[LMS_LANG_KEY], undefined, 'nothing written by following');
});

test('status lines and counting cards are said in the language of the moment', () => {
  const m = say('duplicated', {b: () => 'X'});
  assert.notEqual(words(m, 'en'), words(m, 'hi'));
  assert.equal(words('engine text', 'hi'), 'engine text');
  assert.equal(countCardLabel('hi', 3, 'flower'), '3 फूल'); assert.equal(countCardLabel('en', 4, 'mango'), '4 mangoes'); assert.equal(countCardLabel('hg', 3, 'flower'), '3 phool');
});
