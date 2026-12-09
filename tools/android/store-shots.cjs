// Build 27: Google Play screenshots of DUET Jugnu's Android app – the app's own files (the AAB's web content) in
// headless Chromium, in English, हिन्दी and Hinglish: 8 phone (1080 × 1920), 4 seven-inch (1920 × 1200) and 4 ten-inch
// (2560 × 1600) pictures. Free parts are shown as the free demo; full-version parts with an emulated school code: a test
// list served here at run time with a random test code's fingerprint (never a real code, never printed or saved).
// Every request that is not to 127.0.0.1 is aborted.
//   env ROOT (folder holding duetblox/), OUT (folder for phone/, tablet-7in/, tablet-10in/), CHROME (optional),
//       ONLY (optional: a comma list of shot names), PORT (default 8995)
const {chromium} = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const {ROOT, OUT} = process.env, PORT = Number(process.env.PORT || 8995), ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const H = crypto.createHash('sha256').update('duet-lic|' + Array.from(crypto.randomBytes(12), (b) => ALPHA[b % 32]).join('')).digest('hex');
const LIST = JSON.stringify({v: 1, note: 'TEST list for store screenshots', codes: {[H]: {u: '2099-12-31', a: ['jugnu'], n: 0}}});
const TYPES = {html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', wasm: 'application/wasm', mp3: 'audio/mpeg', wav: 'audio/wav', woff2: 'font/woff2', ttf: 'font/ttf', txt: 'text/plain', zip: 'application/zip'};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1');
  if (u.pathname === '/licences.json') { res.writeHead(200, {'content-type': 'application/json'}); res.end(LIST); return; }
  let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (p.endsWith('/sw.js') || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(res);
});
const BASE = `http://127.0.0.1:${PORT}/duetblox/`;
const KG = (lang, stars = {}) => JSON.stringify({version: 1, profiles: {'owl-1': {animal: 'owl', color: 1, stars, created: 1}, 'tiger-3': {animal: 'tiger', color: 3, stars: {w1: 3, w2: 2}, created: 2}, 'parrot-4': {animal: 'parrot', color: 4, stars: {w1: 3}, created: 3}}, current: 'owl-1', settings: {lang, voiceOn: false, voiceLang: 'app', sound: false, openAll: false}});
const WARM = {w1: 3, w2: 3, w3: 2, 'u1-1': 3, 'u1-2': 2};
const SIZES = {phone: {viewport: {width: 405, height: 720}, scale: 1080 / 405, touch: true}, feature: {viewport: {width: 405, height: 720}, scale: 1080 / 405, touch: true}, 'tablet-7in': {viewport: {width: 960, height: 600}, scale: 2, touch: true}, 'tablet-10in': {viewport: {width: 1280, height: 800}, scale: 2, touch: true}};
const SHOTS = [
  ['phone', '01-home-en', 'en', 'demo', '#/'],
  ['phone', '02-titli-en', 'en', 'demo', '#/junior'],
  ['phone', '03-titli-stage-hi', 'hi', 'demo', '#/junior', async (p) => { await p.locator('button', {hasText: /^मंच$|^Stage$/}).first().click().catch(() => {}); await sleep(400); await p.locator('button', {hasText: /चलाओ|Play/}).first().click().catch(() => {}); await sleep(1800); }],
  ['phone', '04-kg-map-hg', 'hg', 'demo', '#/kg', null, KG('hg', WARM)],
  ['phone', '05-kg-lesson-hi', 'hi', 'demo', '#/kg', async (p) => { await p.click('[data-kg-stone="u1-3"]'); await sleep(2500); }, KG('hi', WARM)],
  ['phone', '06-pyblocks-hg', 'hg', 'full', '#/pyblocks', async (p) => { await sleep(3000); }],
  ['phone', '07-ml-en', 'en', 'full', '#/ml'],   // (ML Studio's screens are in English: the listing says so)
  ['phone', '08-learn-hi', 'hi', 'demo', '#/learn'],
  ['tablet-7in', '01-home-en', 'en', 'demo', '#/'],
  ['tablet-7in', '02-titli-hi', 'hi', 'demo', '#/junior'],
  ['tablet-7in', '03-pyblocks-hg', 'hg', 'full', '#/pyblocks', async (p) => { await sleep(3000); }],
  ['tablet-7in', '04-kg-map-en', 'en', 'demo', '#/kg', null, KG('en', WARM)],
  ['tablet-10in', '01-blocks-en', 'en', 'full', '#/blocks', async (p) => { await p.waitForSelector('.editor-loading', {state: 'detached', timeout: 60000}).catch(() => {}); await sleep(2500); }],
  ['tablet-10in', '02-kg-lesson-hi', 'hi', 'demo', '#/kg', async (p) => { await p.click('[data-kg-stone="u1-2"]'); await sleep(2500); }, KG('hi', WARM)],
  ['tablet-10in', '03-titli-hg', 'hg', 'demo', '#/junior'],
  ['tablet-10in', '04-circuits-en', 'en', 'full', '#/circuits', async (p) => { await sleep(2000); }],
  // Build 28: the phone screens inside the feature graphics (not store screenshots): Titli Blocks' code view with Zuni
  ['feature', 'titli-code-en', 'en', 'demo', '#/junior'],
  ['feature', 'titli-code-hi', 'hi', 'demo', '#/junior'],
];
(async () => {
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const browser = await chromium.launch({headless: true, executablePath: process.env.CHROME || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
  let made = 0, blocked = 0;
  try {
    for (const [size, name, lang, mode, hash, act, kg] of SHOTS) {
      if (ONLY.length && !ONLY.includes(`${size}/${name}`)) continue;
      const S = SIZES[size];
      const ctx = await browser.newContext({viewport: S.viewport, deviceScaleFactor: S.scale, hasTouch: S.touch, isMobile: size === 'phone', serviceWorkers: 'block'});
      await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname === '127.0.0.1') return route.continue(); blocked++; return route.abort(); });
      await ctx.addInitScript(([l, full, h, k]) => {
        try {
          localStorage.setItem('duetjugnu.lang', l);
          if (full) localStorage.setItem('duet.lic.v1', JSON.stringify({h, u: '2099-12-31', a: ['jugnu'], n: '', k: '', t: Date.now()}));
          if (k) localStorage.setItem('duetblox:kg:v1', k);
        } catch (e) {}
      }, [lang, mode === 'full', H, kg || null]);
      const page = await ctx.newPage();
      await page.goto(BASE + hash);
      await sleep(1500);
      if (mode === 'demo') { await page.waitForSelector('#duet-gate .alt', {timeout: 20000}); await page.click('#duet-gate .alt'); await sleep(600); }
      await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
      if (act) await act(page);
      await sleep(1200);
      const dir = path.join(OUT, size); fs.mkdirSync(dir, {recursive: true});
      await page.screenshot({path: path.join(dir, name + '.png')});
      console.log('shot', size + '/' + name); made++;
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); console.log(`${made} screenshots; ${blocked} outside requests blocked`); }
})();
