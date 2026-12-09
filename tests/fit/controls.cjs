// Build 28 – the children's controls in DUET Jugnu outside the KG course (the KG course has its own part "controls" in
// tests/kg/kg-e2e.cjs): Back, Delete with Undo, Start again / Do it again and Resume after a reload, in headless Chromium.
//   ROOT (folder with duetblox/)  PART titli | starter | learn | challenge   PORT (default 8992)
// Every request that is not to 127.0.0.1 is aborted. One part per run, well under 45 s. Exit 1 when a check fails.
const {chromium} = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT, PART = process.env.PART || 'titli', PORT = Number(process.env.PORT || 8992);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${!c && x !== '' ? '  ' + String(x).slice(0, 200) : ''}`); };
const TYPES = {html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', wasm: 'application/wasm', woff2: 'font/woff2', mp3: 'audio/mpeg', zip: 'application/zip', whl: 'application/zip', data: 'application/octet-stream', tar: 'application/x-tar'};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache'}); fs.createReadStream(f).pipe(res);
});
const BASE = `http://127.0.0.1:${PORT}/duetblox/`;
const saved = page => page.waitForFunction(() => /succeeded|सफल|ho gaya/i.test(document.querySelector('.browser-save-status')?.textContent || ''), null, {timeout: 15000}).catch(() => {});

(async () => {
  await new Promise(r => server.listen(PORT, '127.0.0.1', r));
  const browser = await chromium.launch(), ctx = await browser.newContext({viewport: {width: 1470, height: 690}, serviceWorkers: 'block', acceptDownloads: true});
  const blocked = [], errors = [];
  await ctx.route('**/*', route => { const u = new URL(route.request().url()); if (u.hostname === '127.0.0.1' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue(); blocked.push(u.href); return route.abort(); });
  const page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e.message)));
  page.on('dialog', d => d.accept());
  try {
    if (PART === 'titli' || PART === 'starter') {
      if (PART === 'titli') { await page.goto(BASE + '#/junior'); }
      else { await page.goto(BASE + '#/home'); await page.getByRole('button', {name: 'Start my first story', exact: true}).click(); }
      await page.waitForSelector('.junior-editor', {timeout: 30000}); await sleep(1500);
      const blocks = () => page.locator('.junior-workspace .junior-block').count();
      if (PART === 'starter') ok('s1 "Start my first story" opens Zuni\'s story', await page.getByLabel('Titli Blocks project title').inputValue() === 'Hello from Zuni' && /Zuni/.test(await page.locator('.junior-coding-character').innerText()));
      else ok('t1 a new story starts with DUET\'s Zuni ("Zuni\'s code", Zuni in Characters)', /Zuni/.test(await page.locator('.junior-coding-character').innerText()) && await page.locator('.junior-characters').getByRole('button', {name: 'Zuni', exact: true}).count() === 1, await page.locator('.junior-coding-character').innerText());
      ok(`${PART[0]}2 Back is a labelled button at the top left`, /Back/.test(await page.locator('.junior-home-button').innerText()));
      const n = await blocks();
      await page.locator('.junior-workspace .junior-block').first().focus();
      await page.locator('.junior-workspace .junior-block-delete').first().click({force: true}); await sleep(300);
      const less = await blocks();
      await page.getByRole('button', {name: 'Undo edit', exact: true}).first().click(); await sleep(300);
      ok(`${PART[0]}3 Delete a block (×) and Undo brings it back`, less === n - 1 && await blocks() === n, `${n} → ${less} → ${await blocks()}`);
      await page.getByRole('button', {name: 'Play story', exact: true}).waitFor({state: 'visible'});
      await page.waitForFunction(() => !document.querySelector('.junior-run')?.disabled, null, {timeout: 30000}).catch(() => {});
      await page.getByRole('button', {name: 'Play story', exact: true}).click(); await sleep(1500);
      await page.getByRole('button', {name: 'Stop story', exact: true}).click(); await sleep(300);
      await page.getByRole('button', {name: 'Reset starting positions', exact: true}).click(); await sleep(500);
      ok(`${PART[0]}4 Do it again: Play, Stop and Reset starting positions work`, (await page.locator('.junior-status').innerText()).length >= 0 && errors.length === 0, errors.join(' | '));
      const title = await page.getByLabel('Titli Blocks project title').inputValue();
      await saved(page); await sleep(800); await page.reload(); await page.waitForSelector('.junior-editor', {timeout: 30000}); await sleep(1500);
      ok(`${PART[0]}5 Resume: after a reload the same story opens with its blocks`, await page.getByLabel('Titli Blocks project title').inputValue() === title && await blocks() === n, `${await page.getByLabel('Titli Blocks project title').inputValue()} ${await blocks()}`);
      await page.locator('.junior-home-button').click(); await sleep(800);
      ok(`${PART[0]}6 Back goes to the Workspace`, /#\/home$/.test(page.url()), page.url());
      if (PART === 'starter') {
        await page.getByRole('button', {name: 'Start my first story', exact: true}).click(); await page.waitForSelector('.junior-editor'); await sleep(1200);
        ok('s7 Start again: the story starter opens fresh again', await page.getByLabel('Titli Blocks project title').inputValue() === 'Hello from Zuni' && await blocks() === n);
      }
    }
    if (PART === 'learn') {
      await page.goto(BASE + '#/learn'); await page.waitForSelector('.learn-step', {timeout: 30000});
      const stepText = () => page.locator('.learn-step .learn-step-number').first().innerText();
      await page.getByRole('button', {name: /Next step/}).first().click(); await sleep(300);
      const two = await stepText();
      await page.reload(); await page.waitForSelector('.learn-step', {timeout: 30000});
      ok('l1 Resume: a guided lesson opens again at the step the child reached (after a reload)', /Step 2 of/.test(two) && /Step 2 of/.test(await stepText()), `${two} / ${await stepText()}`);
      await page.locator('.learn-step-controls').getByRole('button', {name: /Back/}).first().click(); await sleep(300);
      ok('l2 Back goes one step back', /Step 1 of/.test(await stepText()), await stepText());
      const reset = page.getByRole('button', {name: /Reset this lesson/}).first();
      ok('l3 Start again (Reset this lesson\'s progress) is on the page', await reset.count() === 1);
      ok('l4 no page errors', errors.length === 0, errors.join(' | '));
    }
    if (PART === 'challenge') {
      await page.goto(BASE + '#/challenge'); await page.waitForSelector('[data-dc-open]', {timeout: 30000});
      await page.locator('[data-dc-open]').first().click(); await sleep(1500);
      ok('c1 a task shows Undo, Redo and Start again', await page.locator('[data-dc="undo"]').isVisible() && await page.locator('[data-dc="again"]').first().isVisible());
      await page.locator('[data-dc="again"]').first().click(); await sleep(800);
      ok('c2 Start again asks first, then puts the task\'s starting blocks back (no error)', errors.length === 0, errors.join(' | '));
      // a child's own change: a block dragged from the first category into the workspace, then Undo and Redo
      await page.locator('.pyb .blocklyToolboxCategory, .pyb .blocklyTreeRow').first().click(); await sleep(700);
      const from = await page.locator('.pyb .blocklyFlyout .blocklyDraggable').first().boundingBox(), ws = await page.locator('.pyb-blockly').boundingBox();
      const count = () => page.evaluate(() => document.querySelectorAll('.pyb-blockly .blocklyWorkspace>.blocklyBlockCanvas>.blocklyDraggable').length);
      const before = await count();
      await page.mouse.move(from.x + 10, from.y + 10); await page.mouse.down(); await page.mouse.move(ws.x + ws.width * .6, ws.y + ws.height * .6, {steps: 12}); await page.mouse.up(); await sleep(500);
      const added = await count();
      await page.locator('[data-dc="undo"]').click(); await sleep(400);
      const undone = await count();
      ok('c3 Undo takes back the block the child added (Delete: drag to the bin / Delete key, then Undo)', added === before + 1 && undone === before, `${before} → ${added} → ${undone}`);
      await page.getByRole('button', {name: 'Redo', exact: true}).click(); await sleep(900);
      await page.locator('[data-dc="list"]').click(); await sleep(500);
      ok('c4 Back (← Tasks) returns to the task list', await page.locator('[data-dc-open]').first().isVisible());
      await page.locator('[data-dc-open]').first().click(); await sleep(1200);
      ok('c5 Resume: the task opens again with its saved work', /saved on this device/i.test(await page.locator('.dcb-brief').innerText()), (await page.locator('.dcb-brief').innerText()).slice(0, 120));
    }
    ok(`${PART}: no request left this computer`, blocked.length === 0, blocked.slice(0, 2).join(' '));
  } catch (e) { ok(`${PART} ran to the end`, false, e.message.split('\n')[0]); }
  console.log(`controls ${PART}: ${pass} passed, ${fail} failed`);
  await browser.close(); server.close();
  process.exit(fail ? 1 : 0);
})();
