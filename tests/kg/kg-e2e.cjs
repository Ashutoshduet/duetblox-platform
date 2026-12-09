// DUETBlox KG picture course, end to end in Chromium against a LOCAL copy of /duetblox/ (served on 127.0.0.1).
// The browser's proxy goes nowhere and every request that is not to 127.0.0.1 is aborted: no test reaches the live site.
// One part per run (each well under 3 minutes); the browser profile (PROFILE) keeps localStorage between parts, like a
// classroom tablet between two visits. Blocks are moved with real pointer events (mouse) and real touch events (CDP).
//   env BASE (http://127.0.0.1:<port>/duetblox/), PART, PROFILE, SHOTS, SRC (folder with src/kg/lessons.js)
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path'), {pathToFileURL} = require('url');
const {BASE, PART, PROFILE, SHOTS, SRC} = process.env;
const SPEED = Number(process.env.KGSPEED || 4);
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${!c && x !== '' ? '  ' + String(x).slice(0, 400) : ''}`); return c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open({viewport = {width: 1280, height: 800}, touch = false, persistent = true, scale = 1} = {}) {
  // (the offline worker is tested in the live-update check and the "offline" part; elsewhere it is blocked so every
  // part runs the files just deployed, not an older copy kept by the worker)
  const opts = {headless: true, viewport, hasTouch: touch, isMobile: touch && viewport.width < 900, deviceScaleFactor: scale, serviceWorkers: PART.startsWith('offline') ? 'allow' : 'block', proxy: {server: 'http://127.0.0.1:9', bypass: '127.0.0.1'}, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']};
  const ctx = persistent ? await chromium.launchPersistentContext(PROFILE, opts) : await (await chromium.launch(opts)).newContext(opts);
  // Build 18: every line the recorded voice says (voice.js marks it on <html data-kg-voice>), kept in window.__kgv
  await ctx.addInitScript(() => { window.__kgv = []; new MutationObserver(() => window.__kgv.push(document.documentElement.getAttribute('data-kg-voice'))).observe(document, {attributes: true, subtree: true, attributeFilter: ['data-kg-voice']}); });
  const blocked = [];
  await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname === '127.0.0.1') return route.continue(); blocked.push(u.href); return route.abort(); });
  const page = ctx.pages()[0] || await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => { errors.push(String(e.message)); console.log('  [page error] ' + String(e.message).slice(0, 200)); });
  const requests = [];
  page.on('request', (r) => { if (!r.url().startsWith('data:')) requests.push(r.url()); });
  return {ctx, page, blocked, errors, requests};
}
const shot = (page, n) => page.screenshot({path: path.join(SHOTS, n + '.png')}).catch((e) => console.log('  (screenshot failed ' + e.message + ')'));
const RUN = Date.now().toString(36);
async function gotoKG(page) {
  // (a new query each run: the page is never an older copy from the browser's HTTP cache after a redeploy)
  await page.goto(BASE + `?kgspeed=${SPEED}&run=${RUN}#/kg`);
  await page.waitForSelector('[data-kg-root]', {timeout: 60000});
}
async function center(page, sel) {
  const el = page.locator(sel).first();
  await el.waitFor({state: 'visible', timeout: 15000});
  // (scrollIntoViewIfNeeded would wait for pulsing buttons to stop moving; scroll only when it is off screen)
  await el.evaluate((e) => { const r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) e.scrollIntoView({block: 'center', inline: 'center'}); });
  const b = await el.boundingBox();
  if (!b) throw new Error('no box for ' + sel);
  return {x: b.x + b.width / 2, y: b.y + b.height / 2};
}
async function mouseDrag(page, fromSel, toSel) {
  const a = await center(page, fromSel), b = await center(page, toSel);
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  await page.mouse.move(a.x + 14, a.y - 10, {steps: 4});
  await page.mouse.move(b.x, b.y, {steps: 12});
  await page.mouse.up();
  await sleep(120);
}
let cdp = null;
async function touchDrag(page, fromSel, toSel) {
  cdp = cdp || await page.context().newCDPSession(page);
  const a = await center(page, fromSel), b = await center(page, toSel);
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: a.x, y: a.y}]});
  for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: a.x + (b.x - a.x) * i / 12, y: a.y + (b.y - a.y) * i / 12}]}); await sleep(16); }
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  await sleep(150);
}
async function tap(page, sel, touch) { const p = await center(page, sel); if (touch) await page.touchscreen.tap(p.x, p.y); else await page.mouse.click(p.x, p.y); await sleep(60); }
async function closeGoal(page) {
  // the start button keeps pulsing (an invitation for small children), so press it where it is, once the goal
  // picture has its size (a press on the picture itself plays the goal again)
  for (let i = 0; i < 4 && await page.locator('[data-kg-goal="big"]').count(); i++) { await sleep(350); await tap(page, '.kg-goal-ok'); await sleep(200); }
}
const palKey = (b) => `${b.type}:${b.choice || ''}`;
async function setNumber(page, at, want) {
  for (let i = 0; i < 6; i++) {
    const n = Number(await page.locator(`[data-kg-num="${at}"] b`).first().textContent());
    if (n === want) return true;
    await tap(page, `[data-kg-num="${at}"]`);
  }
  return false;
}
/** Build our solution with real drags, run it, return the stars shown (or null). */
async function solve(page, L, {touch = false, blocks = null, expectReward = true, run = true} = {}) {
  await page.waitForSelector(`[data-kg-lesson="${L.id}"]`, {timeout: 20000});
  await closeGoal(page);
  if (L.kind === 'tap') {
    for (const ev of L.trial) { const [x, y] = ev.slice(8).split(','); await tap(page, `[data-kg-stage="main"] [data-kg-balloon="${x},${y}"]`, touch); await sleep(700 / SPEED + 200); }
  } else {
    const sol = blocks || L.solution;
    const drag = touch ? touchDrag : mouseDrag;
    // start from an empty line: take away any starter blocks (drag them to the bin)
    for (let si = 0; si < L.strips.length; si++) {
      while (await page.locator(`[data-kg-strip="${si}"] [data-kg-blk="${si}:0"]`).count()) await drag(page, `[data-kg-strip="${si}"] [data-kg-blk="${si}:0"]`, '[data-kg-bin]');
    }
    for (let si = 0; si < sol.length; si++) {
      for (const [bi, b] of sol[si].entries()) {
        await drag(page, `[data-kg-pal="${palKey(b)}"]`, `[data-kg-slot="${si}"]`);
        if (b.type === 'repeat') {
          for (const [ci, c] of b.children.entries()) {
            await drag(page, `[data-kg-pal="${palKey(c)}"]`, `[data-kg-loop="${si}:${bi}"] .kg-slot-in`);
            if (c.value && c.value > 1) await setNumber(page, `${si}:${bi}:${ci}`, c.value);
          }
          await setNumber(page, `${si}:${bi}`, b.value);
        } else if (b.value && b.value > 1) await setNumber(page, `${si}:${bi}`, b.value);
      }
    }
    if (!run) return null;
    const flag = L.strips.some((s) => s.trigger === 'flag');
    if (flag) await tap(page, '[data-kg-play]', touch);
    for (const ev of (L.trial || []).filter((e) => e.startsWith('tap:'))) {
      await page.waitForSelector('[data-kg-running="0"]', {timeout: 30000});
      await sleep(200);
      await tap(page, `[data-kg-stage="main"] [data-kg-actor="${ev.slice(4)}"]`, touch);
      await sleep(300);
    }
  }
  if (!expectReward) { await page.waitForSelector('[data-kg-running="0"][data-kg-result]', {timeout: 40000}); return null; }
  const r = await page.waitForSelector('[data-kg-stars]', {timeout: 45000}).catch(() => null);
  if (!r) { await shot(page, `b10-noreward-${L.id}`); console.log('  (no reward; strips: ' + (await page.locator('.kg-strips').innerHTML().catch(() => '')).replace(/<svg.*?<\/svg>/g, '').slice(0, 600) + ')'); }
  return r ? Number(await r.getAttribute('data-kg-stars')) : null;
}
async function mapTotal(page) { return Number(await page.locator('[data-kg-total]').textContent()); }
async function toMap(page) { const m = page.locator('.kg-reward [aria-label="Map"]'); if (await m.count()) await m.click(); else await page.locator('.kg-topbar [data-kg-back]').click(); await page.waitForSelector('[data-kg-screen="map"]'); }
async function openStone(page, id) { await tap(page, `[data-kg-stone="${id}"]`); await page.waitForSelector(`[data-kg-lesson="${id}"]`); }
async function passGate(page) {
  await page.locator('.kg-adult-btn').first().click();
  await page.waitForSelector('.kg-gate');
  for (let i = 0; i < 2; i++) {
    const q = await page.locator('[data-kg-gate-q]').getAttribute('data-kg-gate-q');
    const [a, b] = q.split('x').map(Number);
    await page.locator(`[data-kg-answer="${a * b}"]`).click();
  }
  await page.waitForSelector('[data-kg-screen="adult"]', {timeout: 10000});
}


// ---------- Build 18 (KG 2.0) helpers ----------
const said = (page) => page.evaluate(() => window.__kgv || []);
async function heard(page, want, ms = 9000, from = 0) {   // a line the recorded voice said (e.g. 'clip:m.colour:en'), within ms (after the first `from` lines)
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if ((await said(page)).slice(from).includes(want)) return true; await sleep(150); }
  return false;
}
const saidCount = async (page) => (await said(page)).length;
async function leave(page) { await closeGoal(page); await page.locator('.kg-topbar .kg-map-btn').click(); await page.waitForSelector('[data-kg-screen="map"]'); }
async function seed(page, kg, stories) {   // a classroom tablet with these children (and stories) already on it
  await page.goto(BASE + `?run=${RUN}`); await page.waitForLoadState('domcontentloaded');
  await page.evaluate(([a, b]) => { localStorage.setItem('duetblox:kg:v1', JSON.stringify(a)); if (b) localStorage.setItem('duetblox:kg:stories:v1', JSON.stringify(b)); else localStorage.removeItem('duetblox:kg:stories:v1'); localStorage.setItem('duetjugnu.lang', 'en'); }, [kg, stories || null]);
  await gotoKG(page);
}
const kids = (extra = {}) => ({version: 1, current: 'lion-0', profiles: {'lion-0': {animal: 'lion', color: 0, stars: {}, created: 1}, 'cat-3': {animal: 'cat', color: 3, stars: {}, created: 2}}, settings: {lang: 'en', openAll: true, voiceOn: true, voiceLang: 'app'}, ...extra});
async function setLang(page, lang) { await page.locator(`[data-kg-lang="${lang}"]`).click(); await sleep(250); }
/** every button-like thing on the screen has a name a screen reader can say (aria-label, text, or a label) */
const unnamed = (page) => page.evaluate(() => [...document.querySelectorAll('.kg-root button, .kg-root [role="button"], .kg-root [role="radio"], .kg-root input')]
  .filter((e) => e.offsetParent !== null && !e.closest('[aria-hidden="true"]'))
  .filter((e) => !(e.getAttribute('aria-label') || '').trim() && !(e.innerText || '').trim() && !(e.labels && [...e.labels].some((l) => l.innerText.trim())))
  .map((e) => e.outerHTML.slice(0, 120)));
(async () => {
  const {LESSONS, UNITS} = await import(pathToFileURL(path.join(SRC, 'src/kg/lessons.js')).href);
  const byId = (id) => LESSONS.find((l) => l.id === id);
  let h;
  try {
    if (PART === 'flow') {
      fs.rmSync(PROFILE, {recursive: true, force: true});
      h = await open();
      const {page} = h;
      await gotoKG(page);
      ok('f1 #/kg opens the KG course full screen (no DUET Jugnu sidebar)', await page.locator('.app.kg-focus').count() === 1 && !(await page.locator('.sidebar').isVisible()));
      await page.waitForSelector('[data-kg-animal]');
      ok('f2 a new device asks for a picture straight away (no names, no typing): 12 animal pictures', await page.locator('[data-kg-animal]').count() === 12 && await page.locator('.kg-root input').count() === 0);
      await shot(page, 'b10-01-tablet-pick-avatar');
      await page.locator('[data-kg-animal="lion"]').click();
      await page.locator('[data-kg-color="0"]').click();
      await page.waitForSelector('[data-kg-screen="map"]');
      ok(`f3 lion avatar made; the unit map shows ${UNITS.length} picture units and ${LESSONS.length} lessons, 0 stars`, await page.locator('[data-kg-unit]').count() === UNITS.length && await page.locator('[data-kg-stone]').count() === LESSONS.length && await mapTotal(page) === 0 && LESSONS.length >= 75);
      ok('f4 only the first lesson is open', !(await page.locator('[data-kg-stone="w1"]').isDisabled()) && await page.locator('[data-kg-stone="w2"]').isDisabled());
      await shot(page, 'b10-02-tablet-map');
      await openStone(page, 'w1');
      const s1 = await solve(page, byId('w1'));
      ok('f5 warm-up 1: tapping the three balloons pops them; 3 stars', s1 === 3, s1);
      await sleep(1400); await shot(page, 'b10-03-tablet-reward');
      await toMap(page);
      ok('f6 back on the map: 3 stars, lesson 2 now open', await mapTotal(page) === 3 && !(await page.locator('[data-kg-stone="w2"]').isDisabled()));
      await openStone(page, 'w2');
      ok('f7 the lesson opens with the animated goal picture (big)', await page.locator('[data-kg-goal="big"]').count() === 1);
      await sleep(1500 / SPEED + 600); await shot(page, 'b10-04-tablet-goal-film');
      await closeGoal(page);
      const hand = await page.waitForSelector('[data-kg-hint="add"]', {timeout: 5000}).catch(() => null);
      ok('f8 after the goal, the hand shows the drag (palette block → code line)', Boolean(hand));
      await sleep(900); await shot(page, 'b10-05-tablet-hint-hand');
      await mouseDrag(page, '[data-kg-pal="right:"]', '[data-kg-slot="0"]');
      ok('f9 warm-up 2: one more arrow dragged with the mouse (pointer events) next to the starter arrow', await page.locator('[data-kg-strip="0"] [data-kg-blk]').count() === 2);
      await tap(page, '[data-kg-play]');
      const r2 = await page.waitForSelector('[data-kg-stars]', {timeout: 30000}).catch(() => null);
      ok('f9b …play: Zuni walks two squares to the mango tree – 3 stars', r2 && await r2.getAttribute('data-kg-stars') === '3');
      await page.locator('.kg-reward [aria-label="Next lesson"]').click();
      await page.waitForSelector('[data-kg-lesson="w3"]');
      await closeGoal(page);
      await tap(page, '[data-kg-play]');
      await page.waitForSelector('[data-kg-running="0"][data-kg-result="try"]', {timeout: 30000});
      ok('f10 warm-up 3 as given (one block too many): Zuni walks too far – no stars, no "wrong" text, a thinking wiggle', await page.locator('.kg-reward').count() === 0 && !/wrong/i.test(await page.locator('.kg-player').innerText()));
      await shot(page, 'b10-06-tablet-try-again');
      await mouseDrag(page, '[data-kg-blk="0:2"]', '[data-kg-bin]');
      ok('f11 dragging a block to the bin takes it away', await page.locator('[data-kg-strip="0"] [data-kg-blk]').count() === 2);
      await tap(page, '[data-kg-play]');
      const r3 = await page.waitForSelector('[data-kg-stars]', {timeout: 30000}).catch(() => null);
      ok('f12 …then play: the ball is reached, 3 stars', r3 && await r3.getAttribute('data-kg-stars') === '3');
      await toMap(page);
      await page.reload(); await page.waitForSelector('[data-kg-screen="map"]');
      ok('f13 after a reload the same child and the stars are still there (9 stars, w1–w3 with 3 stars each)', await mapTotal(page) === 9 && await page.locator('[data-kg-stone="w3"]').getAttribute('data-stars') === '3' && !(await page.locator('[data-kg-stone="u1-1"]').isDisabled()));
      ok('f14 no request left this computer', h.blocked.length === 0, h.blocked.slice(0, 3).join(' '));
    }
    if (PART === 'dbgtouch') {
      h = await open({viewport: {width: 1024, height: 768}, touch: true, persistent: false});
      const {page} = h;
      await page.addInitScript(() => { localStorage.setItem('duetblox:kg:v1', JSON.stringify({version: 1, current: 'cat-1', profiles: {'cat-1': {animal: 'cat', color: 1, stars: {w1: 3}, created: 1}}, settings: {lang: 'en', openAll: true}})); });
      await gotoKG(page);
      await openStone(page, process.env.LESSON || 'w2');
      const s = await solve(page, byId(process.env.LESSON || 'w2'), {touch: true});
      ok('touch solve ' + s, s === 3, s);
    }
    if (PART === 'avatars') {
      h = await open({viewport: {width: 1024, height: 768}, touch: true});
      const {page} = h;
      await gotoKG(page);
      await page.waitForSelector('[data-kg-screen="map"]');
      await tap(page, '[aria-label="Change child"]', true);
      await page.waitForSelector('[data-kg-profile="lion-0"]');
      await tap(page, '[data-kg-add]', true); await tap(page, '[data-kg-animal="elephant"]', true); await tap(page, '[data-kg-color="2"]', true);
      await page.waitForSelector('[data-kg-screen="map"]');
      ok('a1 a second child (elephant) starts with 0 stars and only the first lesson open', await mapTotal(page) === 0 && await page.locator('[data-kg-stone="w2"]').isDisabled());
      await openStone(page, 'w1');
      const s = await solve(page, byId('w1'), {touch: true});
      ok('a2 the elephant pops the balloons with touch taps: 3 stars', s === 3, s);
      await toMap(page);
      await openStone(page, 'w2');
      const s2 = await solve(page, byId('w2'), {touch: true});
      ok('a3 …and drags a block with a finger (touch events): 3 stars', s2 === 3, s2);
      await toMap(page);
      ok('a4 the elephant has 6 stars', await mapTotal(page) === 6);
      await tap(page, '[aria-label="Change child"]', true);
      await tap(page, '[data-kg-profile="lion-0"]', true);
      await page.waitForSelector('[data-kg-screen="map"]');
      ok('a5 back to the lion: still 9 stars – the two children do not mix', await mapTotal(page) === 9);
      const store = JSON.parse(await page.evaluate(() => localStorage.getItem('duetblox:kg:v1')));
      ok('a6 saved on this device only, per picture: lion w1–w3, elephant w1–w2', JSON.stringify(Object.keys(store.profiles['lion-0'].stars)) === '["w1","w2","w3"]' && JSON.stringify(Object.keys(store.profiles['elephant-2'].stars)) === '["w1","w2"]' && !JSON.stringify(store).match(/name|email|phone/i), JSON.stringify(store).slice(0, 300));
      await shot(page, 'b10-07-tablet-touch-map');
      ok('a7 no request left this computer', h.blocked.length === 0, h.blocked.slice(0, 3).join(' '));
    }
    if (PART === 'adult') {
      h = await open();
      const {page} = h;
      await gotoKG(page);
      await page.waitForSelector('[data-kg-screen="map"]');
      await page.locator('.kg-adult-btn').click();
      await page.waitForSelector('.kg-gate');
      const q = await page.locator('[data-kg-gate-q]').getAttribute('data-kg-gate-q');
      const [qa, qb] = q.split('x').map(Number);
      const wrong = (await page.locator('[data-kg-answer]').evaluateAll((els) => els.map((e) => Number(e.dataset.kgAnswer)))).find((n) => n !== qa * qb);
      ok('g1 the grown-up gate asks a written multiplication (in words, 4 picture-free answers)', /times/.test(await page.locator('.kg-gate-q').innerText()) && await page.locator('[data-kg-answer]').count() === 4);
      await page.locator(`[data-kg-answer="${wrong}"]`).click();
      ok('g2 a wrong answer locks the gate for 10 seconds (no guessing by tapping)', await page.locator('.kg-gate-wait').count() === 1 && await page.locator('[data-kg-answer]').count() === 0);
      await shot(page, 'b10-08-adult-gate');
      await page.locator('.kg-text-btn').click();
      await sleep(10500);
      await passGate(page);
      ok('g3 two right answers open the teacher and parent area', await page.locator('.kg-plan').count() > 0);
      ok('g4 lesson plans in English (goal, class activity, unplugged, what to say, Build 18: NCF-FS goals)', /Walk to the mango tree/.test(await page.locator('[data-kg-plan="u1-1"]').innerText()) && /Without a screen/.test(await page.locator('[data-kg-plan="u1-1"]').innerText()) && /CG-8/.test(await page.locator('[data-kg-plan="u1-1"] [data-kg-ncf]').innerText()));
      await page.locator('[data-kg-lang="hi"]').click();
      const hi = await page.locator('[data-kg-plan="u1-1"]').innerText();
      ok('g5 हिन्दी: the same plan in Hindi', /आम के पेड़ तक चलो/.test(hi) && /बिना स्क्रीन के/.test(hi), hi.slice(0, 120));
      await shot(page, 'b10-09-hindi-lesson-plans');
      await page.locator('[data-kg-lang="hg"]').click();
      ok('g6 Hinglish', /Aam ke ped tak chalo/.test(await page.locator('[data-kg-plan="u1-1"]').innerText()));
      await page.locator('[data-kg-lang="en"]').click();
      await page.locator('[data-kg-tabbtn="children"]').click();
      ok('g7 children and progress: both pictures with their stars', /9 stars/.test(await page.locator('[data-kg-child="lion-0"]').innerText()) && /6 stars/.test(await page.locator('[data-kg-child="elephant-2"]').innerText()));
      const reset = page.locator('[data-kg-child="elephant-2"] [data-kg-reset-child]');
      await reset.click(); await reset.click();
      ok('g8 reset one child (press twice): elephant back to 0, lion keeps 9', /0 stars/.test(await page.locator('[data-kg-child="elephant-2"]').innerText()) && /9 stars/.test(await page.locator('[data-kg-child="lion-0"]').innerText()));
      await page.locator('[data-kg-tabbtn="settings"]').click();
      await page.locator('[data-kg-openall]').check();
      ok('g9 settings: open all lessons for children', await page.locator('[data-kg-openall]').isChecked());
      const voiceNote = await page.locator('.kg-adult-section').innerText();
      ok('g9b Build 18: the recorded voice is on by default (works offline), with a voice language and a way to turn it off', /recorded voice/i.test(voiceNote) && await page.locator('[data-kg-voiceon]').isChecked() && await page.locator('[data-kg-voicelang]').count() === 4);
      await page.locator('[data-kg-tabbtn="print"]').click();
      await page.waitForSelector('[data-kg-print="u1"] .kg-sheet');
      const sheets = await page.locator('.kg-sheet').count();
      ok(`g10 print worksheets for a unit: ${sheets} pages (picture tasks, cut-out block cards, answer key)`, sheets >= 4);
      await page.emulateMedia({media: 'print'});
      const vis = await page.evaluate(() => ({tabs: getComputedStyle(document.querySelector('.kg-tabs')).visibility, sheet: getComputedStyle(document.querySelector('.kg-sheet')).visibility}));
      ok('g11 print view: only the worksheets print (the app around them is hidden)', vis.tabs === 'hidden' && vis.sheet === 'visible', JSON.stringify(vis));
      const pdf = await page.pdf({path: path.join(SHOTS, 'b10-print-unit1.pdf'), format: 'A4', printBackground: true}).catch((e) => { console.log('  (pdf: ' + e.message + ')'); return null; });
      const pages = pdf ? (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length : 0;
      ok(`g12 "Save as PDF" gives a ${pages}-page A4 PDF`, pages >= 4, pages);
      await page.emulateMedia({media: 'screen'});
      await shot(page, 'b10-10-print-preview');
      await page.locator('[data-kg-tabbtn="class"]').click();
      await page.locator('[data-kg-classpick]').selectOption('u3-1');
      await page.locator('[data-kg-classstart]').click();
      await page.waitForSelector('.kg-classbar');
      ok('g13 class mode opens lesson 3.1 with the teacher bar', await page.locator('[data-kg-lesson="u3-1"]').count() === 1);
      const sc = await solve(page, byId('u3-1'));
      ok('g14 in class mode a child drags a loop + hop on the big screen: 3 stars shown (not saved to any child)', sc === 3, sc);
      await page.locator('.kg-reward [aria-label="Next lesson"]').click();
      await page.waitForSelector('[data-kg-lesson="u3-2"]');
      await page.locator('.kg-classbar .kg-pill').nth(1).click();
      ok('g15 next lesson; "show the hand hint" works from the teacher bar', Boolean(await page.waitForSelector('[data-kg-hint]', {timeout: 5000}).catch(() => null)));
      await page.locator('.kg-classbar .kg-pill').nth(2).click();
      await page.waitForSelector('[data-kg-screen="adult"]');
      await page.locator('[data-kg-close]').click();
      await page.waitForSelector('[data-kg-screen="map"]');
      ok('g16 back to the children: with "open all" every lesson can be opened; the lion still has 9 stars', !(await page.locator('[data-kg-stone="u7-4"]').isDisabled()) && await mapTotal(page) === 9);
      ok('g17 no request left this computer', h.blocked.length === 0, h.blocked.slice(0, 3).join(' '));
    }
    if (PART.startsWith('units:')) {
      // every lesson of the given units, built by real mouse drags in child mode (lion, all lessons open)
      const units = PART.slice(6).split(',');
      h = await open();
      const {page} = h;
      await gotoKG(page);
      await page.waitForSelector('[data-kg-screen="map"]');
      await page.waitForLoadState('networkidle').catch(() => {});
      const before = h.requests.length;
      // Build 21: KGLESSONS=u2-1,u2-2,… runs only those lessons, so a unit fits in short calls on the owner's computer
      const pick = process.env.KGLESSONS ? new Set(process.env.KGLESSONS.split(',')) : null;
      for (const L of LESSONS.filter((l) => units.includes(l.unit) && (!pick || pick.has(l.id)))) {
        const t0 = Date.now();
        await openStone(page, L.id);
        if (L.scene.card) {
          // Build 12: the counting card's screen-reader name is the number and the thing, in the language of the moment
          // (switched here the way another tab does it: a storage event that DUET Jugnu follows)
          const say = (lang) => page.evaluate((l) => { localStorage.setItem('duetjugnu.lang', l); window.dispatchEvent(new StorageEvent('storage', {key: 'duetjugnu.lang'})); }, lang);
          const label = () => page.locator('.kg-countcard').first().getAttribute('aria-label');
          const en = await label(); await say('hi'); await sleep(300); const hi = await label(); await say('en'); await sleep(300);
          const want = {flower: ['flowers', 'फूल'], mango: ['mangoes', 'आम']}[L.scene.card.kind] || ['?', '?'];
          ok(`l ${L.id}: the counting card is read as "${L.scene.card.n} ${want[0]}" / "${L.scene.card.n} ${want[1]}"`, en === `${L.scene.card.n} ${want[0]}` && hi === `${L.scene.card.n} ${want[1]}`, `${en} · ${hi}`);
        }
        const s = await solve(page, L);
        ok(`l ${L.id}: built by dragging picture blocks, ran, checked automatically: ${s}★ (${((Date.now() - t0) / 1000).toFixed(1)} s)`, s === 3, s);
        if (L.id === 'u3-2') await shot(page, 'b10-11-tablet-loop-reward');
        await toMap(page);
      }
      // (Build 18: the only requests are the course's own recorded voice clips, GET from this website – nothing is sent)
      const other = h.requests.slice(before).filter((u) => !/^http:\/\/127\.0\.0\.1:\d+\/duetblox\/kg-voice\/(en|hi)\/[0-9a-f]{16}\.mp3$/.test(u));
      ok(`l no network request during the lessons but our own voice clips (${h.requests.length - before - other.length} clips, ${other.length} other)`, other.length === 0, other.slice(0, 3).join(' '));
      ok('l no page errors', h.errors.length === 0, h.errors.join(' | '));
    }
    if (PART === 'controls') {
      // Build 28: the five controls of every children's screen – Back, Delete (the bin) with Undo, Do it again,
      // Continue (Resume) after going back and after a reload
      h = await open();
      const {page} = h;
      await gotoKG(page);
      await page.waitForSelector('[data-kg-screen="map"]');
      ok('k1 the map has a big labelled Back and a Continue button', await page.locator('[data-kg-map-back]').isVisible() && await page.locator('[data-kg-resume]').isVisible());
      await openStone(page, 'u1-2');
      await page.waitForSelector('[data-kg-lesson="u1-2"]'); await closeGoal(page);
      const L = byId('u1-2'), first = L.solution[0][0];
      for (let si = 0; si < L.strips.length; si++) while (await page.locator(`[data-kg-strip="${si}"] [data-kg-blk="${si}:0"]`).count()) await mouseDrag(page, `[data-kg-strip="${si}"] [data-kg-blk="${si}:0"]`, '[data-kg-bin]');
      const count = () => page.locator('[data-kg-strip="0"] [data-kg-blk]').count();
      await mouseDrag(page, `[data-kg-pal="${palKey(first)}"]`, '[data-kg-slot="0"]');
      const one = await count();
      await page.locator('[data-kg-undo]').click(); await sleep(200);
      ok('k2 Undo takes back the block just added', one === 1 && await count() === 0, `${one} → ${await count()}`);
      await mouseDrag(page, `[data-kg-pal="${palKey(first)}"]`, '[data-kg-slot="0"]');
      await mouseDrag(page, `[data-kg-pal="${palKey(first)}"]`, '[data-kg-slot="0"]');
      await mouseDrag(page, '[data-kg-strip="0"] [data-kg-blk="0:1"]', '[data-kg-bin]');
      const afterBin = await count();
      await page.locator('[data-kg-undo]').click(); await sleep(200);
      ok('k3 Delete (into the bin) and Undo brings the block back', afterBin === 1 && await count() === 2, `${afterBin} → ${await count()}`);
      await tap(page, '[data-kg-play]'); await page.waitForSelector('[data-kg-running="0"][data-kg-result]', {timeout: 30000});
      await page.locator('[data-kg-reset]').click(); await sleep(300);
      ok('k4 Do it again puts the friends back to the start (the last try is cleared)', await page.locator('[data-kg-result=""]').count() === 1 && await count() === 2);
      ok('k5 Undo, Do it again and Back carry words under / beside their pictures', /Undo/.test(await page.locator('.kg-ctl').first().innerText()) && /Back/.test(await page.locator('.kg-topbar [data-kg-back]').innerText()));
      await page.locator('.kg-topbar [data-kg-back]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      await page.locator('[data-kg-resume]').click(); await page.waitForSelector('[data-kg-lesson]'); await closeGoal(page);
      ok('k6 Back goes to the map, Continue opens the last lesson with the blocks the child left', await page.locator('[data-kg-lesson="u1-2"]').count() === 1 && await count() === 2, await count());
      await page.reload(); await page.waitForSelector('[data-kg-screen="map"]', {timeout: 30000});
      await page.locator('[data-kg-resume]').click(); await page.waitForSelector('[data-kg-lesson]'); await closeGoal(page);
      ok('k7 after a reload, Continue still opens that lesson with its blocks', await page.locator('[data-kg-lesson="u1-2"]').count() === 1 && await count() === 2, await count());
      await page.locator('.kg-topbar [data-kg-back]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      await page.locator('[data-kg-map-back]').click(); await page.waitForSelector('[data-kg-screen="picker"]');
      await page.locator('[data-kg-leave]').click(); await sleep(800);
      ok('k8 Back on the map → the children\'s pictures; Back there → DUET Jugnu\'s Workspace', /#\/home$/.test(page.url()) && !(await page.locator('[data-kg-root]').count()), page.url());
      ok('k9 no request left this computer, no page errors', h.blocked.length === 0 && h.errors.length === 0, [...h.blocked, ...h.errors].slice(0, 2).join(' | '));
    }
    if (PART === 'mistakes') {
      h = await open();
      const {page} = h;
      await gotoKG(page);
      await page.waitForSelector('[data-kg-screen="map"]');
      const total0 = await mapTotal(page);
      await openStone(page, 'u1-2');
      await solve(page, byId('u1-2'), {blocks: [byId('u1-2').check.partial[0]], expectReward: false});
      ok('m1 partly right (2 of 4 steps): no stars, Zuni stops halfway and thinks', await page.locator('.kg-reward').count() === 0 && await page.locator('[data-kg-result="try"]').count() === 1);
      await tap(page, '[data-kg-play]');
      await page.waitForSelector('[data-kg-running="0"][data-kg-result="try"]', {timeout: 30000});
      const hint = await page.waitForSelector('[data-kg-hint="add"]', {timeout: 8000}).catch(() => null);
      ok('m2 after a second try the hand shows which block to add (kind help, never "wrong")', Boolean(hint));
      await shot(page, 'b10-12-tablet-hint-after-tries');
      await toMap(page);
      await openStone(page, 'u3-2');
      await solve(page, byId('u3-2'), {blocks: [[{type: 'right', value: 1}, {type: 'right', value: 1}, {type: 'right', value: 1}, {type: 'right', value: 1}]], expectReward: true});
      ok('m3 the long way (4 single arrows instead of a loop) passes with fewer stars (2★), so the loop is worth it', await page.locator('[data-kg-stars]').getAttribute('data-kg-stars') === '2');
      await toMap(page);
      await openStone(page, 'u5-3');
      await solve(page, byId('u5-3'), {blocks: byId('u5-3').check.over, expectReward: false});
      ok('m4 counting: 5 mangoes instead of exactly 4 is not accepted', await page.locator('[data-kg-result="try"]').count() === 1);
      await toMap(page);
      ok('m5 the lion keeps its best stars (a worse try never lowers them)', await mapTotal(page) >= total0);
      // free play after a lesson: the same place, more picture blocks, nothing is checked
      await openStone(page, 'u1-6');
      await solve(page, byId('u1-6'));
      await page.locator('.kg-reward [aria-label="Free play"]').click();
      await page.waitForSelector('.kg-mode-free');
      const pal = await page.locator('.kg-pal').count();
      ok(`m7 free play opens with the child's program and more picture blocks (${pal} instead of ${byId('u1-6').palette.length})`, pal > byId('u1-6').palette.length && await page.locator('[data-kg-strip="0"] [data-kg-blk]').count() === 4);
      await mouseDrag(page, '[data-kg-pal="left:"]', '[data-kg-slot="0"]');
      await tap(page, '[data-kg-play]');
      await page.waitForSelector('[data-kg-running="0"]', {timeout: 30000}); await sleep(300);
      ok('m8 free play runs anything without a check or stars', await page.locator('.kg-reward').count() === 0 && (await page.locator('.kg-player').getAttribute('data-kg-result')) === '');
      await shot(page, 'b10-13-tablet-free-play');
      await page.locator('[aria-label="Back to the lesson"]').click();
      await page.waitForSelector('.kg-mode-child[data-kg-lesson="u1-6"]');
      ok('m6 no request left this computer, no page errors', h.blocked.length === 0 && h.errors.length === 0, h.blocked.concat(h.errors).slice(0, 3).join(' '));
    }
    if (PART === 'junior') {
      h = await open();
      const {page} = h;
      await gotoKG(page);
      await page.waitForSelector('[data-kg-screen="map"]');
      await passGate(page);
      await page.locator('[data-kg-plan="u1-6"] [data-kg-openjunior]').click();
      await page.waitForURL(/#\/junior$/, {timeout: 30000});
      const title = await page.locator('input[aria-label="Titli Blocks project title"]').inputValue({timeout: 30000});
      ok('j1 "Open in Titli Blocks": the lesson (characters + our answer) opens in the full Titli Blocks editor', /^KG u1-6/.test(title), title);
      const blocks = await page.locator('[data-junior-block-id]').count();
      ok(`j2 the KG picture blocks became ${blocks} Titli Blocks (right, right, up, up)`, blocks === 4, blocks);
      await page.locator('[data-junior-kg]').click();
      await page.waitForURL(/#\/kg$/);
      ok('j3 Titli Blocks has a "KG course" button back to the picture course', await page.locator('[data-kg-root]').count() === 1);
      ok('j4 no request left this computer', h.blocked.length === 0, h.blocked.slice(0, 3).join(' '));
    }
    if (PART === 'offline') {
      // the browser profile of the live-update check (offline pack of the NEW version prepared), network off
      h = await open();
      const {page, ctx} = h;
      await ctx.setOffline(true);
      await gotoKG(page);
      const st = await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration(new URL('./', location.href).href);
        const w = navigator.serviceWorker.controller || reg?.active; if (!w) return null;
        return new Promise((done) => { const ch = new MessageChannel(); ch.port1.onmessage = (e) => done(e.data); w.postMessage({type: 'STATUS'}, [ch.port2]); setTimeout(() => done(null), 15000); });
      });
      ok(`o1 no network, server stopped: the KG course opens from the offline pack (${st && st.version}, ${st && st.files} files)`, st && st.ready && st.version === process.env.NEW, JSON.stringify(st));
      await page.waitForSelector('[data-kg-animal]', {timeout: 30000});
      await page.locator('[data-kg-animal="panda"]').click(); await page.locator('[data-kg-color="4"]').click();
      await page.waitForSelector('[data-kg-screen="map"]');
      await openStone(page, 'w1');
      const s1 = await solve(page, byId('w1'));
      await toMap(page);
      await openStone(page, 'w2');
      const s2 = await solve(page, byId('w2'));
      ok('o2 offline: a child picks a picture and does two lessons (tap, drag): 3★ + 3★', s1 === 3 && s2 === 3, `${s1} ${s2}`);
      await toMap(page);
      await page.reload(); await page.waitForSelector('[data-kg-screen="map"]', {timeout: 30000});
      ok('o3 offline reload: the stars are still there', await mapTotal(page) === 6);
      await shot(page, 'b10-offline-map');
      ok('o4 nothing was requested from outside', h.blocked.length === 0, h.blocked.slice(0, 3).join(' '));
    }
    if (PART.startsWith('shots')) {
      // screenshots for people: phone portrait/landscape, tablet, 1920×1080 panel, Hindi
      const set = PART.split(':')[1];
      const sizes = {phone: [{width: 390, height: 844}, true, 2], phoneland: [{width: 844, height: 390}, true, 2], tablet: [{width: 1280, height: 800}, true, 1], panel: [{width: 1920, height: 1080}, true, 1]};
      const [viewport, touch, scale] = sizes[set];
      h = await open({viewport, touch, scale});
      const {page} = h;
      await gotoKG(page);
      await page.waitForSelector('[data-kg-screen="map"]');
      await shot(page, `b10-${set}-map`);
      const lessonFor = {phone: 'u3-5', phoneland: 'u4-4', tablet: 'u6-5', panel: 'u5-4'}[set];
      await openStone(page, lessonFor);
      await sleep(2500 / SPEED + 500);
      await shot(page, `b10-${set}-goal`);
      const L = byId(lessonFor);
      await closeGoal(page); await sleep(400);
      await shot(page, `b10-${set}-hand-hint`);
      let perf = null;
      if (set === 'tablet') {
        // a low-end tablet: the CPU slowed down 4×; long tasks are counted while the child builds and runs the lesson
        const c = await page.context().newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', {rate: 4});
        await page.evaluate(() => { window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(Math.round(e.duration)); }).observe({type: 'longtask', buffered: false}); });
        perf = c;
      }
      const s = await solve(page, L, {touch});
      if (perf) {
        const long = await page.evaluate(() => window.__long);
        await perf.send('Emulation.setCPUThrottlingRate', {rate: 1});
        ok(`s tablet with a 4× slower CPU: building and running the lesson had ${long.length} long tasks (longest ${Math.max(0, ...long)} ms)`, Math.max(0, ...long) < 400, long.join(','));
      }
      ok(`s ${set} ${viewport.width}×${viewport.height}: lesson ${lessonFor} solved by ${touch ? 'touch' : 'mouse'} drags: ${s}★`, s === 3, s);
      await sleep(1400); await shot(page, `b10-${set}-reward`);
      if (set === 'panel') {
        await toMap(page);
        await passGate(page);
        await page.locator('[data-kg-tabbtn="class"]').click();
        await page.locator('[data-kg-classpick]').selectOption('u6-3');
        await page.locator('[data-kg-classstart]').click();
        await page.waitForSelector('.kg-classbar'); await closeGoal(page);
        await shot(page, 'b10-panel-class-mode');
        const sc = await solve(page, byId('u6-3'), {touch: true});
        ok('s panel class mode: two-character tap lesson solved on the big screen by touch: ' + sc + '★', sc === 3, sc);
        await sleep(1400); await shot(page, 'b10-panel-class-reward');
      }
      if (set === 'tablet') {
        await toMap(page);
        await passGate(page);
        await page.locator('[data-kg-lang="hi"]').click();
        await page.locator('[data-kg-tabbtn="print"]').click();
        await page.waitForSelector('.kg-sheet');
        await shot(page, 'b10-hindi-print-sheets');
        await page.locator('[data-kg-tabbtn="settings"]').click();
        await shot(page, 'b10-hindi-settings');
        await page.locator('[data-kg-lang="en"]').click();
      }
      if (set === 'phone') {
        await toMap(page);
        await passGate(page);
        await page.locator('[data-kg-lang="hi"]').click();
        await shot(page, 'b10-phone-hindi-plans');
        await page.locator('[data-kg-lang="en"]').click();
      }
      const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      ok(`s ${set}: no sideways page scroll`, !wide);
      ok(`s ${set}: no request left this computer, no page errors`, h.blocked.length === 0 && h.errors.length === 0, h.blocked.concat(h.errors).slice(0, 3).join(' '));
    }

    // ======================= Build 18: KG 2.0 =======================
    if (PART === 'voice') {
      fs.rmSync(PROFILE, {recursive: true, force: true});
      h = await open();
      const {page} = h;
      const got = [];
      page.on('response', (r) => { if (r.url().includes('/kg-voice/')) got.push([new URL(r.url()).pathname, r.status()]); });
      await gotoKG(page);
      await page.waitForSelector('[data-kg-animal]');
      ok('v0 nothing is said before a child touches the screen (no autoplay)', (await said(page)).length === 0);
      await tap(page, '[data-kg-animal="lion"]');
      ok('v1 a new child taps an animal and hears "Now choose a colour" – our recorded English clip', await heard(page, 'clip:m.colour:en'));
      await tap(page, '[data-kg-color="0"]');
      await page.waitForSelector('[data-kg-screen="map"]');
      ok('v2 …"Hello, friend! Let\'s play." when the picture is made', await heard(page, 'clip:m.hello:en'));
      await openStone(page, 'w1');
      ok('v3 a lesson says what to do (w1: pop the balloons)', await heard(page, 'clip:L.w1:en'));
      const s1 = await solve(page, byId('w1'));
      ok('v4 …and "Wonderful! Three stars!" after 3 stars', s1 === 3 && await heard(page, 'clip:w.3:en'));
      await toMap(page);
      await openStone(page, 'w2'); await closeGoal(page);
      await tap(page, '[data-kg-play]');
      await page.waitForSelector('[data-kg-running="0"][data-kg-result="try"]', {timeout: 30000});
      ok('v5 a try that is not right yet (w2 as given): "Almost! Try again." (never "wrong")', await heard(page, 'clip:t.again:en'));
      await page.locator('.kg-topbar [data-kg-back]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      ok('v6 every clip came from this website\'s own kg-voice folder, all found (200)', got.length >= 5 && got.every(([u, st]) => /^\/duetblox\/kg-voice\/(en|hi)\/[0-9a-f]{16}\.mp3$/.test(u) && st === 200), JSON.stringify(got.slice(0, 4)));
      // हिन्दी and Hinglish (the Hindi voice; Hinglish has its own words)
      await passGate(page); await setLang(page, 'hi'); await page.locator('[data-kg-close]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      let mark = await saidCount(page);
      await openStone(page, 'w2');
      ok('v7 हिन्दी: the lesson line in Hindi (hi-IN voice)', await heard(page, 'clip:L.w2:hi', 9000, mark));
      await leave(page);
      await passGate(page); await setLang(page, 'hg'); await page.locator('[data-kg-close]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      const before = got.length;
      mark = await saidCount(page);
      await openStone(page, 'w2');
      ok('v8 Hinglish: its own line, said by the Hindi voice (file in kg-voice/hi/)', await heard(page, 'clip:L.w2:hg', 9000, mark) && got.slice(before).some(([u]) => u.includes('/kg-voice/hi/')));
      await leave(page);
      // the adult picks English for the voice while the app stays in Hinglish, then turns the voice off
      await passGate(page);
      await page.locator('[data-kg-tabbtn="settings"]').click();
      await page.locator('[data-kg-voicelang="en"]').click();
      await page.locator('[data-kg-openall]').check();
      await page.locator('[data-kg-close]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      mark = await saidCount(page);
      await openStone(page, 'u1-4');
      ok('v9 the voice language set by the adult (English) is used, though the app is in Hinglish', await heard(page, 'clip:L.u1-4:en', 9000, mark));
      await leave(page);
      await passGate(page);
      await page.locator('[data-kg-tabbtn="settings"]').click();
      await page.locator('[data-kg-voiceon]').uncheck();
      const off = JSON.parse(await page.evaluate(() => localStorage.getItem('duetblox:kg:v1'))).settings;
      await page.locator('[data-kg-close]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      const n0 = (await said(page)).length;
      await openStone(page, 'u1-1'); await sleep(2500);
      ok('v10 voice off: nothing is said (the setting is kept on this device)', off.voiceOn === false && (await said(page)).length === n0, JSON.stringify(off));
      await leave(page);
      await passGate(page);
      await page.locator('[data-kg-tabbtn="settings"]').click();
      await page.locator('[data-kg-voiceon]').check(); await page.locator('[data-kg-voicelang="app"]').click(); await setLang(page, 'en');
      await page.locator('[data-kg-close]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      // a missing clip: the device's own OFFLINE voice says it (a fake one here); without one, nothing (pictures carry on)
      await page.route('**/kg-voice/**', (r) => r.fulfill({status: 404, body: 'not here'}));
      await page.evaluate(() => {
        window.__tts = [];
        const voices = [{lang: 'en-IN', localService: true, name: 'Device English'}];
        Object.defineProperty(window, 'speechSynthesis', {configurable: true, value: {speaking: false, getVoices: () => voices, cancel() {}, speak(u) { window.__tts.push(u.text); }, addEventListener() {}, removeEventListener() {}}});
        window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };   // (a real one only takes a real voice)
      });
      await openStone(page, 'u1-2');
      ok('v11 a missing clip: the device\'s own offline voice says the line instead', await heard(page, 'tts:L.u1-2:en') && (await page.evaluate(() => window.__tts)).includes('The ball is far away. Count the squares and walk to the ball.'));
      await leave(page);
      await page.evaluate(() => { Object.defineProperty(window, 'speechSynthesis', {configurable: true, value: {getVoices: () => [{lang: 'en-US', localService: false}], cancel() {}, speak() { window.__tts.push('SENT'); }}}); });
      await openStone(page, 'u1-3');
      ok('v12 …and a voice that would send the text away is never used (nothing is said, pictures carry on)', await heard(page, 'none:L.u1-3:en') && !(await page.evaluate(() => window.__tts)).includes('SENT'));
      await page.unroute('**/kg-voice/**');
      ok('v13 no request left this computer, no page errors', h.blocked.length === 0 && h.errors.length === 0, h.blocked.concat(h.errors).slice(0, 3).join(' '));
    }
    if (PART === 'story') {
      fs.rmSync(PROFILE, {recursive: true, force: true});
      h = await open({viewport: {width: 1280, height: 800}, touch: true});
      const {page} = h;
      await seed(page, kids());
      await page.waitForSelector('[data-kg-screen="map"]');
      await tap(page, '[data-kg-stories]', true);
      await page.waitForSelector('[data-kg-screen="stories"]');
      ok('s1 the theatre button on the map opens this child\'s story shelf (empty: just a big plus); "Your stories!" is said', await page.locator('[data-kg-story-open]').count() === 0 && await page.locator('[data-kg-story-new]').count() === 1 && await heard(page, 'clip:st.shelf:en'));
      await shot(page, 'b18-story-shelf-empty');
      await tap(page, '[data-kg-story-new]', true);
      await page.waitForSelector('[data-kg-screen="story-place"]');
      ok(`s2 choose a place: ${await page.locator('[data-kg-place]').count()} round picture windows, no words`, await page.locator('[data-kg-place]').count() === 10 && /^\s*$/.test(await page.locator('.kg-place-grid').innerText()));
      await shot(page, 'b18-story-place');
      await tap(page, '[data-kg-place="farm"]', true);
      await page.waitForSelector('[data-kg-screen="story-cast"]');
      for (const a of ['cow', 'parrot']) await tap(page, `[data-kg-cast="${a}"]`, true);
      for (const a of ['frog', 'tiger']) await tap(page, `[data-kg-cast="${a}"]`, true);
      ok('s3 choose friends: at most three (a fourth is not taken)', await page.locator('.kg-cast.kg-on').count() === 3);
      await tap(page, '[data-kg-cast="frog"]', true);
      await shot(page, 'b18-story-cast');
      await tap(page, '[data-kg-cast-ok]', true);
      await page.waitForSelector('[data-kg-screen="story-make"]');
      ok('s4 the story opens with one line per friend (cow, parrot) and the story blocks', await page.locator('[data-kg-strip]').count() === 2 && await page.locator('.kg-pal').count() >= 14);
      await touchDrag(page, '[data-kg-pal="right:"]', '[data-kg-slot="0"]');
      await touchDrag(page, '[data-kg-pal="right:"]', '[data-kg-slot="0"]');
      await touchDrag(page, '[data-kg-pal="hop:"]', '[data-kg-slot="0"]');
      await touchDrag(page, '[data-kg-pal="sound:drum"]', '[data-kg-slot="1"]');
      await touchDrag(page, '[data-kg-pal="spin:"]', '[data-kg-slot="1"]');
      await tap(page, '[data-kg-start="1"]', true);
      ok('s5 a tap on the parrot\'s start picture switches it to "tap on the friend"', await page.locator('[data-kg-start="1"]').getAttribute('data-kg-trigger') === 'tap');
      await shot(page, 'b18-story-make');
      await tap(page, '[data-kg-play]', true);
      const ran = await page.waitForSelector('[data-kg-running="1"]', {timeout: 5000}).catch(() => null);
      await sleep(250);
      await tap(page, '[data-kg-play]', true);
      const stopped = await page.waitForSelector('[data-kg-running="0"]', {timeout: 3000}).catch(() => null);
      ok('s6 play and stop: the green button plays the story, the same button (now red) stops it', Boolean(ran) && Boolean(stopped));
      await tap(page, '[data-kg-play]', true);
      await page.waitForSelector('[data-kg-running="0"]', {timeout: 30000}); await sleep(200);
      ok('s7 the story played to the end: "The end! Clap, clap!"', await heard(page, 'clip:st.end:en'));
      const spin = () => page.locator('[data-kg-stage="main"] [data-kg-actor="a1"] .kg-spin').evaluate((e) => e.style.transform);
      const spin0 = await spin();
      await tap(page, '[data-kg-stage="main"] [data-kg-actor="a1"]', true);
      await sleep(1500); await page.waitForSelector('[data-kg-running="0"]', {timeout: 30000});
      ok('s8 tapping the parrot runs its own line (its drum and spin)', spin0 !== await spin(), `${spin0} -> ${await spin()}`);
      await tap(page, '.kg-topbar .kg-map-btn', true);
      await page.waitForSelector('[data-kg-screen="stories"]');
      ok('s9 back on the shelf: the story is there; "Your story is saved." was said', await page.locator('[data-kg-story-open]').count() === 1 && await heard(page, 'clip:st.saved:en'));
      await shot(page, 'b18-story-shelf');
      await page.reload(); await page.waitForSelector('[data-kg-screen="map"]');
      const raw = JSON.parse(await page.evaluate(() => localStorage.getItem('duetblox:kg:stories:v1')));
      const mine = raw.profiles['lion-0'] || [];
      ok('s10 saved on this device for the lion only: farm, cow + parrot, their blocks and the tap start – no names', mine.length === 1 && !raw.profiles['cat-3'] && mine[0].place === 'farm' && mine[0].cast.join() === 'cow,parrot' && mine[0].triggers.join() === 'flag,tap' && mine[0].program.scripts[0].blocks.length === 3 && mine[0].program.scripts[1].blocks.length === 2 && !/name|email|phone/i.test(JSON.stringify(raw)), JSON.stringify(mine).slice(0, 300));
      await tap(page, '[aria-label="Change child"]', true); await tap(page, '[data-kg-profile="cat-3"]', true);
      await page.waitForSelector('[data-kg-screen="map"]'); await tap(page, '[data-kg-stories]', true); await page.waitForSelector('[data-kg-screen="stories"]');
      ok('s11 the cat\'s shelf is empty (stories are per child); no delete button anywhere on the children\'s screens', await page.locator('[data-kg-story-open]').count() === 0 && await page.locator('[data-kg-delstory]').count() === 0);
      await tap(page, '.kg-screen-top .kg-map-btn', true); await page.waitForSelector('[data-kg-screen="map"]');
      // delete is behind the grown-up gate
      await passGate(page);
      await page.locator('[data-kg-tabbtn="children"]').click();
      const del = page.locator('[data-kg-child="lion-0"] [data-kg-delstory]');
      ok('s12 behind the gate, the lion\'s story is listed with a delete button', await del.count() === 1);
      await shot(page, 'b18-adult-children-stories');
      await del.click(); await del.click();
      const left = JSON.parse(await page.evaluate(() => localStorage.getItem('duetblox:kg:stories:v1')));
      ok('s13 delete (press twice to confirm): the story is gone from this device', !(left.profiles['lion-0'] || []).length);
      await page.locator('[data-kg-close]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      // a full shelf: no plus, a lock; the child is told to ask a grown-up
      const full = {version: 1, profiles: {'cat-3': Array.from({length: 6}, (_, i) => ({id: `sfull${i}`, place: 'pond', cast: ['frog'], triggers: ['flag'], program: {scripts: [{blocks: [{type: 'hop'}]}]}, updated: i}))}};
      await page.evaluate((x) => localStorage.setItem('duetblox:kg:stories:v1', JSON.stringify(x)), full);
      await page.reload(); await page.waitForSelector('[data-kg-screen="map"]');
      await tap(page, '[data-kg-stories]', true); await page.waitForSelector('[data-kg-screen="stories"]');
      await tap(page, '[data-kg-story-full]', true);
      ok('s14 six stories: the shelf is full (a lock instead of the plus; "ask a grown-up" is said)', await page.locator('[data-kg-story-open]').count() === 6 && await page.locator('[data-kg-story-new]').count() === 0 && await heard(page, 'clip:st.full:en'));
      await tap(page, '[data-kg-story-open="sfull2"]', true); await page.waitForSelector('[data-kg-screen="story-make"]');
      ok('s15 an old story opens with its blocks', await page.locator('[data-kg-strip="0"] [data-kg-blk]').count() === 1);
      ok('s16 no request left this computer, no page errors', h.blocked.length === 0 && h.errors.length === 0, h.blocked.concat(h.errors).slice(0, 3).join(' '));
    }
    if (PART === 'turns') {
      fs.rmSync(PROFILE, {recursive: true, force: true});
      h = await open({viewport: {width: 1920, height: 1080}, touch: true});
      const {page} = h;
      await seed(page, kids({current: null, settings: {lang: 'en', openAll: false, voiceOn: true, voiceLang: 'app'}}));
      await page.waitForSelector('[data-kg-screen="picker"]');
      await tap(page, '[data-kg-pair]', true);
      await tap(page, '[data-kg-profile="lion-0"]', true);
      ok('t1 "two friends": tap the first picture (it gets a mark)…', await page.locator('[data-kg-profile="lion-0"].kg-picked').count() === 1 && await heard(page, 'clip:p.choose:en'));
      await shot(page, 'b18-panel-pair-pick');
      await tap(page, '[data-kg-profile="cat-3"]', true);
      await page.waitForSelector('[data-kg-screen="turns"]');
      ok('t2 …then the second: one board, the lion starts at the first lesson; the frame is the lion\'s colour', await page.locator('[data-kg-turn="lion-0"][data-kg-turn-lesson="w1"]').count() === 1 && await page.locator('.kg-turn-kid.kg-on[data-kg-turnkid="lion-0"]').count() === 1 && await heard(page, 'clip:p.start:en'));
      await sleep(1700); await shot(page, 'b18-panel-turn-lion');
      const s1 = await solve(page, byId('w1'), {touch: true});
      await page.locator('.kg-reward [aria-label="Next lesson"]').click();
      await page.waitForSelector('[data-kg-turn="cat-3"][data-kg-turn-lesson="w1"]');
      ok('t3 the lion pops the balloons (3★); then it is the cat\'s turn on the same lesson ("Cat\'s turn!")', s1 === 3 && await heard(page, 'clip:p.turn.cat:en'));
      await sleep(1700); await shot(page, 'b18-panel-turn-cat');
      const s2 = await solve(page, byId('w1'), {touch: true});
      await page.locator('.kg-reward [aria-label="Next lesson"]').click();
      await page.waitForSelector('[data-kg-turn="cat-3"][data-kg-turn-lesson="w2"]');
      ok('t4 the cat plays too (3★); the next lesson starts with the cat (the other child)', s2 === 3);
      await tap(page, '[data-kg-swap]', true);
      await page.waitForSelector('[data-kg-turn="lion-0"][data-kg-turn-lesson="w2"]');
      ok('t5 the swap button gives the turn to the friend', true);
      const st = JSON.parse(await page.evaluate(() => localStorage.getItem('duetblox:kg:v1')));
      ok('t6 each child keeps their own stars (lion w1 3★, cat w1 3★, nobody has w2 yet)', st.profiles['lion-0'].stars.w1 === 3 && st.profiles['cat-3'].stars.w1 === 3 && !st.profiles['lion-0'].stars.w2 && !st.profiles['cat-3'].stars.w2);
      const frame = await page.locator('.kg-turns').evaluate((e) => getComputedStyle(e).boxShadow);
      ok('t7 the panel frame shows whose turn it is in that child\'s colour', /rgb/.test(frame), frame);
      await tap(page, '.kg-topbar .kg-map-btn', true);
      await page.waitForSelector('[data-kg-screen="picker"]');
      ok('t8 the home button ends the turns (back to the pictures)', true);
      ok('t9 no request left this computer, no page errors', h.blocked.length === 0 && h.errors.length === 0, h.blocked.concat(h.errors).slice(0, 3).join(' '));
    }
    if (PART === 'ncf') {
      fs.rmSync(PROFILE, {recursive: true, force: true});
      h = await open();
      const {page} = h;
      await seed(page, kids({profiles: {'lion-0': {animal: 'lion', color: 0, stars: {w1: 3, w2: 3, w3: 2, 'u1-1': 3, 'u1-2': 2, 'u1-3': 3}, last: 'u1-3', created: 1}}}), {version: 1, profiles: {'lion-0': [{id: 'sone', place: 'farm', cast: ['cow'], triggers: ['flag'], program: {scripts: [{blocks: [{type: 'hop'}]}]}}]}});
      await page.waitForSelector('[data-kg-screen="map"]');
      await passGate(page);
      let all = 0, tagged = 0;
      for (const u of UNITS) {
        await page.locator('.kg-chips .kg-chip').nth(UNITS.indexOf(u)).click();
        all += await page.locator('.kg-plan').count(); tagged += await page.locator('.kg-plan [data-kg-ncf] .kg-ncf-goal').evaluateAll((els) => new Set(els.map((e) => e.closest('[data-kg-plan]').dataset.kgPlan)).size);
      }
      ok(`n1 every lesson plan shows its NCF-FS goals (${tagged} of ${all})`, all === LESSONS.length && tagged === all);
      await page.locator('.kg-chips .kg-chip').nth(1).click();
      const en = await page.locator('[data-kg-plan="u1-1"] [data-kg-ncf]').innerText();
      await setLang(page, 'hi'); const hi = await page.locator('[data-kg-plan="u1-1"] [data-kg-ncf]').innerText();
      await setLang(page, 'hg'); const hg = await page.locator('[data-kg-plan="u1-1"] [data-kg-ncf]').innerText();
      ok('n2 the goals in English, हिन्दी and Hinglish (CG-8 numbers, shapes and space · C-8.12 …)', /CG-8/.test(en) && /Numbers, shapes and space/.test(en) && /C-8\.12/.test(en) && /संख्या, आकार और जगह/.test(hi) && /Number, shape aur jagah/.test(hg), [en, hi, hg].map((x) => x.slice(0, 60)).join(' | '));
      await shot(page, 'b18-hinglish-plan-ncf');
      await setLang(page, 'en');
      await page.locator('[data-kg-matlink="u1-1"]').click();
      ok('n3 an arrows-only lesson plan links to the floor mat and arrow cards', await page.locator('[data-kg-mat-tab]').count() === 1);
      await page.locator('[data-kg-tabbtn="children"]').click();
      await page.locator('[data-kg-cardbtn="lion-0"]').click();
      await page.waitForSelector('[data-kg-card="lion-0"]');
      await page.locator('[data-kg-cardname]').fill('Asha');
      const card = await page.locator('[data-kg-card]').innerText();
      ok('n4 the parent card: what the child did (6 lessons, 16 stars, 1 story), NCF-FS skills, things to try at home', /6 lessons · 16 stars · stories made: 1/.test(card) && /CG-13/.test(card) && /Try at home/.test(card) && /Asha/.test(card), card.slice(0, 200));
      const stored = await page.evaluate(() => JSON.stringify({...localStorage}));
      ok('n5 the first name is only on the print: not saved anywhere on the device', !/Asha/.test(stored));
      for (const [lang, word] of [['en', 'My KG coding card'], ['hi', 'मेरा KG कोडिंग कार्ड'], ['hg', 'Mera KG coding card']]) {
        await setLang(page, lang);
        await page.waitForSelector('[data-kg-card]');
        await page.emulateMedia({media: 'print'});
        const pdf = await page.pdf({path: path.join(SHOTS, `b18-parent-card-${lang}.pdf`), preferCSSPageSize: true, printBackground: true}).catch((e) => { console.log('  (pdf: ' + e.message + ')'); return null; });
        await page.emulateMedia({media: 'screen'});
        const pages = pdf ? (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length : 0;
        ok(`n6 ${lang}: the parent card prints on ONE A4 page ("${word}")`, pages === 1 && (await page.locator('[data-kg-card]').innerText()).includes(word), pages);
        await shot(page, `b18-parent-card-${lang}`);
      }
      await setLang(page, 'en');
      ok('n7 no request left this computer, no page errors', h.blocked.length === 0 && h.errors.length === 0, h.blocked.concat(h.errors).slice(0, 3).join(' '));
    }
    if (PART === 'mat') {
      h = await open();
      const {page} = h;
      await seed(page, kids());
      await page.waitForSelector('[data-kg-screen="map"]');
      await passGate(page);
      await page.locator('[data-kg-tabbtn="mat"]').click();
      await page.waitForSelector('[data-kg-mat="A4"]');
      const media = (pdf) => { const m = pdf.toString('latin1').match(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/); return m ? [Math.round(m[1]), Math.round(m[2])] : null; };
      for (const [paper, wantPages, box] of [['A4', 6, [595, 842]], ['A3', 4, [842, 1191]]]) {
        await page.locator(`[data-kg-paper="${paper}"]`).click(); await page.waitForSelector(`[data-kg-mat="${paper}"]`);
        await page.emulateMedia({media: 'print'});
        const pdf = await page.pdf({path: path.join(SHOTS, `b18-floor-mat-${paper}.pdf`), preferCSSPageSize: true, printBackground: true}).catch((e) => { console.log('  (pdf: ' + e.message + ')'); return null; });
        await page.emulateMedia({media: 'screen'});
        const pages = pdf ? (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length : 0;
        const mb = pdf && media(pdf);
        ok(`m${paper} ${paper}: guide, mat sheet, start/goal tiles and cards print on ${pages} ${paper} pages (${JSON.stringify(mb)} pt)`, pages === wantPages && mb && Math.abs(mb[0] - box[0]) <= 3 && Math.abs(mb[1] - box[1]) <= 3, pages);
      }
      const cell = await page.locator('.kg-mat-cell').first().boundingBox(), card = await page.locator('.kg-mat-cut .kg-mcard').first().boundingBox();
      ok(`m1 real sizes: a mat square is 9 cm (${Math.round(cell.width)} px) and a card 6 cm (${Math.round(card.width)} px) at 96 px per inch`, Math.abs(cell.width - 340) < 3 && Math.abs(card.width - 227) < 3);
      ok('m2 cards: arrows, steps, turns, repeat (2, 3, 4 dots) and end, hop, spin, clap, wait', await page.locator('.kg-mat-cut [data-kg-mcard]').count() === 24 && await page.locator('.kg-mat-cut [data-kg-mcard="repeat"] .kg-mcard-dots i').count() === 9);
      await shot(page, 'b18-floor-mat-a3');
      for (const [lang, word] of [['hi', 'रोबोट बनो'], ['hg', 'Robot bano'], ['en', 'Be the robot']]) {
        await setLang(page, lang);
        ok(`m3 ${lang}: the adult guide ("${word}")`, (await page.locator('.kg-mat-guide').innerText()).toLowerCase().includes(word.toLowerCase()));
        if (lang !== 'en') await shot(page, `b18-floor-mat-guide-${lang}`);
      }
      ok('m4 no request left this computer, no page errors', h.blocked.length === 0 && h.errors.length === 0, h.blocked.concat(h.errors).slice(0, 3).join(' '));
    }
    if (PART === 'a11y') {
      h = await open();
      const {page} = h;
      await seed(page, kids({current: null}), {version: 1, profiles: {'lion-0': [{id: 'sacc', place: 'pond', cast: ['frog', 'cow'], triggers: ['flag', 'tap'], program: {scripts: [{blocks: [{type: 'hop'}]}, {blocks: []}]}}]}});
      const check = async (name) => { const u = await unnamed(page); ok(`a ${name}: every button has a name a screen reader says`, u.length === 0, u.join(' | ')); };
      await page.waitForSelector('[data-kg-screen="picker"]'); await check('pictures (with the two-friends button)');
      await page.locator('[data-kg-profile="lion-0"]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      // keyboard: Tab to the theatre button and press Enter
      await page.locator('[data-kg-stories]').focus(); await page.keyboard.press('Enter');
      await page.waitForSelector('[data-kg-screen="stories"]');
      ok('a keyboard: the story button works with Enter', true);
      await check('story shelf');
      await page.locator('[data-kg-story-new]').click(); await page.waitForSelector('[data-kg-screen="story-place"]'); await check('story places');
      await page.keyboard.press('Tab');
      const ring = await page.evaluate(() => { const e = document.activeElement; return e && e.tagName === 'BUTTON' ? getComputedStyle(e).outlineStyle : 'none'; });
      ok('a keyboard focus is visible (outline)', ring !== 'none', ring);
      await page.locator('[data-kg-place="pond"]').click(); await page.waitForSelector('[data-kg-screen="story-cast"]'); await check('story friends');
      await page.locator('[data-kg-cast="frog"]').click(); await page.locator('[data-kg-cast-ok]').click(); await page.waitForSelector('[data-kg-screen="story-make"]'); await check('story maker');
      await page.locator('.kg-topbar .kg-map-btn').click(); await page.waitForSelector('[data-kg-screen="stories"]');
      await page.locator('.kg-screen-top .kg-map-btn').click(); await page.waitForSelector('[data-kg-screen="map"]');
      await page.locator('[aria-label="Change child"]').click(); await page.locator('[data-kg-pair]').click(); await page.locator('[data-kg-profile="lion-0"]').click(); await page.locator('[data-kg-profile="cat-3"]').click();
      await page.waitForSelector('[data-kg-screen="turns"]'); await closeGoal(page); await check('two-child turns');
      const turnName = await page.locator('[data-kg-turnbar]').getAttribute('aria-label');
      await page.locator('.kg-topbar .kg-map-btn').click(); await page.waitForSelector('[data-kg-screen="picker"]');
      await page.evaluate(() => { localStorage.setItem('duetjugnu.lang', 'hi'); window.dispatchEvent(new StorageEvent('storage', {key: 'duetjugnu.lang'})); }); await sleep(300);
      const hiPair = await page.locator('[data-kg-pair]').getAttribute('aria-label');
      await page.locator('[data-kg-profile="lion-0"]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      const hiStory = await page.locator('[data-kg-stories]').getAttribute('aria-label');
      ok(`a the new labels follow the language: "${turnName}" · हिन्दी "${hiPair}", "${hiStory}"`, turnName === 'turn: lion' && hiPair === 'दो दोस्त खेलें' && hiStory === 'कहानी मेकर');
      await page.evaluate(() => { localStorage.setItem('duetjugnu.lang', 'en'); window.dispatchEvent(new StorageEvent('storage', {key: 'duetjugnu.lang'})); }); await sleep(300);
      await passGate(page);
      for (const tab of ['plans', 'mat', 'children', 'settings']) { await page.locator(`[data-kg-tabbtn="${tab}"]`).click(); await sleep(200); await check(`grown-ups: ${tab}`); }
      await page.locator('[data-kg-tabbtn="children"]').click(); await page.locator('[data-kg-cardbtn="lion-0"]').click(); await check('parent card');
      ok('a no request left this computer, no page errors', h.blocked.length === 0 && h.errors.length === 0, h.blocked.concat(h.errors).slice(0, 3).join(' '));
    }
    if (PART === 'offline-voice') {
      // the live-update check's browser profile (the new offline pack prepared), no server and no network
      h = await open();
      const {page, ctx} = h;
      await ctx.setOffline(true);
      await gotoKG(page);
      await page.waitForSelector('[data-kg-screen]', {timeout: 30000});
      if (await page.locator('[data-kg-animal]').count()) { await tap(page, '[data-kg-animal="owl"]'); await tap(page, '[data-kg-color="5"]'); }
      else if (await page.locator('[data-kg-profile]').count()) await tap(page, '[data-kg-profile]');
      await page.waitForSelector('[data-kg-screen="map"]', {timeout: 30000});
      await openStone(page, 'w1');
      ok('ov1 offline, server stopped: the lesson\'s recorded line plays from the offline pack', await heard(page, 'clip:L.w1:en'));
      const s1 = await solve(page, byId('w1'));
      ok('ov2 …and "three stars" after the balloons', s1 === 3 && await heard(page, 'clip:w.3:en'));
      ok('ov3 nothing was requested from outside', h.blocked.length === 0, h.blocked.slice(0, 3).join(' '));
    }
    if (PART.startsWith('b18shots:')) {
      // the new screens for people: b18shots:<en|hi|hg>:<phone|laptop|panel>
      const [, lang, size] = PART.split(':');
      const sizes = {phone: [{width: 390, height: 844}, true, 2], laptop: [{width: 1366, height: 768}, false, 1], panel: [{width: 1920, height: 1080}, true, 2]};
      const [viewport, touch, scale] = sizes[size];
      fs.rmSync(PROFILE, {recursive: true, force: true});
      h = await open({viewport, touch, scale});
      const {page} = h;
      const p = `b18-${size}-${lang}`;
      await seed(page, kids({current: null, profiles: {'lion-0': {animal: 'lion', color: 0, stars: {w1: 3, w2: 3, w3: 2, 'u1-1': 3, 'u1-2': 3}, last: 'u1-2', created: 1}, 'cat-3': {animal: 'cat', color: 3, stars: {w1: 2}, created: 2}, 'owl-2': {animal: 'owl', color: 2, stars: {}, created: 3}}}),
        {version: 1, profiles: {'lion-0': [{id: 'sshot1', place: 'village', cast: ['zuni', 'cow', 'peacock'], triggers: ['flag', 'tap', 'flag'], program: {scripts: [{blocks: [{type: 'right', value: 1}, {type: 'hop'}]}, {blocks: [{type: 'sound', choice: 'drum'}]}, {blocks: [{type: 'spin'}]}]}}, {id: 'sshot2', place: 'night', cast: ['elephant'], triggers: ['flag'], program: {scripts: [{blocks: []}]}}]}});
      await page.evaluate((l) => { localStorage.setItem('duetjugnu.lang', l); window.dispatchEvent(new StorageEvent('storage', {key: 'duetjugnu.lang'})); }, lang); await sleep(300);
      await page.waitForSelector('[data-kg-screen="picker"]');
      await page.locator('[data-kg-pair]').click(); await page.locator('[data-kg-profile="lion-0"]').click(); await sleep(300); await shot(page, `${p}-01-pair`);
      await page.locator('[data-kg-profile="cat-3"]').click(); await page.waitForSelector('[data-kg-screen="turns"]'); await sleep(500); await shot(page, `${p}-02-turn-banner`);
      await sleep(1500); await closeGoal(page); await sleep(400); await shot(page, `${p}-03-turns`);
      await page.locator('.kg-topbar .kg-map-btn').click(); await page.waitForSelector('[data-kg-screen="picker"]');
      await page.locator('[data-kg-profile="lion-0"]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      await page.locator('[data-kg-stone="u8-1"]').scrollIntoViewIfNeeded().catch(() => {}); await shot(page, `${p}-04-map-unit8`);
      await page.locator('[data-kg-stories]').click(); await page.waitForSelector('[data-kg-screen="stories"]'); await sleep(300); await shot(page, `${p}-05-story-shelf`);
      await page.locator('[data-kg-story-open="sshot1"]').click(); await page.waitForSelector('[data-kg-screen="story-make"]'); await sleep(300); await shot(page, `${p}-06-story-make`);
      await page.locator('[data-kg-story-scene]').click(); await page.waitForSelector('[data-kg-screen="story-place"]'); await shot(page, `${p}-07-story-place`);
      await page.locator('[data-kg-place="village"]').click(); await page.waitForSelector('[data-kg-screen="story-cast"]'); await shot(page, `${p}-08-story-cast`);
      await page.locator('[data-kg-cast-ok]').click(); await page.waitForSelector('[data-kg-screen="story-make"]');
      await page.locator('.kg-topbar .kg-map-btn').click(); await page.waitForSelector('[data-kg-screen="stories"]');
      await page.locator('.kg-screen-top .kg-map-btn').click(); await page.waitForSelector('[data-kg-screen="map"]');
      await openStone(page, 'u8-1'); await sleep(2200 / SPEED + 400); await closeGoal(page); await sleep(500); await shot(page, `${p}-09-lesson-u8-1`);
      await leave(page);
      await passGate(page);
      await page.locator('.kg-chips .kg-chip').nth(1).click(); await page.locator('[data-kg-plan="u1-7"]').scrollIntoViewIfNeeded(); await shot(page, `${p}-10-plan-ncf`);
      await page.locator('[data-kg-tabbtn="mat"]').click(); await shot(page, `${p}-11-floor-mat`);
      await page.locator('[data-kg-tabbtn="children"]').click(); await shot(page, `${p}-12-children-stories`);
      await page.locator('[data-kg-cardbtn="lion-0"]').click(); await page.waitForSelector('[data-kg-card]'); await shot(page, `${p}-13-parent-card`);
      await page.locator('[data-kg-tabbtn="settings"]').click(); await shot(page, `${p}-14-voice-settings`);
      await page.locator('[data-kg-tabbtn="class"]').click(); await shot(page, `${p}-15-class-turns-note`);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      ok(`${p}: 15 screens; no sideways page scroll; no request left this computer; no page errors`, !wide && h.blocked.length === 0 && h.errors.length === 0, h.blocked.concat(h.errors).slice(0, 3).join(' '));
    }
    if (PART === 'review') {
      // Google AI Studio review 1 of Build 10: each problem it found, tried the way a child or teacher would
      h = await open({persistent: false});
      const {page} = h;
      await gotoKG(page);
      await page.waitForSelector('[data-kg-animal]');
      await tap(page, '[data-kg-animal="lion"]'); await tap(page, '[data-kg-color="0"]');
      await page.waitForSelector('[data-kg-screen="map"]');
      await tap(page, '[aria-label="Change child"]'); await tap(page, '[data-kg-add]'); await tap(page, '[data-kg-animal="lion"]');
      ok('r1 a second child cannot take the lion in the first child\'s colour (it is greyed out), other colours are free', await page.locator('[data-kg-color="0"]').isDisabled() && !(await page.locator('[data-kg-color="1"]').isDisabled()));
      await tap(page, '[data-kg-color="1"]');
      await page.waitForSelector('[data-kg-screen="map"]');
      const st = JSON.parse(await page.evaluate(() => localStorage.getItem('duetblox:kg:v1')));
      ok('r2 …so the two lions are two children', Object.keys(st.profiles).sort().join() === 'lion-0,lion-1', Object.keys(st.profiles).join());
      await passGate(page);
      await page.locator('[data-kg-tabbtn="settings"]').click();
      await page.locator('[data-kg-openall]').check();
      await page.locator('[data-kg-close]').click();
      await page.waitForSelector('[data-kg-screen="map"]');

      // Build 21: KGREVIEW=a1|a2|b runs one stretch after the same setup, so each fits in a short call
      const half = process.env.KGREVIEW || '';   // '' all; a1 = r3–r8b, a2 = r9–r10b, b = r11–r15
      if (!half || half === 'a1') {
      // u6-3: tapping the parrot twice before the cow is not a mistake
      await openStone(page, 'u6-3');
      await solve(page, byId('u6-3'), {run: false});
      const actor = (id) => `[data-kg-stage="main"] [data-kg-actor="${id}"]`;
      await tap(page, actor('parrot')); await page.waitForSelector('[data-kg-running="0"]'); await sleep(200);
      await tap(page, actor('parrot')); await page.waitForSelector('[data-kg-running="0"]'); await sleep(300);
      ok('r3 u6-3 parrot tapped twice: no "try again" yet (nothing is wrong, the cow is still to come)', await page.locator('[data-kg-result="try"]').count() === 0 && await page.locator('.kg-hint-btn.kg-glow').count() === 0);
      await tap(page, actor('cow'));
      const r3 = await page.waitForSelector('[data-kg-stars]', {timeout: 30000}).catch(() => null);
      ok('r4 …then the cow: the right program passes, 3 stars', r3 && await r3.getAttribute('data-kg-stars') === '3');
      await toMap(page);
      await openStone(page, 'u6-3');
      await solve(page, byId('u6-3'), {run: false, blocks: byId('u6-3').check.partial});
      await tap(page, actor('parrot')); await page.waitForSelector('[data-kg-running="0"]'); await sleep(200);
      await tap(page, actor('cow')); await page.waitForSelector('[data-kg-running="0"]'); await sleep(300);
      const tried = await page.locator('[data-kg-result="try"]').count() === 1;
      await tap(page, actor('parrot')); await page.waitForSelector('[data-kg-running="0"]'); await sleep(300);
      ok('r4b u6-3 part-right program: parrot + cow → "think again"; the next try waits for both taps again (parrot alone is not judged)', tried && await page.locator('[data-kg-result="try"]').count() === 0 && await page.locator('.kg-reward').count() === 0);
      await page.locator('.kg-topbar [data-kg-back]').click(); await page.waitForSelector('[data-kg-screen="map"]');

      // u6-1: an excited extra tap right after passing does not lose the reward
      await openStone(page, 'u6-1');
      await solve(page, byId('u6-1'), {run: false});
      const drum = await center(page, actor('drum')), again = await center(page, '[data-kg-reset]');
      await page.mouse.click(drum.x, drum.y);
      await page.waitForSelector('[data-kg-stars]', {state: 'attached', timeout: 30000});
      await page.mouse.click(drum.x, drum.y); await page.mouse.click(again.x, again.y);
      await sleep(1300);
      ok('r5 u6-1 drum: extra taps on the drum and "start again" just after passing – the reward card and Next still come', await page.locator('.kg-reward [aria-label="Next lesson"]').isVisible());
      await toMap(page);

      // u7-4: tapping the friends first, then Play, passes; no "try again" before every part was done
      await openStone(page, 'u7-4');
      await solve(page, byId('u7-4'), {run: false});
      await tap(page, actor('parrot')); await page.waitForSelector('[data-kg-running="0"]'); await sleep(300);
      const noTry1 = await page.locator('[data-kg-result="try"]').count() === 0;
      await tap(page, actor('cow')); await page.waitForSelector('[data-kg-running="0"]'); await sleep(300);
      const noTry2 = await page.locator('[data-kg-result="try"]').count() === 0;
      const hand = await page.waitForSelector('[data-kg-hint="play"]', {timeout: 4000}).catch(() => null);
      ok('r6 u7-4 parrot and cow tapped before Play: no "try again", and the hand points at Play', noTry1 && noTry2 && Boolean(hand));
      await tap(page, '[data-kg-play]');
      const r7 = await page.waitForSelector('[data-kg-stars]', {timeout: 30000}).catch(() => null);
      ok('r7 …Play: the taps were kept, the story passes (3 stars)', r7 && await r7.getAttribute('data-kg-stars') === '3');
      await toMap(page);
      await openStone(page, 'u7-4');
      await solve(page, byId('u7-4'), {run: false});
      await tap(page, '[data-kg-play]'); await page.waitForSelector('[data-kg-running="0"]', {timeout: 30000}); await sleep(300);
      const tapHand = await page.waitForSelector('[data-kg-hint="tap"]', {timeout: 4000}).catch(() => null);
      ok('r8 u7-4 Play first: no "try again" either; the hand shows the next character to tap', await page.locator('[data-kg-result="try"]').count() === 0 && Boolean(tapHand));
      await toMap(page);
      // u7-4 part-right story: think again, then Play + a tap – the tap continues after Play (Zuni is not sent back)
      await openStone(page, 'u7-4');
      await solve(page, byId('u7-4'), {run: false, blocks: byId('u7-4').check.partial});
      await tap(page, '[data-kg-play]'); await page.waitForSelector('[data-kg-running="0"]', {timeout: 30000}); await sleep(200);
      await tap(page, actor('parrot')); await page.waitForSelector('[data-kg-running="0"]'); await sleep(200);
      await tap(page, actor('cow')); await page.waitForSelector('[data-kg-running="0"]'); await sleep(300);
      const thought = await page.locator('[data-kg-result="try"]').count() === 1;
      await tap(page, '[data-kg-play]'); await page.waitForSelector('[data-kg-running="0"]', {timeout: 30000}); await sleep(200);
      const heroAt = () => page.locator(actor('hero')).evaluate((e) => e.style.transform);
      const afterPlay = await heroAt();
      await tap(page, actor('parrot')); await page.waitForSelector('[data-kg-running="0"]'); await sleep(200);
      const afterTap = await heroAt();
      ok('r8b u7-4 after "think again": Play, then tap the parrot – Zuni stays where Play took her', thought && afterPlay === afterTap && !/translate\(0px/.test(afterTap), JSON.stringify([thought, afterPlay, afterTap]));
      await page.locator('.kg-topbar [data-kg-back]').click(); await page.waitForSelector('[data-kg-screen="map"]');

      }
      if (!half || half === 'a2') {
      // u3-1: a block dragged into a loop further along the same line lands in THAT loop
      await openStone(page, 'u3-1');
      await closeGoal(page);
      await mouseDrag(page, '[data-kg-pal="hop:"]', '[data-kg-slot="0"]');
      await mouseDrag(page, '[data-kg-pal="repeat:"]', '[data-kg-slot="0"]');
      await mouseDrag(page, '[data-kg-pal="repeat:"]', '[data-kg-slot="0"]');
      await mouseDrag(page, '[data-kg-strip="0"] [data-kg-blk="0:0"]', '[data-kg-loop="0:1"] .kg-slot-in');
      const inA = await page.locator('[data-kg-loop="0:0"] .kg-loop-body [data-kg-blk]').count(), inB = await page.locator('[data-kg-loop="0:1"] .kg-loop-body [data-kg-blk]').count();
      ok('r9 u3-1 line [hop, loop A, loop B]: hop dragged into loop A goes into loop A (not B, not lost)', inA === 1 && inB === 0 && await page.locator('[data-kg-strip="0"] > .kg-strip-body > [data-kg-blk]').count() === 2, JSON.stringify([inA, inB]));
      await mouseDrag(page, '[data-kg-loop="0:1"] .kg-loop-head', '[data-kg-bin]');
      await tap(page, '[data-kg-play]');
      const r10 = await page.waitForSelector('[data-kg-stars]', {timeout: 30000}).catch(() => null);
      ok('r10 …the empty loop to the bin, Play: 3 hops, 3 stars', r10 && await r10.getAttribute('data-kg-stars') === '3');
      await toMap(page);
      // one finger drags a block while the other hand presses Play: Play waits, the block lands, nothing gets stuck
      await openStone(page, 'u3-1'); await closeGoal(page);
      const pal = await center(page, '[data-kg-pal="hop:"]'), slot = await center(page, '[data-kg-slot="0"]'), playAt = await center(page, '[data-kg-play]');
      await page.evaluate(({pal, slot}) => {
        const o = {bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: false, button: 0};
        document.elementFromPoint(pal.x, pal.y).dispatchEvent(new PointerEvent('pointerdown', {...o, clientX: pal.x, clientY: pal.y}));
        window.dispatchEvent(new PointerEvent('pointermove', {...o, clientX: (pal.x + slot.x) / 2, clientY: (pal.y + slot.y) / 2}));
      }, {pal, slot});
      await sleep(150);
      await page.mouse.click(playAt.x, playAt.y); await sleep(300);
      const ranDuringDrag = await page.locator('[data-kg-running="1"]').count();
      await page.evaluate(({slot}) => window.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: false, button: 0, clientX: slot.x, clientY: slot.y})), {slot});
      await sleep(300);
      const added = await page.locator('[data-kg-strip="0"] [data-kg-blk]').count();
      await tap(page, '[data-kg-play]');
      const settled = await page.waitForSelector('[data-kg-running="0"][data-kg-result="try"]', {timeout: 20000}).catch(() => null);
      ok('r10b a drag with one finger + Play with the other hand: Play waits, the block lands, the next Play runs and finishes (not stuck)', ranDuringDrag === 0 && added === 1 && Boolean(settled), JSON.stringify([ranDuringDrag, added]));
      await page.locator('.kg-topbar [data-kg-back]').click(); await page.waitForSelector('[data-kg-screen="map"]');

      }
      if (!half || half === 'b') {
      // class mode: "show the hand hint", then Next – the next lesson starts with its own big goal picture
      await passGate(page);
      await page.locator('[data-kg-tabbtn="class"]').click();
      await page.locator('[data-kg-classpick]').selectOption('u3-1');
      await page.locator('[data-kg-classstart]').click();
      await page.waitForSelector('.kg-classbar'); await closeGoal(page);
      await page.locator('.kg-classbar .kg-pill').nth(1).click();
      await page.waitForSelector('[data-kg-hint]', {timeout: 5000}).catch(() => null);
      await page.locator('.kg-classbar .kg-round').nth(1).click();
      await page.waitForSelector('[data-kg-lesson="u3-2"]'); await sleep(800);
      ok('r11 class mode: after "hint" on one lesson, the next lesson still opens with its big goal picture', await page.locator('[data-kg-goal="big"]').count() === 1 && await page.locator('[data-kg-hint]').count() === 0);
      // class mode, balloon lesson: "show the hand hint" closes the big goal picture so the hand can be seen
      await page.locator('.kg-classbar .kg-pill').nth(2).click();
      await page.waitForSelector('[data-kg-screen="adult"]');
      await page.locator('[data-kg-tabbtn="class"]').click();
      await page.locator('[data-kg-classpick]').selectOption('w1');
      await page.locator('[data-kg-classstart]').click();
      await page.waitForSelector('[data-kg-lesson="w1"]'); await page.waitForSelector('[data-kg-goal="big"]'); await sleep(400);
      await page.locator('.kg-classbar .kg-pill').nth(1).click();
      const wHint = await page.waitForSelector('[data-kg-hint]', {timeout: 5000}).catch(() => null);
      ok('r11b class mode, balloons: "show the hand hint" closes the big goal picture and shows the hand', Boolean(wHint) && await page.locator('[data-kg-goal="big"]').count() === 0);
      // phone portrait: the big goal picture fits on the screen
      await page.locator('.kg-classbar .kg-pill').nth(2).click();
      await page.waitForSelector('[data-kg-screen="adult"]');
      await page.locator('[data-kg-close]').click();
      await page.waitForSelector('[data-kg-screen="map"]');
      await page.setViewportSize({width: 390, height: 844});
      for (const id of ['u1-1', 'u7-1']) {
        await openStone(page, id); await sleep(500);
        const b = await page.locator('[data-kg-goal="big"]').boundingBox();
        ok(`r12 phone portrait ${id}: the big goal picture is fully on the screen`, b && b.y >= 0 && b.x >= 0 && b.y + b.height <= 844 && b.x + b.width <= 390, JSON.stringify(b));
        if (id === 'u1-1') ok('r13 one sky picture id per stage (the goal picture and the stage do not share ids)', await page.evaluate(() => { const ids = [...document.querySelectorAll('[id^="kgsky"]')].map((e) => e.id); return ids.length >= 2 && new Set(ids).size === ids.length; }));
        await closeGoal(page);
        await page.locator('.kg-topbar [data-kg-back]').click(); await page.waitForSelector('[data-kg-screen="map"]');
      }
      await page.setViewportSize({width: 1280, height: 800});

      // grown-up gate: a wrong answer, "cancel", open again – still waiting
      await page.locator('.kg-adult-btn').first().click();
      await page.waitForSelector('.kg-gate');
      const q = await page.locator('[data-kg-gate-q]').getAttribute('data-kg-gate-q');
      const [qa, qb] = q.split('x').map(Number);
      const wrong = (await page.locator('[data-kg-answer]').evaluateAll((els) => els.map((e) => Number(e.dataset.kgAnswer)))).find((n) => n !== qa * qb);
      await page.locator(`[data-kg-answer="${wrong}"]`).click();
      await page.locator('.kg-gate .kg-text-btn').click();
      await page.locator('.kg-adult-btn').first().click();
      await page.waitForSelector('.kg-gate');
      ok('r14 grown-up gate: wrong answer, cancel, open again – still the 10 second wait (no answers to press)', await page.locator('.kg-gate-wait').isVisible() && await page.locator('[data-kg-answer]').count() === 0);
      await sleep(10500);
      ok('r15 …after 10 seconds the questions come back', await page.locator('[data-kg-answer]').count() === 4);
      }
      ok('r16 no request left this computer, no page errors', h.blocked.length === 0 && h.errors.length === 0, h.blocked.concat(h.errors).slice(0, 3).join(' '));
    }
  } catch (e) { ok('part ' + PART + ' ran to the end', false, e && e.stack); if (h?.page) await shot(h.page, 'b18-error-' + PART.replace(/[^a-z0-9]/gi, '_')); }
  if (h) await h.ctx.close().catch(() => {});
  console.log(`\nKG e2e ${PART}: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
