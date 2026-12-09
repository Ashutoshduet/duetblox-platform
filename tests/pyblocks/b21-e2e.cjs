// Build 21 – Python Blocks 2.0 in Chromium against a LOCAL copy of /duetblox/ (served on 127.0.0.1): Python text back
// to blocks, the step debugger, the Data and AI activities, touch on a phone, a 1920×1080 panel and screenshots in
// three languages. The browser's proxy goes nowhere and every request that is not to 127.0.0.1 is aborted: no test
// reaches the live site. One part per run, each well under 45 seconds; every part starts with a fresh browser.
//   env BASE (http://127.0.0.1:<port>/duetblox/), PART, SHOTS; PROFILE for PART=offline (the live-update check's
//   browser profile after its "update" phase: the new offline pack is in it; no server runs and nothing is fetched)
const {chromium} = require('playwright');
const path = require('path');
const {BASE, PART, SHOTS} = process.env;
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${!c && x !== '' ? '  ' + String(x).slice(0, 400) : ''}`); return c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RUN = Date.now().toString(36);

async function open({viewport = {width: 1366, height: 860}, touch = false, scale = 1, lang = null} = {}) {
  const browser = await chromium.launch({headless: true, proxy: {server: 'http://127.0.0.1:9', bypass: '127.0.0.1'}, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
  const ctx = await browser.newContext({viewport, hasTouch: touch, isMobile: touch && viewport.width < 900, deviceScaleFactor: scale, serviceWorkers: 'block'});
  const blocked = [];
  await ctx.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname === '127.0.0.1' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue(); blocked.push(u.href); return route.abort(); });
  if (lang) await ctx.addInitScript((l) => { try { localStorage.setItem('duetblox:lang', l); } catch {} }, lang);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => { errors.push(String(e.message)); console.log('  [page error] ' + String(e.message).slice(0, 200)); });
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
  return {browser, ctx, page, blocked, errors};
}
const shot = (page, n) => page.screenshot({path: path.join(SHOTS, `b21-${n}.png`)}).catch((e) => console.log('  (screenshot failed ' + e.message + ')'));
async function openActivity(page, id, lang = '') {
  await page.goto(`${BASE}?open=py.${id}${lang ? `&lang=${lang}` : ''}&run=${RUN}`);
  await page.waitForSelector('.pyb-blockly .blocklySvg', {timeout: 30000});
  await page.waitForFunction(() => { const s = document.querySelector('.pyb-status'); return s && !s.querySelector('.pyb-spinner'); }, null, {timeout: 30000});
}
async function loadSolution(page) {
  if (!(await page.locator('.pyb-help').count())) await page.locator('.pyb-help-toggle').click();
  for (let i = 0; i < 5; i++) {
    const hint = page.locator('.pyb-help .pyb-text-button:not(:has(svg))');
    if (!(await hint.count())) break;
    await hint.first().click();
  }
  page.once('dialog', (d) => d.accept());
  await page.locator('.pyb-help .pyb-text-button:has(svg)').last().click();
  await sleep(500);
}
const pythonText = (page) => page.locator('.pyb-code-pre').innerText();
async function runAndWait(page, sel = '.pyb-run-main, .pyb-tabs .pyb-run') {
  await page.locator(sel).locator('visible=true').first().click();
  await page.waitForFunction(() => document.querySelector('.pyb-result') || document.querySelector('.pyb-problem'), null, {timeout: 30000});
  return page.evaluate(() => ({pass: Boolean(document.querySelector('.pyb-result.is-pass')), stars: document.querySelectorAll('.pyb-result-summary .pyb-stars .on').length, problem: document.querySelector('.pyb-problem')?.textContent || null, text: document.querySelector('.pyb-result')?.textContent || ''}));
}
async function startSteps(page, sel = '.pyb-run-bar .pyb-debug-start') {
  await page.locator(sel).locator('visible=true').first().click();
  await page.waitForSelector('.pyb-debug', {timeout: 30000});
}
const where = (page) => page.locator('.pyb-debug-where strong').innerText();
const varText = (page, name) => page.locator(`.pyb-vars tr[data-var="${name}"] td .pyb-var-value`).first().innerText().catch(() => null);
const noHScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const inkOnCanvas = (page) => page.evaluate(() => { const c = document.querySelector('.pyb-stage-canvas canvas[data-layer="draw"]'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i]) n++; return n; });

(async () => {
  let o;
  try {
    if (PART === 'offline') {
      const ctx = await chromium.launchPersistentContext(process.env.PROFILE, {headless: true, viewport: {width: 1366, height: 860}, proxy: {server: 'http://127.0.0.1:9', bypass: '127.0.0.1'}, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
      const fetched = [];
      await ctx.route('**/*', (route) => { fetched.push(route.request().url()); return new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort(); });
      await ctx.setOffline(true);
      const page = ctx.pages()[0] || await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message)));
      o = {browser: {close: () => ctx.close()}, ctx, page, blocked: [], errors};
      await openActivity(page, 'harvest-trend');
      await loadSolution(page);
      await startSteps(page);
      for (let i = 0; i < 6; i++) await page.locator('[data-debug="next"]').click();
      ok('offline (no server, no network): the step debugger runs Python from the offline pack', /^Step 7 of \d+$/.test(await where(page)) && (await varText(page, 'yields')) !== null, await where(page));
      await page.locator('.pyb-debug-button.is-close').click();
      const r = await runAndWait(page);
      ok('offline: a Data and AI activity runs and is checked', r.pass, JSON.stringify(r));
      await page.locator('.pyb-pane-code .pyb-small-button', {hasText: 'Switch to text'}).click();
      await page.locator('.pyb-code-input').fill('import turtle\nfor count in range(3):\n    turtle.forward(60)\n    turtle.left(120)\nprint(1, 2)\n');
      await page.locator('.pyb-pane-code .pyb-small-button', {hasText: 'Back to blocks'}).click();
      await sleep(500);
      ok('offline: back to blocks works', /text-only/.test(await page.locator('.pyb-status').innerText()), await page.locator('.pyb-status').innerText());
      ok('offline: nothing came from a server (the worker answered everything)', !fetched.some((u) => !/^(data|blob):/.test(u) && !u.startsWith(BASE)), fetched.filter((u) => !u.startsWith(BASE)).slice(0, 3).join(' '));
    }
    if (PART === 'back') {
      o = await open();
      const {page} = o;
      await openActivity(page, 'square');
      await page.locator('.pyb-pane-code .pyb-small-button', {hasText: 'Switch to text'}).click();
      const typed = "import turtle\n# my square\nfor side in range(4):\n    turtle.forward(100)\n    turtle.left(90)\nprint('sides', side + 1)\n";
      await page.locator('.pyb-code-input').fill(typed);
      await page.locator('.pyb-pane-code .pyb-small-button', {hasText: 'Back to blocks'}).click();
      await sleep(600);
      const status = await page.locator('.pyb-status').innerText();
      ok('back to blocks: the message counts block lines and text-only lines', /3 lines became blocks; text-only \(grey\) lines: 1\./.test(status), status);
      ok('no confirm dialog and no lost text: the grey block shows the line as typed', (await page.locator('.pyb-blockly .blocklyText', {hasText: "print('sides', side + 1)"}).count()) === 1);
      ok('the note block keeps the comment', (await page.locator('.pyb-blockly .blocklyText', {hasText: '# my square'}).count()) === 1);
      const py = await pythonText(page);
      ok('the Python from the blocks keeps every line', py.includes('# my square') && py.includes('for side in range(4):') && py.includes("print('sides', side + 1)"), py.replace(/\n/g, '⏎'));
      const r = await runAndWait(page);
      ok('it runs and passes with 3 stars', r.pass && r.stars === 3, JSON.stringify(r));
      ok('the printed text is there', /sides 4/.test(await page.locator('.pyb-console pre').innerText()));
      await shot(page, 'back-desktop-en');
      await page.locator('.pyb-replaced .pyb-text-button').click();
      await sleep(300);
      ok('Undo brings the typed text back in text mode', (await page.locator('.pyb-code-input').inputValue()) === typed);
      // a text that is all blocks: the "all lines" message
      await page.locator('.pyb-code-input').fill('import turtle\nfor count in range(5):\n    turtle.forward(80)\n    turtle.left(72)\n');
      await page.locator('.pyb-pane-code .pyb-small-button', {hasText: 'Back to blocks'}).click();
      await sleep(500);
      ok('all-blocks text: "all 3 lines are blocks again"', /all 3 lines are blocks again/.test(await page.locator('.pyb-status').innerText()), await page.locator('.pyb-status').innerText());
      ok('the repeat block is back', (await page.locator('.pyb-blockly .blocklyText', {hasText: 'repeat'}).count()) >= 1 || (await pythonText(page)).includes('for count in range(5):'));
      // the saved work is blocks again after a reload
      await page.reload();
      await page.waitForSelector('.pyb-blockly .blocklySvg', {timeout: 30000});
      ok('after a reload the activity is in blocks with the new program', !(await page.locator('.pyb-text-mode-cover').count()) && (await pythonText(page)).includes('turtle.left(72)'));
    }
    if (PART === 'debug') {
      o = await open();
      const {page} = o;
      await openActivity(page, 'sleep-survey');
      await loadSolution(page);
      await startSteps(page);
      const first = await where(page);
      const total = Number(/of (\d+)/.exec(first)?.[1]);
      ok('the debugger opens at step 1 with all steps recorded', /^Step 1 of \d+$/.test(first) && total > 40, first);
      ok('the first line is highlighted in the Python view', (await page.locator('.pyb-line.is-running[data-line]').count()) === 1);
      for (let i = 0; i < 3; i++) await page.locator('[data-debug="next"]').click();
      ok('next step moves on', /^Step 4 of /.test(await where(page)), await where(page));
      ok('the variable box shows the list short with its length', /^\[8, 9, 7, 8, 10, 6, …\]$/.test(await varText(page, 'sleep') || '') && /8 items/.test(await page.locator('.pyb-vars tr[data-var="sleep"]').innerText()), await varText(page, 'sleep'));
      await page.waitForFunction(() => document.querySelectorAll('.pyb-chips .pyb-value-chip').length >= 2, null, {timeout: 3000}).catch(() => {});
      ok('value chips sit beside the blocks', (await page.locator('.pyb-chips .pyb-value-chip').count()) >= 2);
      ok('name = value notes sit beside the Python lines', (await page.locator('.pyb-line-note').count()) >= 2);
      await page.locator('.pyb-debug-button[aria-label="Step back"]').click();
      ok('step back', /^Step 3 of /.test(await where(page)));
      // run to here: tap the line that works out the average
      const avgLine = page.locator('.pyb-code-pre .pyb-line', {hasText: 'avg = total / len(sleep)'});
      await avgLine.click();
      ok('tapping a line marks it for "Run to here"', /Run to line \d+/.test(await page.locator('[data-debug="here"]').innerText()));
      await page.locator('[data-debug="here"]').click();
      await sleep(300);
      ok('run to here stops before that line, with total = 64', /avg = total \/ len\(sleep\)/.test(await page.locator('.pyb-debug-line').innerText()) && (await varText(page, 'total')) === '64', await varText(page, 'total'));
      ok('the eight dots are drawn by then', (await inkOnCanvas(page)) > 50);
      ok('the block of that line is lit', (await page.locator('.pyb-blockly .blocklyHighlighted, .pyb-blockly [filter*="lowFilter"]').count()) >= 1, 'no lit block found');
      await page.locator('[data-debug="next"]').click();
      ok('after the line runs, avg = 8.0 and changed is marked', (await varText(page, 'avg')) === '8.0' && (await page.locator('.pyb-vars tr.is-changed').count()) >= 1, await varText(page, 'avg'));
      await shot(page, 'debug-desktop-en');
      // keyboard: → and ←
      await page.locator('[data-debug="next"]').focus();
      const before = await where(page);
      await page.keyboard.press('ArrowRight');
      ok('the → key steps on', (await where(page)) !== before);
      // play to the end
      await page.locator('.pyb-speed input').fill('10');
      await page.locator('.pyb-debug-button[aria-label="Play"]').click();
      await page.waitForFunction(() => /The program has finished/.test(document.querySelector('.pyb-debug-where')?.textContent || ''), null, {timeout: 20000}).catch(() => {});
      ok('play walks to the end', /The program has finished/.test(await page.locator('.pyb-debug-where').innerText()));
      ok('the printed average is in the output at the end', /Average sleep: 8\.0/.test(await page.locator('.pyb-console pre').innerText()));
      await page.locator('.pyb-debug-button[aria-label="Back to the start"]').click();
      ok('back to the start', /^Step 1 of /.test(await where(page)));
      await page.locator('.pyb-debug-button.is-close').click();
      ok('close: the panel, chips and notes go away', !(await page.locator('.pyb-debug').count()) && !(await page.locator('.pyb-value-chip').count()) && !(await page.locator('.pyb-line-note').count()));
      // an edit closes the debugger: the steps belong to the old program
      await startSteps(page);
      await page.locator('.pyb-pane-code .pyb-small-button', {hasText: 'Switch to text'}).click();
      ok('switching to text closes the steps', !(await page.locator('.pyb-debug').count()));
    }
    if (PART === 'limit') {
      o = await open();
      const {page} = o;
      await openActivity(page, 'sandbox');
      if (await page.locator('.pyb-pane-code .pyb-small-button', {hasText: 'Switch to text'}).count()) await page.locator('.pyb-pane-code .pyb-small-button', {hasText: 'Switch to text'}).click();
      await page.locator('.pyb-code-input').fill('n = 0\nwhile True:\n    n = n + 1\n');
      const t0 = Date.now();
      await startSteps(page);
      ok('a loop that never ends is stopped at the step limit, quickly', (Date.now() - t0) < 20000 && /Stopped after 2000 steps/.test(await page.locator('.pyb-debug-limit').innerText()), `${Date.now() - t0} ms`);
      ok('the first 2000 steps can still be walked', /^Step 1 of 200[01]$/.test(await where(page)), await where(page));
      ok('the page still answers', (await page.evaluate(() => 1 + 1)) === 2);
      await page.locator('.pyb-debug-button[aria-label="Play"]').click();
      await sleep(1500);
      await page.locator('.pyb-debug-button[aria-label="Pause"]').click();
      const at = await where(page);
      await sleep(800);
      ok('pause stops the walk', (await where(page)) === at, at);
      ok('n grows while stepping', Number(await varText(page, 'n')) >= 1, await varText(page, 'n'));
      // a program with an error: the last step shows the problem on its line
      await page.locator('.pyb-debug-button.is-close').click();
      await page.locator('.pyb-code-input').fill('a = 5\nb = 0\nprint(a / b)\n');
      await startSteps(page);
      await page.locator('.pyb-debug-button[aria-label="Play"]').click();
      await page.waitForFunction(() => /stopped here with a problem/.test(document.querySelector('.pyb-debug-where')?.textContent || ''), null, {timeout: 15000}).catch(() => {});
      ok('an error: the steps end with the problem shown', /stopped here with a problem/.test(await page.locator('.pyb-debug-where').innerText()) && /division by zero/.test(await page.locator('.pyb-problem').innerText()));
    }
    if (PART === 'data') {
      o = await open();
      const {page} = o;
      for (const id of ['rain-chart', 'mango-sorter', 'clean-sensor']) {
        await openActivity(page, id);
        const starter = await runAndWait(page);
        ok(`${id}: the starter is "not yet"`, !starter.pass, JSON.stringify(starter));
        await loadSolution(page);
        await page.locator('.pyb-speed input').fill('10');
        const r = await runAndWait(page);
        ok(`${id}: the solution passes (stars kept at 1 after "Show a solution")`, r.pass && r.stars >= 1, JSON.stringify(r));
      }
      await shot(page, 'data-clean-sensor-desktop-en');
      await page.locator('.pyb-activities-button').click();
      const level = page.locator('.pyb-drawer .pyb-level', {hasText: 'Data and AI'});
      ok('the activity list has Level 12 "Data and AI" with 13 activities', (await level.locator('[data-activity]').count()) === 13);
      ok('77 activities in the list', (await page.locator('.pyb-drawer [data-activity]').count()) === 78, 'free play + 77');
    }
    if (PART === 'touch') {
      o = await open({viewport: {width: 390, height: 844}, touch: true, scale: 2});
      const {page} = o;
      await openActivity(page, 'top-seller');
      await loadSolution(page);
      const steps = page.locator('.pyb-tabs .pyb-steps-tab');
      ok('phone: the tab bar has a Steps button', await steps.isVisible());
      const box = await steps.boundingBox();
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForSelector('.pyb-debug', {timeout: 30000});
      ok('phone: Steps opens the drawing tab with the debugger', await page.locator('.pyb-pane-stage').isVisible() && await page.locator('.pyb-debug').isVisible());
      const next = page.locator('[data-debug="next"]');
      for (let i = 0; i < 4; i++) { const b = await next.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await sleep(120); }
      ok('phone: tapping "Next step" moves on', /^Step 5 of /.test(await where(page)), await where(page));
      const sizes = await page.locator('.pyb-debug-button').evaluateAll((els) => els.map((e) => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)));
      ok('phone: every debugger button is at least 44 px', sizes.every((s) => s >= 44), sizes.join(','));
      ok('phone: the current line is shown in the panel (no need to switch tabs)', (await page.locator('.pyb-debug-line').innerText()).trim().length > 4);
      ok('phone: no horizontal page scroll', await noHScroll(page));
      const runOnScreen = () => page.evaluate(() => {const r = document.querySelector('.pyb-tabs .pyb-run').getBoundingClientRect(), bar = document.querySelector('.pyb-tabs').getBoundingClientRect(); return r.width > 40 && r.right <= Math.min(innerWidth, bar.right) + 1;});
      ok('phone: Run and Steps both fit in the tab bar', await runOnScreen());
      await page.setViewportSize({width: 360, height: 740});
      await sleep(300);
      ok('360 px: no horizontal page scroll', await noHScroll(page));
      ok('360 px: Run still fits in the tab bar', await runOnScreen());
      await shot(page, 'debug-phone-en');
    }
    if (PART === 'panel') {
      o = await open({viewport: {width: 1920, height: 1080}});
      const {page} = o;
      await openActivity(page, 'harvest-trend');
      await loadSolution(page);
      await startSteps(page);
      for (let i = 0; i < 12; i++) await page.locator('[data-debug="next"]').click();
      const sizes = await page.locator('.pyb-debug-button').evaluateAll((els) => els.map((e) => Math.min(e.getBoundingClientRect().width, e.getBoundingClientRect().height)));
      ok('1920×1080 panel: debugger buttons are big (≥ 46 px)', sizes.every((s) => s >= 46), sizes.join(','));
      ok('panel: blocks, Python and the drawing with the debugger are all on screen', await page.locator('.pyb-pane-blocks').isVisible() && await page.locator('.pyb-pane-code').isVisible() && await page.locator('.pyb-debug').isVisible());
      ok('panel: no horizontal page scroll', await noHScroll(page));
      await shot(page, 'debug-panel-1920-en');
    }
    if (PART.startsWith('shots-')) {
      // shots-<en|hi|hg>-<phone|panel>
      const [, lang, size] = PART.split('-');
      const words = {en: /Step \d+ of/, hi: /कदम \d+ \//, hg: /Step \d+ \//}[lang];
      const sizes = [['phone', {width: 390, height: 844}, true], ['panel', {width: 1920, height: 1080}, false]].filter(([name]) => !size || name === size);
      for (const [name, viewport, touch] of sizes) {
        o = await open({viewport, touch, scale: touch ? 2 : 1});
        const {page} = o;
        await openActivity(page, 'fair-data');
        await loadSolution(page);
        await page.locator('.pyb-head .learn-languages button[lang="' + ({en: 'en', hi: 'hi', hg: 'hi-Latn'}[lang]) + '"]').click();
        await sleep(600);
        await startSteps(page, touch ? '.pyb-tabs .pyb-steps-tab' : '.pyb-run-bar .pyb-debug-start');
        for (let i = 0; i < 9; i++) await page.locator('[data-debug="next"]').click();
        ok(`${lang} ${name}: the debugger speaks ${lang}`, words.test(await where(page)), await where(page));
        await shot(page, `debug-${name}-${lang}`);
        await page.locator('.pyb-debug-button.is-close').click();
        if (!touch) {
          await page.locator('.pyb-pane-code .pyb-bar-actions .pyb-small-button').first().click();   // to text
          await page.locator('.pyb-code-input').fill("import turtle\n# " + ({en: 'my square', hi: 'मेरा वर्ग', hg: 'mera square'}[lang]) + "\nfor side in range(4):\n    turtle.forward(100)\n    turtle.left(90)\nprint('sides', side + 1)\n");
          await page.locator('.pyb-pane-code .pyb-bar-actions .pyb-small-button').first().click();   // back to blocks
          await sleep(600);
          ok(`${lang} ${name}: the back-to-blocks message is in ${lang}`, lang === 'en' ? /text-only/.test(await page.locator('.pyb-status').innerText()) : /सिर्फ़-टेक्स्ट|sirf-text/.test(await page.locator('.pyb-status').innerText()), await page.locator('.pyb-status').innerText());
          await shot(page, `back-${name}-${lang}`);
        }
        await page.locator('.pyb-activities-button').click();
        await page.locator('.pyb-drawer .pyb-level', {hasText: {en: 'Data and AI', hi: 'डेटा और AI', hg: 'Data aur AI'}[lang]}).scrollIntoViewIfNeeded();
        await shot(page, `list-${name}-${lang}`);
        ok(`${lang} ${name}: no page errors`, o.errors.length === 0, o.errors.slice(0, 2).join(' | '));
        ok(`${lang} ${name}: nothing left the computer`, o.blocked.length === 0, o.blocked.slice(0, 3).join(' '));
        await o.browser.close(); o = null;
      }
    }
    if (o) {
      ok(`${PART}: no page errors`, o.errors.length === 0, o.errors.slice(0, 2).join(' | '));
      ok(`${PART}: nothing left the computer`, o.blocked.length === 0, o.blocked.slice(0, 3).join(' '));
    }
  } catch (e) {
    ok(`${PART}: test script finished without an exception`, false, e.stack?.split('\n').slice(0, 3).join(' '));
  } finally {
    if (o) await o.browser.close().catch(() => {});
    console.log(`${pass} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
  }
})();
