// Browser test for Python Blocks.  Start the app first (dev or preview), then:
//   PYBLOCKS_URL=http://127.0.0.1:8701/ node scripts/pyblocks-e2e.mjs [screenshot-dir]
// Uses the locally installed Playwright + Chromium.  Prints PASS/FAIL lines and
// exits non-zero when any check fails.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const BASE = process.env.PYBLOCKS_URL || 'http://127.0.0.1:8701/';
const SHOTS = path.resolve(process.argv[2] || 'work/pyblocks-e2e');
await mkdir(SHOTS, {recursive: true});
const origin = new URL(BASE).origin;
const results = [];
const check = (name, ok, detail = '') => {results.push({name, ok}); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);};

function watch(page, label) {
  const problems = [], external = [];
  page.on('console', message => {if (message.type() === 'error') problems.push(`${label} console: ${message.text()}`);});
  page.on('pageerror', error => problems.push(`${label} pageerror: ${error.message}`));
  page.on('request', request => {const url = request.url(); if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) external.push(url);});
  return {problems, external};
}

async function openStudio(page) {
  await page.goto(BASE, {waitUntil: 'networkidle'});
  await page.locator('nav button[title="Python Blocks"]').click();
  await page.waitForSelector('.pyb-blockly .blocklySvg', {timeout: 60000});
  await waitReady(page);
}
const waitReady = page => page.waitForFunction(() => {
  const status = document.querySelector('.pyb-status');
  return status && !status.querySelector('.pyb-spinner') && /^(Ready\.|तैयार।|Taiyaar\.)/.test(status.textContent.trim());
}, null, {timeout: 90000});
const pythonText = page => page.locator('.pyb-code-pre').innerText();
async function openActivity(page, id) {
  await page.locator('.pyb-activities-button').click();
  await page.locator(`.pyb-drawer [data-activity="${id}"]`).click();
  await page.waitForFunction(() => !document.querySelector('.pyb-drawer'));
  await waitReady(page);
}
async function runAndWait(page, runSelector = '.pyb-run-main, .pyb-tabs .pyb-run') {
  await page.locator(runSelector).locator('visible=true').first().click();
  await page.waitForFunction(() => document.querySelector('.pyb-result') || document.querySelector('.pyb-problem') || /Stopped|रुक|Ruk/.test(document.querySelector('.pyb-status')?.textContent || ''), null, {timeout: 90000});
  return page.evaluate(() => ({pass: Boolean(document.querySelector('.pyb-result.is-pass')), fail: Boolean(document.querySelector('.pyb-result.is-fail')), stars: document.querySelectorAll('.pyb-result-summary .pyb-stars .on').length, problem: document.querySelector('.pyb-problem')?.textContent || null, text: (document.querySelector('.pyb-result-summary')?.textContent || '') + ' ' + (document.querySelector('.pyb-result')?.textContent || '')}));
}
async function loadSolution(page) {
  if (!(await page.locator('.pyb-help').count())) await page.locator('.pyb-help-toggle').click();
  for (let i = 0; i < 5; i++) {
    const hint = page.locator('.pyb-help .pyb-text-button', {hasText: /hint/i});
    if (!(await hint.count())) break;
    await hint.first().click();
  }
  page.once('dialog', dialog => dialog.accept());
  await page.locator('.pyb-help .pyb-text-button', {hasText: /solution/i}).click();
  await page.waitForTimeout(400);
}
const noHorizontalScroll = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

// Build 21: SECTION=desktop|phone|tablet|panel|offline (comma list) runs only those parts, so each fits in a short call;
// PYBLOCKS_PROXY points the browser at a proxy that goes nowhere (127.0.0.1 stays direct), so no test request can leave.
const SECTION = process.env.SECTION || '';
const want = name => !SECTION || SECTION.split(',').includes(name);
const browser = await chromium.launch(process.env.PYBLOCKS_PROXY ? {proxy: {server: process.env.PYBLOCKS_PROXY, bypass: '127.0.0.1,localhost'}} : {});
try {
if (want('desktop')) {
  // ---------------------------------------------------------------- desktop
  const desktop = await browser.newContext({viewport: {width: 1366, height: 860}});
  const page = await desktop.newPage();
  const seen = watch(page, 'desktop');
  await openStudio(page);
  check('workspace opens with Blockly, Python view and canvas', await page.locator('.pyb-blockly .blocklySvg').count() === 1 && await page.locator('.pyb-stage-canvas canvas').count() === 5);

  // Activity 1: edit the block's number like a student, watch the Python change, run.
  await openActivity(page, 'line');
  check('activity 1 starter Python shows turtle.forward(50)', /turtle\.forward\(50\)/.test(await pythonText(page)));
  await page.locator('.pyb-blockly .blocklyEditableField').first().click();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('150');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => /turtle\.forward\(150\)/.test(document.querySelector('.pyb-code-pre')?.innerText || ''), null, {timeout: 5000}).catch(() => {});
  check('editing a block updates the live Python text', /turtle\.forward\(150\)/.test(await pythonText(page)));
  let outcome = await runAndWait(page);
  check('activity 1 auto-check passes with 3 stars', outcome.pass && outcome.stars === 3, `${outcome.stars} stars`);
  await page.screenshot({path: path.join(SHOTS, 'desktop-activity1-pass.png')});

  // Activity 2 built by dragging blocks from the toolbox, as a student would.
  await openActivity(page, 'corner');
  const dragFromToolbox = async (category, label) => {
    await page.locator('.pyb-blockly .blocklyToolboxCategory', {hasText: category}).first().click();
    const source = page.locator('.pyb-blockly svg.blocklyFlyout .blocklyBlockCanvas > g', {hasText: label}).first();
    await source.waitFor({state: 'visible'});
    const from = await source.boundingBox();
    const stack = await page.locator('.pyb-blockly svg.blocklySvg .blocklyBlockCanvas > g').first().boundingBox();
    await page.mouse.move(from.x + 10, from.y + 12);
    await page.mouse.down();
    await page.mouse.move(from.x + 60, from.y + 40, {steps: 5});
    await page.mouse.move(stack.x + 10, stack.y + stack.height - 2, {steps: 12});
    await page.mouse.up();
    await page.waitForTimeout(400);
  };
  await dragFromToolbox('Turtle', 'turn left');
  await dragFromToolbox('Turtle', 'move forward');
  const corner = await pythonText(page);
  check('dragging blocks from the toolbox builds the program', /turtle\.forward\(100\)\n\s*turtle\.left\(90\)\n\s*turtle\.forward\(100\)/.test(corner), corner.replace(/\n/g, '⏎').slice(0, 90));
  outcome = await runAndWait(page);
  check('activity 2 (dragged blocks) passes with 3 stars', outcome.pass && outcome.stars === 3, `${outcome.stars} stars`);
  const download = page.waitForEvent('download', {timeout: 10000});
  await page.locator('.pyb-chip', {hasText: 'PNG'}).click();
  check('Save PNG downloads the drawing', /corner-drawing\.png$/.test((await download).suggestedFilename()));
  await page.screenshot({path: path.join(SHOTS, 'desktop-activity2-dragged.png')});

  // Square with a loop: starter fails, the solution passes and shows a for loop.
  await openActivity(page, 'square-loop');
  outcome = await runAndWait(page);
  check('square-loop starter is rejected with try-again feedback', outcome.fail && !outcome.pass);
  check('try-again shows a match score and differences', /Match: \d+%/.test(outcome.text) && await page.locator('.pyb-result-summary .pyb-small-button').count() === 1);
  await loadSolution(page);
  const squareCode = await pythonText(page);
  check('square-loop solution Python has a for loop', /for count in range\(4\):\n\s{4}turtle\.forward\(100\)\n\s{4}turtle\.left\(90\)/.test(squareCode), squareCode.replace(/\n/g, '⏎').slice(0, 120));
  await page.locator('.pyb-speed input').fill('10');
  outcome = await runAndWait(page);
  check('square-loop solution passes the auto-check', outcome.pass && outcome.stars >= 1);

  // Octagon in text mode: write Python directly.
  await openActivity(page, 'octagon');
  await page.locator('.pyb-pane-code .pyb-small-button', {hasText: 'Switch to text'}).click();
  const editor = page.locator('.pyb-code-input');
  await editor.fill('import turtle\n\nturtle.fillcolor("red")\nturtle.begin_fill()\nfor side in range(8):\n    turtle.forward(60)\n    turtle.left(45)\nturtle.end_fill()\n');
  outcome = await runAndWait(page);
  check('octagon written as text passes with 3 stars', outcome.pass && outcome.stars === 3, `${outcome.stars} stars`);

  // Rules activity with random numbers.
  await openActivity(page, 'confetti');
  await loadSolution(page);
  check('confetti solution Python uses random', /random\.randint\(-250, 250\)/.test(await pythonText(page)));
  outcome = await runAndWait(page);
  check('confetti (random, rule check) passes', outcome.pass);
  await page.screenshot({path: path.join(SHOTS, 'desktop-confetti.png')});

  // Flower (nested loops + fill + colours).
  await openActivity(page, 'flower');
  await loadSolution(page);
  outcome = await runAndWait(page);
  check('eight-petal flower solution passes', outcome.pass);
  await page.screenshot({path: path.join(SHOTS, 'desktop-flower.png')});

  // Errors highlight the line and explain the problem.
  await openActivity(page, 'sandbox');
  if (await page.locator('.pyb-pane-code .pyb-small-button', {hasText: 'Switch to text'}).count()) await page.locator('.pyb-pane-code .pyb-small-button', {hasText: 'Switch to text'}).click();
  await page.locator('.pyb-code-input').fill('import turtle\nturtle.forward(50)\nturtle.pencolor("purpel")\n');
  outcome = await runAndWait(page);
  check('a Python error is shown with a friendly explanation', /bad color string/.test(outcome.problem || '') && await page.locator('.pyb-line.is-error[data-line="3"]').count() === 1);

  // Stop during a slow drawing.
  await page.locator('.pyb-code-input').fill('import turtle\nfor i in range(200):\n    turtle.forward(5)\n    turtle.left(3)\n');
  await page.locator('.pyb-speed input').fill('1');
  await page.locator('.pyb-run-main').click();
  await page.waitForFunction(() => document.querySelector('.pyb-line.is-running'), null, {timeout: 30000});
  check('running line is highlighted while drawing', await page.locator('.pyb-line.is-running').count() === 1);
  await page.locator('.pyb-run-main.is-stop').click();
  await page.waitForFunction(() => /Stopped/.test(document.querySelector('.pyb-status')?.textContent || ''), null, {timeout: 10000}).catch(() => {});
  check('Stop halts the drawing', /Stopped/.test(await page.locator('.pyb-status').innerText()));
  await page.locator('.pyb-speed input').fill('8');

  // Languages.
  await openActivity(page, 'square');
  await page.screenshot({path: path.join(SHOTS, 'desktop-en.png')});
  await page.locator('.pyb-head .learn-languages button[lang="hi"]').click();
  await page.waitForTimeout(800);
  check('Hindi switches activity text', (await page.locator('.pyb-goal').innerText()).includes('वर्ग'));
  check('Hindi switches block labels', (await page.locator('.pyb-blockly').innerText()).includes('कछुआ'));
  outcome = await runAndWait(page);
  check('runs and checks in Hindi', outcome.fail || outcome.pass);
  await page.screenshot({path: path.join(SHOTS, 'desktop-hi.png')});
  await page.locator('.pyb-head .learn-languages button[lang="hi-Latn"]').click();
  await page.waitForTimeout(800);
  check('Hinglish switches activity text', (await page.locator('.pyb-goal').innerText()).includes('banaiye'));
  check('Hinglish switches block labels', (await page.locator('.pyb-blockly').innerText()).includes('Kachhua'));
  await page.screenshot({path: path.join(SHOTS, 'desktop-hng.png')});
  await page.locator('.pyb-activities-button').click();
  await page.screenshot({path: path.join(SHOTS, 'desktop-activity-list-hng.png')});
  check('activity list has 60+ activities', await page.locator('.pyb-drawer [data-activity]').count() >= 60);
  await page.locator('.pyb-drawer-head .pyb-icon-button').click();
  await page.locator('.pyb-head .learn-languages button[lang="en"]').click();

  // Progress survives a reload.
  await page.reload({waitUntil: 'networkidle'});
  await page.locator('nav button[title="Python Blocks"]').click();
  await page.waitForSelector('.pyb-blockly .blocklySvg');
  await page.locator('.pyb-activities-button').click();
  const starsAfter = await page.locator('.pyb-drawer [data-activity="line"] .pyb-stars .on').count();
  check('stars are kept in this browser after reload', starsAfter === 3, `${starsAfter} stars`);
  await page.locator('.pyb-drawer-head .pyb-icon-button').click();
  check('desktop has no horizontal page scroll', await noHorizontalScroll(page));
  check('desktop has no console errors', seen.problems.length === 0, seen.problems.slice(0, 3).join(' | '));
  check('no network requests leave the app origin', seen.external.length === 0, seen.external.slice(0, 3).join(' '));
  await desktop.close();
  }

if (want('phone')) {
  // ---------------------------------------------------------------- phone
  const phoneContext = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
  const phone = await phoneContext.newPage();
  const phoneSeen = watch(phone, 'phone');
  await openStudio(phone);
  await openActivity(phone, 'star');
  await phone.screenshot({path: path.join(SHOTS, 'phone-blocks.png')});
  check('phone shows the tab bar', await phone.locator('.pyb-tabs').isVisible());
  await phone.locator('.pyb-tabs button', {hasText: 'Python'}).click();
  await phone.screenshot({path: path.join(SHOTS, 'phone-python.png')});
  await phone.locator('.pyb-tabs button', {hasText: 'Blocks'}).click();
  await loadSolution(phone);
  const phoneOutcome = await runAndWait(phone, '.pyb-tabs .pyb-run');
  check('phone Run switches to the drawing and passes', phoneOutcome.pass && await phone.locator('.pyb-pane-stage').isVisible());
  await phone.screenshot({path: path.join(SHOTS, 'phone-drawing.png'), fullPage: true});
  await phone.locator('.pyb-head .learn-languages button[lang="hi"]').click();
  await phone.waitForTimeout(600);
  await phone.locator('.pyb-tabs button').first().click();
  await phone.screenshot({path: path.join(SHOTS, 'phone-hi-blocks.png')});
  check('phone has no horizontal page scroll', await noHorizontalScroll(phone));
  await phone.setViewportSize({width: 360, height: 740});
  await phone.waitForTimeout(400);
  check('360 px wide has no horizontal page scroll', await noHorizontalScroll(phone));
  await phone.screenshot({path: path.join(SHOTS, 'phone-360.png')});
  check('phone has no console errors', phoneSeen.problems.length === 0, phoneSeen.problems.slice(0, 3).join(' | '));
  await phoneContext.close();
  }

  // ---------------------------------------------------------------- tablet / panel
  for (const [name, viewport] of [['tablet', {width: 1024, height: 768}], ['panel', {width: 1920, height: 1080}]].filter(([name]) => want(name))) {
    const context = await browser.newContext({viewport});
    const tab = await context.newPage();
    const tabSeen = watch(tab, name);
    await openStudio(tab);
    await openActivity(tab, 'rainbow');
    await loadSolution(tab);
    const tabOutcome = await runAndWait(tab);
    check(`${name} (${viewport.width}×${viewport.height}) rainbow solution passes`, tabOutcome.pass);
    check(`${name} shows blocks and the drawing together`, await tab.locator('.pyb-pane-blocks').isVisible() && await tab.locator('.pyb-stage-canvas').isVisible());
    // (a 1920 px panel has no tab bar: the click is skipped after a short wait – Build 21, so a section fits one call)
    await tab.locator('.pyb-tabs button[data-tab="code"]').locator('visible=true').first().click({timeout: 3000}).catch(() => {});
    check(`${name} shows the Python text`, /turtle\.circle\(r, 180\)/.test(await pythonText(tab)) && await tab.locator('.pyb-code-pre').isVisible());
    await tab.locator('.pyb-tabs button[data-tab="stage"]').locator('visible=true').first().click({timeout: 3000}).catch(() => {});
    await tab.screenshot({path: path.join(SHOTS, `${name}-rainbow.png`)});
    check(`${name} has no horizontal page scroll`, await noHorizontalScroll(tab));
    check(`${name} has no console errors`, tabSeen.problems.length === 0, tabSeen.problems.slice(0, 3).join(' | '));
    await context.close();
  }
  // ---------------------------------------------------------------- offline (production build only)
  const swResponse = want('offline') ? await fetch(new URL('sw.js', BASE)).catch(() => null) : null;
  if (swResponse?.ok && /javascript/.test(swResponse.headers.get('content-type') || '')) {
    const context = await browser.newContext({viewport: {width: 1366, height: 860}});
    const off = await context.newPage();
    const offSeen = watch(off, 'offline');
    await off.goto(BASE, {waitUntil: 'networkidle'});
    await off.locator('nav button[title="Offline"]').click();
    await off.locator('button', {hasText: 'Make available offline'}).click();
    await off.waitForFunction(() => /Your offline pack is ready/.test(document.body.innerText), null, {timeout: 180000});
    await off.locator('.offline-mode input[type="checkbox"]').click();
    await off.waitForFunction(() => document.querySelector('.offline-mode input[type="checkbox"]')?.checked, null, {timeout: 20000});
    await context.setOffline(true);
    await off.reload({waitUntil: 'load'});
    await openStudio(off);
    await openActivity(off, 'hexagon');
    await loadSolution(off);
    const offlineOutcome = await runAndWait(off);
    check('offline (prepared pack, network off): Python Blocks loads, runs and checks', offlineOutcome.pass);
    await off.screenshot({path: path.join(SHOTS, 'desktop-offline-hexagon.png')});
    check('offline run has no console errors', offSeen.problems.length === 0, offSeen.problems.slice(0, 3).join(' | '));
    await context.close();
  } else if (want('offline')) console.log('SKIP offline check: this server has no service worker (run the full production build).');
} catch (error) {
  check('test script finished without an exception', false, error.stack?.split('\n').slice(0, 3).join(' '));
} finally {
  await browser.close();
}
const failed = results.filter(result => !result.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed. Screenshots: ${SHOTS}`);
process.exit(failed ? 1 : 0);
