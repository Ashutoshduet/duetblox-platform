// DUET STEM Challenge (Build 9): the automatic checker of DUETBlox tasks. It runs the student's Python (the program the
// blocks made, or the Python text) in the same local Python runtime as Python Blocks, through a run function:
//   run(code, {input, seed}) -> Promise<{events, error}>      (TurtleRunner in the page, Pyodide in node tests)
// and judges what it drew (the Python Blocks picture check) or printed (hidden cases that change with the seed).
// The student's check uses one seed, the organiser's re-verify another: a program that only prints remembered answers
// fails there. Results: {score 0-100, tests: [{id, ok, pts, max, label, why}], cv, seed}.
import {finalPicture} from '../pyblocks/machine.js';
import {comparePictures, usesIdea} from '../pyblocks/check.js';
import {t3} from './tasks.js';

export const DC_BLOX_ENGINE = 1;
export const MAX_CODE = 60000;

export function rng(seed) {let a = (seed >>> 0) || 1; return () => {a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296;};}

const IDEA = {
  loop: t3('a loop (repeat / for)', 'लूप (दोहराओ / for)', 'loop (repeat / for)'),
  nested: t3('a loop inside a loop', 'लूप के अंदर लूप', 'loop ke andar loop'),
  variable: t3('a variable', 'वेरिएबल', 'variable'),
  input: t3('an answer typed in (ask / input)', 'पूछा गया जवाब (ask / input)', 'poochha gaya jawab (ask / input)'),
  function: t3('a function you made', 'अपना बनाया फ़ंक्शन', 'apna banaya function')
};
const M = {
  picture: t3('The picture matches', 'चित्र मिलता है', 'Chitra milta hai'),
  pictureCase: t3('Picture for the answers {show}', 'जवाब {show} का चित्र', 'Jawab {show} ka chitra'),
  idea: t3('Uses {idea}', '{idea} का उपयोग', '{idea} ka upyog'),
  needIdea: t3('Use {idea} in this task.', 'इस काम में {idea} लगाइए।', 'Is kaam mein {idea} lagaiye.'),
  caseL: t3('Hidden test {i}', 'छिपा टेस्ट {i}', 'Chhupa test {i}'),
  match: t3('Your picture matches {p} % (90 % is needed).', 'आपका चित्र {p} % मिलता है (90 % चाहिए)।', 'Aapka chitra {p} % milta hai (90 % chahiye).'),
  missing: t3(' Some lines are missing.', ' कुछ रेखाएँ छूट गई हैं।', ' Kuch lines chhoot gayi hain.'),
  extra: t3(' There are extra lines.', ' कुछ रेखाएँ ज़्यादा हैं।', ' Kuch lines zyada hain.'),
  colours: t3(' The colours are not right.', ' रंग सही नहीं हैं।', ' Rang sahi nahi hain.'),
  empty: t3('Nothing was drawn.', 'कुछ भी नहीं बना।', 'Kuch bhi nahi bana.'),
  wrongOut: t3('For the answers {show} the program should print "{want}", it printed "{got}".', 'जवाब {show} के लिए प्रोग्राम को "{want}" छापना चाहिए, इसने "{got}" छापा।', 'Jawab {show} ke liye program ko "{want}" chhapna chahiye, isne "{got}" chhapa.'),
  error: t3('The program stopped with an error{line}: {msg}', 'प्रोग्राम गड़बड़ी से रुक गया{line}: {msg}', 'Program error se ruk gaya{line}: {msg}'),
  noRun: t3('Python could not run the program: {msg}', 'Python प्रोग्राम नहीं चला सका: {msg}', 'Python program nahi chala saka: {msg}'),
  firstMain: t3('First make the program do at least half of the task.', 'पहले प्रोग्राम से कम से कम आधा काम कराइए।', 'Pehle program se kam se kam aadha kaam karaiye.'),
  tooLong: t3('The program is too long.', 'प्रोग्राम बहुत लंबा है।', 'Program bahut lamba hai.')
};
const fill = (msg, a = {}) => Object.fromEntries(['en', 'hi', 'hg'].map(l => [l, String(msg[l] || msg.en).replace(/\{(\w+)\}/g, (m, k) => {const x = a[k]; return x == null ? '' : typeof x === 'object' ? (x[l] || x.en || '') : String(x);})]));
const clip = (s, n = 80) => {s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s;};
const outputOf = events => finalPicture(events).output.filter(o => o.stream === 'out').map(o => o.text).join('');
const errorWhy = error => fill(M.error, {line: error.line ? ` (line ${error.line})` : '', msg: clip(error.message, 140)});

/** points for a picture: all of them when it passes, else a part for how close it is (half-matching earns nothing) */
function picturePoints(res, pts) {
  if (res.pass) return pts;
  const m = Math.min(res.precision ?? 0, res.recall ?? 0);
  return Math.floor(pts * 0.8 * Math.max(0, Math.min(1, (m - 0.5) / 0.4)));
}
function pictureWhy(res) {
  if (res.empty) return fill(M.empty);
  const p = Math.round(100 * Math.min(res.precision ?? 0, res.recall ?? 0));
  const base = fill(M.match, {p});
  const add = [];
  if ((res.recall ?? 0) < 0.9 || res.partsOk === false) add.push(M.missing);
  if ((res.precision ?? 0) < 0.9) add.push(M.extra);
  if (res.colourOk === false) add.push(M.colours);
  for (const a of add) for (const l of ['en', 'hi', 'hg']) base[l] += a[l];
  return base;
}

/** Checks a submission {code, mode, workspace} against a DUETBlox task. */
export async function checkBlox(task, sub, seed, run) {
  const t0 = Date.now();
  const code = typeof sub?.code === 'string' ? sub.code : '';
  const tests = [];
  const add = (id, pts, max, label, why) => tests.push({id, ok: pts === max, pts, max, label, why: pts === max ? null : why});
  const R = rng(seed);
  const ideaPts = task.idea ? (task.ideaPts ?? 30) : 0, main = 100 - ideaPts;
  const exec = async (input) => {
    if (code.length > MAX_CODE) return {fail: fill(M.tooLong)};
    try {const r = await run(code, {input, seed: seed % 100000}); return r;}
    catch (e) {return {fail: fill(M.noRun, {msg: clip(e?.message || e, 120)})};}
  };
  if (task.kind === 'draw') {
    const cases = task.inputs ? task.inputs(R) : [{input: '', show: ''}];
    const each = Math.floor(main / cases.length);
    for (let i = 0; i < cases.length; i++) {
      const c = cases[i], max = i === 0 ? main - each * (cases.length - 1) : each;
      const label = task.inputs ? fill(M.pictureCase, {show: c.show || c.input.trim().replace(/\n/g, ', ')}) : M.picture;
      const r = await exec(c.input);
      if (r.fail) {add('pic' + (i + 1), 0, max, label, r.fail); continue;}
      const items = finalPicture(r.events || []).items;
      const res = comparePictures(items, task.target(c), task.check || {});
      const got = picturePoints(res, max);
      add('pic' + (i + 1), got, max, label, r.error && !res.pass ? errorWhy(r.error) : pictureWhy(res));
    }
  } else {
    const cases = task.cases(R), each = Math.floor(main / cases.length);
    for (let i = 0; i < cases.length; i++) {
      const c = cases[i], max = i === 0 ? main - each * (cases.length - 1) : each;
      const label = fill(M.caseL, {i: i + 1});
      const r = await exec(c.input);
      if (r.fail) {add('case' + (i + 1), 0, max, label, r.fail); continue;}
      if (r.error) {add('case' + (i + 1), 0, max, label, errorWhy(r.error)); continue;}
      const j = task.judge(outputOf(r.events || []), c);
      add('case' + (i + 1), j.ok ? max : 0, max, label, fill(M.wrongOut, {show: c.show ?? c.input.trim(), want: clip(j.want, 60), got: clip(j.got || '', 60)}));
    }
  }
  if (ideaPts) {
    // the key idea counts only with a program that does at least half of the job (a loop that draws nothing earns nothing)
    const label = fill(M.idea, {idea: IDEA[task.idea]}), done = tests.reduce((s, x) => s + x.pts, 0);
    const uses = usesIdea(code, task.idea);
    add('idea', uses && done >= main / 2 ? ideaPts : 0, ideaPts, label, uses ? fill(M.firstMain) : fill(M.needIdea, {idea: IDEA[task.idea]}));
  }
  const score = Math.min(100, tests.reduce((s, x) => s + x.pts, 0));
  return {score, tests, cv: `blox-${DC_BLOX_ENGINE}.${task.v || 1}`, seed, ms: Date.now() - t0};
}
