// Tests of the originality guard (Build 11): it catches the old names in user-visible text, lets ids / URLs / comments /
// rename notes through, and this repository passes it.   node --test originality-guard.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { check, scan } from './originality-guard.mjs';

const here = path.dirname(new URL(import.meta.url).pathname);
const has = (file, src, opt) => check(file, src, opt).filter((h) => !h.known).map((h) => h.text);

test('old names in visible text are caught (JS strings, PHP strings, HTML, JSON, lesson text)', () => {
  assert.deepEqual(has('a.js', "const nav = ['Junior Blocks', 'Coding Tracks'];"), ['Junior Blocks', 'Coding Tracks']);
  assert.deepEqual(has('a.js', "t3('Junior · Class 3–5', 'जूनियर · कक्षा 3–5', 'x')"), ['Junior · Class', 'जूनियर ·']);
  assert.deepEqual(has('a.php', "<?php fail('Only a DUET Certified STEM Educator may…');"), ['Certified STEM Educator']);
  assert.deepEqual(has('a.html', '<title>Open DUETBlox</title><p>Try it virtually</p>'), ['Try it virtually', 'DUETBlox']);
  assert.deepEqual(has('a.json', '{"t": "Python · Beginner", "level": "★★☆ Intermediate"}'), ['· Beginner', '★★☆ Intermediate']);
  assert.deepEqual(has('a.txt', 'Block-Based Python Programming with 50+ activities'), ['Block-Based Python Programming', '50+ activities']);
  assert.ok(has('a.js', "x = 'boards: Quarky, Wizbot, evive'").length >= 1);
  assert.ok(has('a.js', "x = 'This is to certify that'").length === 1);
  assert.ok(has('a.js', "x = 'Kachhua Code'").length === 1 && has('a.js', "x = 'Chitra Blocks'").length === 1);
  assert.deepEqual(has('a.jsx', 'const b = <strong>DUET<span>Blox</span></strong>;'), ['DUET<span>Blox']);
});
test('review round 1: rename notes cover only their own clause; JSX text beside {…}; apostrophes; bands without "·"', () => {
  assert.deepEqual(has('a.md', 'DUET Jugnu (formerly DUETBlox) ships boards. It is not used by DUETBlox.'), ['DUETBlox']);
  assert.deepEqual(has('a.md', 'DUET Jugnu, formerly DUETBlox, opens .duet files.'), []);
  assert.deepEqual(has('a.jsx', 'const p = <p>{n} Junior Blocks &amp; more</p>;'), ['Junior Blocks']);
  assert.deepEqual(has('a.jsx', "const a = <p>It's here</p>;\nconst b = 'Coding Tracks';"), ['Coding Tracks']);
  assert.deepEqual(has('a.md', '6 per band: Junior Class 3–5 picture tasks in blocks'), ['Junior Class']);
  assert.deepEqual(has('a.md', 'Middle blocks with typed answers'), ['Middle blocks']);
  assert.deepEqual(has('a.md', 'Senior Python text'), ['Senior Python']);
  assert.deepEqual(has('a.md', 'Nova Class 3–5 picture tasks, Orbit blocks, Zenith Python; middle school, senior secondary'), []);
  assert.deepEqual(has('a.md', 'Chingari · Class 3–5'), ['Chingari ·']);
  assert.deepEqual(has('a.md', 'Which band? Mashaal (9-12)'), ['Mashaal (9']);
  assert.deepEqual(has('a.md', 'spark plug chingari deta hai; ज्वाला (फ़्लेम) सेंसर; मशाल दिवा'), []);   // the ordinary words spark / flame / torch stay
  assert.deepEqual(has('a.php', "<?php $s = 'line one\nJunior Blocks';"), ['Junior Blocks']);
});
test('ids, URLs, file names, comments and rename notes are allowed', () => {
  assert.deepEqual(has('a.js', "// Junior Blocks editor (route #/junior)\nconst u = '../duetblox/'; /* DUETBlox */ const f = 'DUETBlox-Hello-Fox.junior.json';"), []);
  assert.deepEqual(has('a.js', "const n = 'DUET-CSE-L1-2026-000001'; const id = 'trk-py-b';"), []);
  assert.deepEqual(has('a.js', "help = 'DUET Jugnu (formerly DUETBlox)'"), []);
  assert.deepEqual(has('a.js', "x = 'Python Blocks – draw with code'; y = 'Titli Blocks'; z = 'Python · Spark (Class 3–6)'"), []);
  assert.deepEqual(has('a.js', "const r = /Junior Blocks/; const s = 'ok';"), []);
  assert.deepEqual(has('a.html', '<link rel="manifest" href="./DUETBlox.webmanifest"><p>DUET Jugnu</p>'), []);
});
test('Build 13: another CT programme\'s name in visible text is caught (our puzzles and plans are our own)', () => {
  assert.deepEqual(has('puzzles.json', '{"t": "A Bebras-style beaver task"}'), ['Bebras']);
  assert.deepEqual(has('a.js', "x = 'from CS Unplugged'; y = 'Kodable level'; z = 'Codingal class'"), ['CS Unplugged', 'Kodable', 'Codingal']);
  assert.deepEqual(has('a.js', "// ideas only – never Bebras or CS Unplugged text\nconst p = 'Puzzle Galaxy';"), []);
});
test('Build 14: another school platform\'s name in visible text is caught; the playground see-saw is fine', () => {
  assert.deepEqual(has('a.js', "x = 'like Teachmint reports'; y = 'a Seesaw dashboard'"), ['Teachmint', 'Seesaw']);
  assert.deepEqual(has('bank.mjs', "q = 'Two boxes sit on a see-saw'; r = 'the seesaw tips'"), []);
  assert.deepEqual(has('lesson.json', '{"t": "Seesaw (lever)", "q": "Seesaw kaunsi class?"}'), []);
  assert.deepEqual(has('a.js', "x = 'made on Seesaw'; y = 'the Seesaw app'"), ['Seesaw', 'Seesaw']);
});
test('League / Quest / Hackathon only matter on the challenge pages; Meta Quest is fine', () => {
  assert.deepEqual(has('hub.js', "x = 'Maker Quest'", { challenge: true }), ['Quest']);
  assert.deepEqual(has('hub.js', "x = 'Works on a Meta Quest headset'", { challenge: true }), []);
  assert.deepEqual(has('lesson.json', '{"t": "a school hackathon"}'), []);
  assert.deepEqual(has('hub.js', "x = 'DUET Hackathon'", { challenge: true }), ['Hackathon']);
});
test('this repository passes the guard', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(here, 'guard.config.json'), 'utf8'));
  const root = process.env.GUARD_ROOT || path.resolve(here, cfg.root || '../..');
  const { files, hits } = scan(root, cfg);
  const bad = hits.filter((h) => !h.known);
  assert.ok(files > 0, 'nothing was scanned');
  assert.equal(bad.length, 0, bad.slice(0, 10).map((h) => `${h.file}: ${h.text} (${h.where})`).join('\n'));
});

// Build 15: the owner's English display names – the old ones are caught in visible text, ids and rename notes are not
test('Build 15 names: old display names are caught, ids, routes and rename notes are not', () => {
  for (const bad of ["x = 'DUET Prabhav'", "x = 'DUET प्रभाव'", "x = 'Shuruaati Jaanch'", "x = 'Start check'", "x = 'शुरुआती जाँच / आख़िरी जाँच'", "x = 'DUET Sopaan'",
    "x = 'Kaksha Diary'", "x = 'पहेली पिटारा'", "x = 'Python · Ankur (Class 3–6)'", "x = 'Web Development · Paudha'", "x = 'Python · बरगद'", "x = '★★☆ Paudha'"])
    assert.ok(has('a.js', bad).length > 0, bad);
  for (const ok of ["x = '#/sopaan'", "x = 'js/prabhav.html'", "x = 'paheli/'", "x = 'jaanch.js'", "x = 'DUET Lumen'", "x = 'Python · Spark (Class 3–6)'",
    "x = 'Puzzle Galaxy (Build 15; formerly Paheli Pitara)'", "x = 'मिट्टी में पौधा लगाओ'", "x = 'Paudha bahut khush hai'",
    "x = 'उड़ान से पहले आख़िरी जाँच करो'", "x = 'Bargad (banyan) ke trees'", "x = 'शुरुआती जाँच में तार देखो'"])
    assert.deepEqual(has('a.js', ok), [], ok);
});
