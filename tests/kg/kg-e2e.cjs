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
  const opts = {headless: true, viewport, hasTouch: touch, isMobile: touch && viewport.width < 900, deviceScaleFactor: scale, serviceWorkers: PART === 'offline' ? 'allow' : 'block', proxy: {server: 'http://127.0.0.1:9', bypass: '127.0.0.1'}, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']};
  const ctx = persistent ? await chromium.launchPersistentContext(PROFILE, opts) : await (await chromium.launch(opts)).newContext(opts);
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
async function toMap(page) { const m = page.locator('.kg-reward [aria-label="Map"]'); if (await m.count()) await m.click(); else await page.locator('.kg-topbar [aria-label="Map"]').click(); await page.waitForSelector('[data-kg-screen="map"]'); }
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

(async () => {
  const {LESSONS} = await import(pathToFileURL(path.join(SRC, 'src/kg/lessons.js')).href);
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
      ok('f3 lion avatar made; the unit map shows 8 picture units and 43 lessons, 0 stars', await page.locator('[data-kg-unit]').count() === 8 && await page.locator('[data-kg-stone]').count() === 43 && await mapTotal(page) === 0);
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
      ok('g4 lesson plans in English (goal, class activity, unplugged, what to say)', /Walk to the mango tree/.test(await page.locator('[data-kg-plan="u1-1"]').innerText()) && /Without a screen/.test(await page.locator('[data-kg-plan="u1-1"]').innerText()));
      await page.locator('[data-kg-lang="hi"]').click();
      const hi = await page.locator('[data-kg-plan="u1-1"]').innerText();
      ok('g5 हिन्दी: the same plan in Hindi', /आम के पेड़ तक चलो/.test(hi) && /बिना स्क्रीन के/.test(hi), hi.slice(0, 120));
      await shot(page, 'b10-09-hindi-lesson-plans');
      await page.locator('[data-kg-lang="hg"]').click();
      ok('g6 Hinglish', /Aam ke ped tak chalo/.test(await page.locator('[data-kg-plan="u1-1"]').innerText()));
      await page.locator('[data-kg-lang="en"]').click();
      await page.locator('[data-kg-tabbtn="children"]').click();
      ok('g7 children and progress: both pictures with their stars', /9 stars/.test(await page.locator('[data-kg-child="lion-0"]').innerText()) && /6 stars/.test(await page.locator('[data-kg-child="elephant-2"]').innerText()));
      const reset = page.locator('[data-kg-child="elephant-2"] button').first();
      await reset.click(); await reset.click();
      ok('g8 reset one child (press twice): elephant back to 0, lion keeps 9', /0 stars/.test(await page.locator('[data-kg-child="elephant-2"]').innerText()) && /9 stars/.test(await page.locator('[data-kg-child="lion-0"]').innerText()));
      await page.locator('[data-kg-tabbtn="settings"]').click();
      await page.locator('[data-kg-openall]').check();
      ok('g9 settings: open all lessons for children', await page.locator('[data-kg-openall]').isChecked());
      const voiceNote = await page.locator('.kg-adult-section').innerText();
      ok('g9b spoken prompts are offered only with a voice that works offline on the device (none in this test browser: switch off, pictures carry every step)', /No voice that works offline/.test(voiceNote) && await page.locator('.kg-check input').first().isDisabled());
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
      for (const L of LESSONS.filter((l) => units.includes(l.unit))) {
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
      ok(`l no network request during the lessons (${h.requests.length - before} requests)`, h.requests.length === before, h.requests.slice(before, before + 3).join(' '));
      ok('l no page errors', h.errors.length === 0, h.errors.join(' | '));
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
      await page.locator('[data-kg-plan="u1-6"] .kg-btn-light').click();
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
      await page.locator('.kg-topbar [aria-label="Map"]').click(); await page.waitForSelector('[data-kg-screen="map"]');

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
      await page.locator('.kg-topbar [aria-label="Map"]').click(); await page.waitForSelector('[data-kg-screen="map"]');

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
      await page.locator('.kg-topbar [aria-label="Map"]').click(); await page.waitForSelector('[data-kg-screen="map"]');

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
        await page.locator('.kg-topbar [aria-label="Map"]').click(); await page.waitForSelector('[data-kg-screen="map"]');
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
      ok('r16 no request left this computer, no page errors', h.blocked.length === 0 && h.errors.length === 0, h.blocked.concat(h.errors).slice(0, 3).join(' '));
    }
  } catch (e) { ok('part ' + PART + ' ran to the end', false, e && e.stack); if (h?.page) await shot(h.page, 'b10-error-' + PART.replace(/[^a-z0-9]/gi, '_')); }
  if (h) await h.ctx.close().catch(() => {});
  console.log(`\nKG e2e ${PART}: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
