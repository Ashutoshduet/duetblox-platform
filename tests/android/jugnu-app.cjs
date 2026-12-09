// Build 27 – DUET Jugnu's Android app files (the web content inside the AAB) in headless Chromium, in English, हिन्दी and
// Hinglish: the free demo, the DUET STEM code screen on every locked part, the school-code path, the phone notes.
// The files are served on 127.0.0.1 at /duetblox/ (as the app serves them); /licences.json is a TEST list made here at run
// time (a random test code that exists only inside this run: never printed, never written to disk, never a real school
// code). Every request that is not to 127.0.0.1 is aborted and counted: nothing may leave.
//   env ROOT  (folder that holds duetblox/: e.g. the AAB's webcontent/assets/app unpacked as ROOT/duetblox)
//       PART  start | code | notes | kg | python     APPLANG en | hi | hg     SHOTS (folder for pictures)  CHROME (optional)
//       PROFILE (optional browser profile folder)   PORT (default 8996)
// One part per run, each well under 45 s. Exit 1 when a check fails.
const {chromium} = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = process.env.ROOT, PART = process.env.PART || 'start', LANG = process.env.LANG_UI || process.env.APPLANG || 'en';
const SHOTS = process.env.SHOTS || '/tmp', PORT = Number(process.env.PORT || 8996);
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  [${LANG}] ${n}${!c && x !== '' ? '  ' + String(x).slice(0, 300) : ''}`); return c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- the test code list (as licences.json: hashes only) ----
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const code = () => Array.from(crypto.randomBytes(12), (b) => ALPHA[b % 32]).join('');
const hash = (c) => crypto.createHash('sha256').update('duet-lic|' + c).digest('hex');
const CODES = {good: code(), other: code(), old: code()};
let withdrawn = false;
const list = () => ({v: 1, note: 'TEST list of the Build 27 browser test (not a real code list)', codes: {
  [hash(CODES.good)]: withdrawn ? {u: '2099-12-31', a: ['jugnu'], n: 0, r: 1} : {u: '2099-12-31', a: ['jugnu'], n: 0},
  [hash(CODES.other)]: {u: '2099-12-31', a: ['science', 'robotics'], n: 0},
  [hash(CODES.old)]: {u: '2020-01-31', a: ['*'], n: 0},
}});

const TYPES = {html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', wasm: 'application/wasm', mp3: 'audio/mpeg', wav: 'audio/wav', woff2: 'font/woff2', ttf: 'font/ttf', txt: 'text/plain', zip: 'application/zip', bin: 'application/octet-stream', webmanifest: 'application/manifest+json'};
function serve() {
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      if (u.pathname === '/licences.json') { res.writeHead(200, {'content-type': 'application/json', 'cache-control': 'no-store'}); res.end(JSON.stringify(list())); return; }
      if (u.pathname.endsWith('/sw.js')) { res.writeHead(404); res.end(); return; } // as the app: no offline worker
      let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
      if (!f.startsWith(path.resolve(ROOT)) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, {'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache'}); fs.createReadStream(f).pipe(res);
    });
    s.listen(PORT, '127.0.0.1', () => resolve(s));
  });
}

async function open({viewport = {width: 412, height: 860}, touch = true, scale = 1, lang = LANG, kg = null} = {}) {
  const opts = {headless: true, viewport, hasTouch: touch, isMobile: touch && viewport.width < 900, deviceScaleFactor: scale, serviceWorkers: 'block', executablePath: process.env.CHROME || undefined,
    args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']};
  const ctx = process.env.PROFILE ? await chromium.launchPersistentContext(process.env.PROFILE, opts) : await (await chromium.launch(opts)).newContext(opts);
  await ctx.addInitScript(([l, k]) => { try { if (!localStorage.getItem('duetjugnu.lang')) localStorage.setItem('duetjugnu.lang', l); if (k && !localStorage.getItem('duetblox:kg:v1')) localStorage.setItem('duetblox:kg:v1', k); } catch (e) {} }, [lang, kg]);
  const blocked = [];
  await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname === '127.0.0.1' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue(); blocked.push(u.href); return route.abort(); });
  const page = ctx.pages()[0] || await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message)));
  return {ctx, page, blocked, errors};
}
const BASE = `http://127.0.0.1:${PORT}/duetblox/`;
let runN = 0; const fresh = (hash) => BASE + `?run=${++runN}` + hash; // a real new start (a page.goto to the same address + hash would not reload)
const gateUp = (page) => page.evaluate(() => { const g = document.getElementById('duet-gate'); return !!g && g.style.display !== 'none'; });
const gateText = (page) => page.evaluate(() => document.getElementById('duet-gate')?.innerText || '');
const demo = async (page) => { await page.waitForSelector('#duet-gate .alt', {timeout: 20000}); await page.click('#duet-gate .alt'); await sleep(300); };
const W = {
  en: {title: 'Enter your DUET STEM school code', demo: 'Try the free demo', locked: 'full version', bad: 'not valid', app: 'does not include this app', exp: 'ended on', ok: 'Activated', mic: 'does not use the microphone', boards: 'Chrome or Edge on a computer', offline: 'Works offline', ask: 'ask your school or DUET STEM'},
  hi: {title: 'अपना DUET STEM विद्यालय कोड डालिए', demo: 'मुफ़्त डेमो आज़माइए', locked: 'पूरे संस्करण', bad: 'मान्य नहीं', app: 'इस ऐप के लिए नहीं', exp: 'समाप्त हो गया', ok: 'चालू हो गया', mic: 'माइक्रोफ़ोन इस्तेमाल नहीं', boards: 'कंप्यूटर पर Chrome या Edge', offline: 'बिना इंटरनेट चलता है', ask: 'विद्यालय या DUET STEM से पूछिए'},
  hg: {title: 'Apna DUET STEM school code daaliye', demo: 'Free demo try kijiye', locked: 'full version', bad: 'valid nahi', app: 'is app ke liye nahi', exp: 'khatam ho gaya', ok: 'Activate ho gaya', mic: 'microphone use nahi', boards: 'computer par Chrome ya Edge', offline: 'Bina internet chalta hai', ask: 'school ya DUET STEM se poochiye'},
}[LANG];
const has = (t, w) => t.toLowerCase().includes(w.toLowerCase());
// words that must never be on a code screen of a Play app (payments policy: no selling inside the app)
const PAY = /₹|\bRs\.?\s?\d|\bINR\b|\bprice\b|\bbuy\b|\bpurchase\b|\bsubscribe\b|\bpay\b|\bpayment\b|खरीद|कीमत|भुगतान|\bkharid/i;

async function typeCode(page, c) {
  await page.fill('#duet-gate input', c); await page.click('#duet-gate .go');
  await page.waitForFunction(() => { const m = document.querySelector('#duet-gate .m'); return m && m.className.includes('e') || m && m.className.includes('k'); }, null, {timeout: 15000}).catch(() => {});
  return page.evaluate(() => document.querySelector('#duet-gate .m')?.textContent || '');
}

(async () => {
  if (!ROOT || !fs.existsSync(path.join(ROOT, 'duetblox', 'index.html'))) { console.log('ROOT must hold duetblox/index.html'); process.exit(2); }
  const server = await serve(); let o;
  try {
    if (PART === 'start') {
      o = await open(); const {page} = o;
      await page.goto(BASE + '#/');
      await page.waitForSelector('#duet-gate', {timeout: 30000});
      const t = await gateText(page);
      ok('the app opens on the DUET STEM code screen in this language', has(t, W.title) && has(t, W.demo), t.slice(0, 200));
      ok('the code screen names the free demo and has English / हिन्दी / Hinglish buttons', (await page.locator('#duet-gate .lg button').count()) === 3 && has(t, {en: 'Titli Blocks', hi: 'तितली', hg: 'Titli Blocks'}[LANG]));
      ok('no price, "Buy" or payment words on the code screen', !PAY.test(t), (t.match(PAY) || [])[0]);
      await demo(page);
      ok('"Try the free demo" closes the code screen and shows the Workspace', !(await gateUp(page)) && await page.locator('.home-page').isVisible());
      const locks = await page.locator('.nav-item.nav-locked').count();
      ok('the sidebar marks the 9 full-version parts with a lock; no Offline page', locks === 9 && (await page.locator('.nav-item', {hasText: /^Offline$|^ऑफ़लाइन$/}).count()) === 0, locks);
      ok('the status bar says the app works offline', has(await page.locator('.statusbar').innerText(), W.offline));
      ok('no link to the website on the home page (Robotics Lab banner left out)', (await page.locator('a.lab-banner').count()) === 0);
      // a locked page: Blocks
      await page.evaluate(() => { location.hash = '#/blocks'; }); await sleep(800);
      ok('Blocks (full version) brings up the code screen, not an error', await gateUp(page) && has(await gateText(page), W.locked) && has(await gateText(page), W.ask), (await gateText(page)).slice(0, 160));
      ok('…and the page stays on the Workspace', await page.locator('.home-page').isVisible() && !(await page.locator('.editor-panel.visible').count()));
      await page.click('#duet-gate .alt'); await sleep(300);
      ok('"Back to the free demo" closes it', !(await gateUp(page)));
      for (const id of ['ml', 'pyblocks', 'challenge', 'python', 'boards', 'circuits']) {
        await page.locator('.nav-item.nav-locked').nth(['blocks', 'ml', 'boards', 'circuits', 'python', 'pyblocks', 'challenge', 'spice', 'classroom'].indexOf(id)).click(); await sleep(350);
        const up = await gateUp(page); ok(`sidebar: ${id} (full version) shows the code screen`, up); if (up) { await page.click('#duet-gate .alt'); await sleep(250); }
      }
      // Titli Blocks: free, its AI and Devices tabs are not
      await page.locator('.nav-item').nth(1).click(); await page.waitForSelector('.junior-category-motion', {timeout: 20000}); await sleep(500);
      ok('Titli Blocks opens in the demo', !(await gateUp(page)) && await page.locator('.junior-category-motion').isVisible());
      ok('Titli Blocks marks AI and Devices with a lock', (await page.locator('.junior-category .junior-lock').count()) === 2);
      await page.click('.junior-category-ai'); await sleep(400);
      ok('Titli Blocks AI tab shows the code screen', await gateUp(page)); await page.click('#duet-gate .alt').catch(() => {}); await sleep(250);
      await page.click('.junior-category-all'); await sleep(300);
      const aiBlocks = await page.locator('.junior-palette-ai, .junior-palette-devices').count();
      ok('"All blocks" in the demo has no AI or Devices blocks', aiBlocks === 0, aiBlocks);
      await page.click('.junior-category-motion'); await sleep(200);
      ok('the basic blocks work: a Motion block is in the palette', (await page.locator('.junior-palette-motion').count()) > 3);
      await page.screenshot({path: path.join(SHOTS, `start-${LANG}-titli.png`)});
      // Learn: the two Titli Blocks lessons are free, the rest are marked
      await page.evaluate(() => { location.hash = '#/learn'; }); await sleep(900);
      const learnLocks = await page.locator('.learn-lock').count();
      ok('Learn step by step: 11 of 13 lessons are marked "full version"', learnLocks === 11, learnLocks);
      ok('nothing left 127.0.0.1', o.blocked.length === 0, o.blocked.slice(0, 3).join(' '));
      ok('no page errors', o.errors.length === 0, o.errors.slice(0, 2).join(' | '));
    }
    if (PART === 'code') {
      o = await open({viewport: {width: 1280, height: 800}, touch: false}); const {page} = o;
      await page.goto(BASE + '#/');
      await page.waitForSelector('#duet-gate input', {timeout: 30000});
      ok('a code that is not in the list is refused', has(await typeCode(page, code()), W.bad));
      ok('a code for other apps only is refused (this app is "jugnu")', has(await typeCode(page, CODES.other), W.app));
      ok('a code that has ended is refused, with who to ask', has(await typeCode(page, CODES.old), W.exp));
      ok('too short a code asks for all 12 letters', (await typeCode(page, 'ABC')).length > 5);
      const m = await typeCode(page, 'duet-' + CODES.good.slice(0, 4).toLowerCase() + ' ' + CODES.good.slice(4));
      ok('the test code (typed with DUET-, spaces, small letters) is activated', has(m, W.ok), m.replace(/[0-9A-Z]{12}/g, '…'));
      await sleep(1900);
      ok('the code screen closes and every part is open (no lock marks)', !(await gateUp(page)) && (await page.locator('.nav-item.nav-locked').count()) === 0 && (await page.locator('.app-code-button').count()) === 0);
      await page.evaluate(() => { location.hash = '#/boards'; }); await sleep(600);
      ok('Boards & robots: a clear note that boards connect from Chrome or Edge on a computer, and the way to the virtual board', has(await page.locator('[data-app-note="boards"]').innerText(), W.boards) && (await page.locator('[data-app-note="boards"] button').count()) === 1);
      await page.click('[data-app-note="boards"] button'); await sleep(700);
      ok('…its button opens Circuit Lab', (await page.evaluate(() => location.hash)).includes('circuits'));
      await page.evaluate(() => { location.hash = '#/classroom'; }); await sleep(500);
      ok('Classroom: a note instead of the LAN room panel', (await page.locator('[data-app-note="classroom"]').count()) === 1);
      await page.evaluate(() => { location.hash = '#/pyblocks'; }); await page.waitForSelector('.pyb-root, .pyblocks, [class*="pyb"]', {timeout: 30000}).catch(() => {}); await sleep(800);
      ok('Python Blocks opens with the code', !(await gateUp(page)) && (await page.evaluate(() => location.hash)).includes('pyblocks'));
      await page.evaluate(() => { location.hash = '#/blocks'; }); await sleep(800);
      ok('Blocks opens with the code (the Scratch-based editor frame is there)', !(await gateUp(page)) && (await page.locator('iframe[data-duet-editor="normal"]').count()) === 1);
      await page.waitForSelector('.editor-loading', {state: 'detached', timeout: 40000}).catch(() => {});
      const fr = page.frames().find((f) => f !== page.mainFrame() && f.url().includes('/scratch/'));
      const fm = fr ? await fr.evaluate(() => navigator.mediaDevices.getUserMedia({audio: true}).then(() => 'granted', (e) => e.name + '|' + e.message)).catch((e) => 'eval ' + e.message) : 'no frame';
      ok('the Blocks editor (its own frame) gets the same microphone note', fm.startsWith('NotAllowedError|') && has(fm, W.mic), fm.slice(0, 120));
      await page.goto(fresh('#/')); await sleep(2500);
      ok('after a restart the code is still active (no code screen)', !(await gateUp(page)) && (await page.locator('.nav-item.nav-locked').count()) === 0);
      withdrawn = true; await page.goto(fresh('#/')); await page.waitForFunction(() => { const g = document.getElementById('duet-gate'); return g && g.style.display !== 'none'; }, null, {timeout: 15000}).catch(() => {});
      ok('a withdrawn code is dropped at the next online start: the code screen is back', await gateUp(page), await gateText(page));
      ok('nothing left 127.0.0.1', o.blocked.length === 0, o.blocked.slice(0, 3).join(' '));
      ok('no page errors', o.errors.length === 0, o.errors.slice(0, 2).join(' | '));
    }
    if (PART === 'notes') {
      o = await open({viewport: {width: 915, height: 412}}); const {page} = o;
      await page.goto(BASE + '#/'); await demo(page);
      // the microphone: no permission in the app; a clear note
      const r = await page.evaluate(() => navigator.mediaDevices.getUserMedia({audio: true}).then(() => 'granted', (e) => e.name + '|' + e.message));
      ok('a microphone request is answered with the note (NotAllowedError), never a recording', r.startsWith('NotAllowedError|') && has(r, W.mic), r);
      ok('…and the note is shown on screen', has(await page.locator('#duet-app-notice').innerText().catch(() => ''), W.mic));
      await page.evaluate(() => { location.hash = '#/junior'; }); await page.waitForSelector('.junior-category-sound', {timeout: 20000});
      await page.click('.junior-category-sound'); await sleep(300);
      await page.locator('.junior-palette-sound').filter({has: page.locator('svg.lucide-mic')}).first().click(); await sleep(400);
      const dlg = await page.locator('.junior-audio-dialog').innerText();
      ok('"Your sounds" in the app: the note, no Record button, Upload sound in this language', has(dlg, W.mic) && !(await page.locator('.junior-audio-dialog button', {hasText: /Record|रिकॉर्ड करो|record karo/}).count()), dlg.slice(0, 200));
      await page.screenshot({path: path.join(SHOTS, `notes-${LANG}-sounds.png`)});
      await page.keyboard.press('Escape'); await sleep(200);
      // Save project: kept in My projects, no download
      let downloads = 0; page.on('download', () => downloads++);
      await page.evaluate(() => { location.hash = '#/'; }); await sleep(500);
      await page.locator('.topbar-actions .button.primary').click(); await sleep(2500);
      ok('Save project keeps the project in My projects without a download', downloads === 0 && (await page.locator('.toast').innerText().catch(() => '')).length > 10, downloads);
      // help: the app's own lines
      await page.locator('.sidebar-bottom .nav-item[aria-label]').last().click(); await sleep(400);
      const help = await page.locator('#about-title').locator('..').innerText().catch(() => '');
      ok('Help says what the demo has and where the microphone and boards work', has(help, {en: 'Free demo', hi: 'मुफ़्त डेमो', hg: 'Free demo'}[LANG]) && has(help, 'Chrome'), help.slice(0, 120));
      ok('nothing left 127.0.0.1', o.blocked.length === 0, o.blocked.slice(0, 3).join(' '));
      ok('no page errors', o.errors.length === 0, o.errors.slice(0, 2).join(' | '));
    }
    if (PART === 'python') {
      // the full version (the test code typed on the code screen), then Python Blocks runs real Python from the app's own files
      o = await open({viewport: {width: 1280, height: 800}, touch: false}); const {page} = o;
      await page.goto(BASE + '#/');
      await page.waitForSelector('#duet-gate input', {timeout: 30000});
      ok('the test code is activated', has(await typeCode(page, CODES.good), W.ok)); await sleep(1800);
      await page.evaluate(() => { location.hash = '#/pyblocks'; });
      await page.waitForSelector('.pyb-run-main', {timeout: 30000});
      await page.locator('.pyb-run-main').first().click();
      const done = await page.waitForFunction(() => document.querySelector('.pyb-result') || document.querySelector('.pyb-problem'), null, {timeout: 30000}).then(() => true, () => false);
      ok('Python Blocks: Run gives a checked result (Python ran on the device, from the app\'s own runtime)', done, await page.evaluate(() => document.querySelector('.pyb-status, .pyb-message')?.textContent || ''));
      ok('nothing left 127.0.0.1', o.blocked.length === 0, o.blocked.slice(0, 3).join(' '));
      ok('no page errors', o.errors.length === 0, o.errors.slice(0, 2).join(' | '));
    }
    if (PART === 'kg') {
      const kg = JSON.stringify({version: 1, profiles: {'owl-1': {animal: 'owl', color: 1, stars: {}, created: 1}}, current: 'owl-1', settings: {lang: LANG, voiceOn: false, voiceLang: 'app', sound: false, openAll: true}});
      o = await open({viewport: {width: 1280, height: 800}, touch: false, kg}); const {page} = o;
      await page.goto(BASE + '#/kg'); await demo(page);
      await page.waitForSelector('[data-kg-stone]', {timeout: 30000});
      const gated = await page.locator('.kg-stone.kg-gated').count(), all = await page.locator('[data-kg-stone]').count();
      ok('KG picture course: the warm-up and Unit 1 are free (13 lessons); the other 62 carry the lock', all === 75 && gated === 62, `${gated}/${all}`);
      await page.click('[data-kg-stone="u1-2"]'); await sleep(700);
      ok('a Unit 1 lesson opens in the demo', !(await gateUp(page)) && !(await page.locator('[data-kg-screen="map"]').count()));
      await page.goto(fresh('#/kg')); await sleep(1500); if (await gateUp(page)) await demo(page);
      await page.waitForSelector('[data-kg-stone="u2-1"]', {timeout: 20000}); await page.click('[data-kg-stone="u2-1"]'); await sleep(500);
      ok('a Unit 2 lesson brings up the code screen', await gateUp(page));
      await page.click('#duet-gate .alt'); await sleep(300);
      await page.click('[data-kg-stories]'); await sleep(400);
      ok('the story maker brings up the code screen in the demo', await gateUp(page));
      ok('nothing left 127.0.0.1', o.blocked.length === 0, o.blocked.slice(0, 3).join(' '));
      ok('no page errors', o.errors.length === 0, o.errors.slice(0, 2).join(' | '));
    }
  } catch (e) {
    ok('the test finished without an exception', false, e.stack?.split('\n').slice(0, 3).join(' '));
  } finally {
    if (o) await o.ctx.close().catch(() => {});
    server.close();
    console.log(`${pass} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
  }
})();
