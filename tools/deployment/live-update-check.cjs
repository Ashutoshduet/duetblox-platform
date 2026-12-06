// A new DUETBlox build on top of the live files, in Chromium, against a LOCAL copy of the live /duetblox/ folder
// (live-mirror.py) served on 127.0.0.1 by serve-local.mjs. The browser's proxy goes nowhere and every request that is
// not to 127.0.0.1 is aborted, so nothing reaches the live site. One phase per run; the browser profile (service worker,
// offline pack, saved work) stays in PROFILE between them, like a student's browser between two visits.
//   old      the live app: open the Offline page and prepare the full offline pack (every file, checked)
//   update   (the new files are now in the folder) the app offers the new version; update.html loads it; the offline
//            pack is prepared again – unchanged files (Scratch, media, ML models, Python) come from the old pack, not
//            from the server (LOG shows every request)
//   offline  (the server is stopped too) the new app opens with no network: home, the Challenge (Python runs),
//            Python Blocks, an ML model file and the Scratch runtime from the pack
// env BASE (http://127.0.0.1:<port>/duetblox/), PROFILE, LOG, SHOTS, OLD and NEW (pack versions), NEWFILES (comma list)
const {chromium} = require('playwright');
const fs = require('fs'), path = require('path');
const {BASE, PROFILE, LOG, SHOTS, OLD, NEW, PHASE} = process.env;
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${!c && x !== '' ? '  ' + String(x).slice(0, 400) : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const status = (page) => page.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration(new URL('./', location.href).href);
  const w = navigator.serviceWorker.controller || reg?.active; if (!w) return null;
  return new Promise((done) => { const ch = new MessageChannel(); ch.port1.onmessage = (e) => done(e.data); w.postMessage({type: 'STATUS'}, [ch.port2]); setTimeout(() => done(null), 15000); });
});
const logLines = () => (fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean) : []);
(async () => {
  const ctx = await chromium.launchPersistentContext(PROFILE, {headless: true, viewport: {width: 1366, height: 900}, proxy: {server: 'http://127.0.0.1:9', bypass: '127.0.0.1'}, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
  await ctx.route('**/*', (route) => (new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort()));
  const page = ctx.pages()[0] || await ctx.newPage();
  page.on('pageerror', (e) => console.log('  [page error] ' + String(e.message).slice(0, 200)));
  const shot = (n) => page.screenshot({path: path.join(SHOTS, n + '.png')}).catch(() => {});
  try {
    if (PHASE === 'old') {
      await page.goto(BASE + '#/offline');
      const btn = page.getByRole('button', {name: /Make available offline|Check \/ repair offline files/});
      await btn.waitFor({timeout: 60000}); await page.waitForFunction(() => [...document.querySelectorAll('.offline-actions button')].some((b) => !b.disabled), null, {timeout: 60000});
      const s0 = await status(page);
      ok('o1 the live app (pack ' + OLD + ') installs its offline worker', s0 && s0.version === OLD, JSON.stringify(s0));
      const t0 = Date.now();
      await btn.click();
      await page.getByText('Your offline pack is ready').waitFor({timeout: 170000});
      const s1 = await status(page);
      ok(`o2 the full offline pack of the live app is prepared: ${s1 && s1.files} files, ${s1 && (s1.bytes / 1048576).toFixed(1)} MiB in ${((Date.now() - t0) / 1000).toFixed(0)} s`, s1 && s1.ready && s1.version === OLD, JSON.stringify(s1));
      await shot('dx-old-ready');
    }
    if (PHASE === 'update') {
      const before = logLines().length;
      await page.goto(BASE + '#/offline');
      const link = page.getByRole('link', {name: 'Load latest version'});
      await link.waitFor({timeout: 60000});
      ok('u1 the app (still the live version, from its offline pack) sees the newer version and offers it', true);
      await shot('dx-update-offer');
      await link.click();
      await page.waitForSelector('#saved');
      await page.check('#saved'); await page.click('#update');
      await page.waitForURL(/index\.html\?refresh=/, {timeout: 150000});
      await page.waitForLoadState('domcontentloaded');
      const s2 = await status(page);
      ok('u2 update.html loads the new version: the new worker controls the page (pack ' + NEW + ')', s2 && s2.version === NEW, JSON.stringify(s2));
      const main = await page.evaluate(() => [...document.scripts].map((s) => s.src).find((s) => /assets\/index-/.test(s)) || '');
      ok('u3 …and the page runs the new main chunk', (process.env.NEWFILES || '').split(',').some((f) => f && main.endsWith(f)), main);
      await page.goto(BASE + '#/offline');
      const btn = page.getByRole('button', {name: /Make available offline|Check \/ repair offline files/});
      await btn.waitFor({timeout: 60000}); await page.waitForFunction(() => [...document.querySelectorAll('.offline-actions button')].some((b) => !b.disabled), null, {timeout: 60000});
      const t0 = Date.now();
      await btn.click();
      await page.getByText('Your offline pack is ready').waitFor({timeout: 150000});
      const s3 = await status(page);
      ok(`u4 the new offline pack is ready (${s3 && s3.files} files, ${((Date.now() - t0) / 1000).toFixed(0)} s)`, s3 && s3.ready && s3.version === NEW, JSON.stringify(s3));
      const got = logLines().slice(before).filter((l) => / GET /.test(l)).map((l) => l.replace(/^\d+ GET /, ''));
      // PACK (the deploy's pack.json: changed and added files): a vendor file this update really changed may be fetched (Build 11: the Scratch editor)
      const pack = process.env.PACK ? JSON.parse(fs.readFileSync(process.env.PACK, 'utf8')) : null;
      const changedSet = new Set(pack ? [...pack.changed, ...pack.added] : []);
      const heavy = got.filter((u) => /\/(scratch|scratch-media|models|python|firmware|fonts|pyblocks)\//.test(u) && !changedSet.has(u.split('?')[0]));
      const bad404 = logLines().slice(before).filter((l) => /^404 /.test(l));
      ok('u5 the update fetched only the new and changed files; Scratch, its media, ML models, Python and firmware came from the old pack (' + got.length + ' requests)', heavy.length === 0, heavy.slice(0, 8).join(' '));
      ok('u6 no file was missing on the server', bad404.length === 0, bad404.slice(0, 5).join(' | '));
      if (pack) { const shell = new Set([BASE.replace(/^https?:\/\/[^/]+/, ''), ...['sw.js', 'offline-manifest.json', 'update.html', 'index.html'].map((f) => BASE.replace(/^https?:\/\/[^/]+/, '') + f)]);
        const other = [...new Set(got.map((u) => u.split('?')[0]))].filter((u) => !changedSet.has(u) && !shell.has(u));
        ok('u5b every file the update fetched is one this build changed or added (' + changedSet.size + ' in the deploy)', other.length === 0, other.slice(0, 8).join(' ')); }
      console.log('  requests during the update: ' + [...new Set(got)].sort().join(' '));
      await shot('dx-new-ready');
    }
    if (PHASE === 'offline') {
      await ctx.setOffline(true);
      await page.goto(BASE + '#/home').catch(() => {});
      await page.waitForSelector('nav, .sidebar, #root *', {timeout: 30000});
      const s4 = await status(page);
      ok('f1 with no network (server stopped) the new app opens from its offline pack', s4 && s4.version === NEW && s4.ready, JSON.stringify(s4));
      await page.goto(BASE + '?dc=s-blox-digits&lang=en#/challenge');
      await page.waitForSelector('[data-dc=brief]', {timeout: 60000});
      await page.waitForSelector('.pyb-pane-code textarea', {timeout: 30000});
      await page.fill('.pyb-pane-code textarea', 'n = int(input())\nprint(sum(int(d) for d in str(n)))\n');
      await page.click('[data-dc=check]');
      await page.waitForSelector('[data-dc=result]', {timeout: 120000});
      const sc = await page.$eval('[data-dc=result]', (e) => e.dataset.score);
      ok('f2 the Challenge opens offline and "Check my work" runs a right program in DUET Jugnu\'s Python (from the pack): 100', sc === '100', sc);
      await shot('dx-offline-challenge');
      await page.goto(BASE + '#/pyblocks');
      await page.waitForSelector('.pyb-pane-code', {timeout: 60000});
      ok('f3 Python Blocks opens offline', true);
      const pack = await page.evaluate(async () => (await fetch('offline-manifest.json').catch(() => null))?.status || 'no network');
      const files = await page.evaluate(async () => {
        const list = [];
        for (const name of await caches.keys()) for (const r of await (await caches.open(name)).keys()) list.push(r.url);
        const out = {};
        // (an older pack's cache may still list an older Scratch entry page that the new worker no longer serves: any one served is enough)
        for (const [k, re] of Object.entries({model: /\/models\/.+\.json$/, shard: /\/models\/.+\.bin$/, media: /\/scratch-media\//, scratch: /\/scratch\/index-[0-9a-f]+\.html$/, python: /\/python\/runtime\/pyodide\.asm\.wasm$/})) {
          const us = [...new Set(list.filter((u) => re.test(u)))].slice(0, 4);
          const st = []; for (const u of us) st.push(await fetch(u).then((r) => r.status).catch(() => 'failed'));
          out[k] = !us.length ? 'none' : st.includes(200) ? 200 : st[0];
        }
        return out;
      });
      ok('f4 ML model files, Scratch, its media and the Python runtime are served offline by the new worker', Object.values(files).every((v) => v === 200), JSON.stringify(files));
      console.log('  (offline-manifest.json itself without network: ' + pack + ')');
      await shot('dx-offline-pyblocks');
    }
  } catch (e) { ok('phase ' + PHASE + ' ran to the end', false, e && e.stack); }
  await ctx.close();
  console.log(`\nDUETBlox live update check, phase ${PHASE}: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
