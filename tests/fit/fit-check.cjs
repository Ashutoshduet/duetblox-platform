// Build 28 – "DUET Jugnu fits one screen with no layout jumps": the measuring test (headless Chromium on the owner's
// computer). It serves ROOT (a folder that holds duetblox/) on 127.0.0.1 and aborts every other request.
//   PART=fit   SIZES=1470x690,1366x657 ROUTES=pyblocks,junior,…  – for each window size and studio screen:
//              page  = how far the page itself scrolls (must be 0), hs = sideways scroll (must be 0),
//              keys  = the important parts of that screen (Run, stage, output, palette, characters …): ok = fully on screen
//                      without any scrolling, part/cut = partly / not on screen, inner = only by scrolling inside a pane,
//              cut   = buttons / fields / canvases below the window that only a page scroll reaches (or nothing: clip).
//              SHOTS + TAG: a picture per size and screen (TAG-<size>-<route>.png).
//   TOUCH=1: a touch screen (pointer: coarse), as on classroom panels and tablets
//   PART=jump  ROUTE=pyblocks SIZE=1470x690 – watches the panes of a screen every 50 ms (and Chromium's own layout-shift
//              entries) for 10 s of doing nothing, then during and after Run, a hint, a language switch, Save, and
//              the screen's own messages. Any change of a pane's place or size is a jump (must be 0).
// (A pane that is shown or hidden – a tab switch – is not a move; one that changes place or size while shown is.)
//   CONTRAST=1 (with PART=fit): the words on the children's Back / Continue / Undo / Do it again pills and Titli's Back –
//              text colour against the colour behind it (WCAG contrast, AA = 4.5 : 1) and the size a child sees.
//   Build 28.2: the screens that show an iframe are also measured INSIDE it – Blocks (the Scratch-based editor): the
//              sprite fields, the first sprite tile (fully visible, not covered, e.g. by the add-sprite button), the
//              backdrop pane, the block palette and the code area; Titli Blocks: the stage picture inside its frame.
// One part per run, each well under 45 s. Exit 1 when a check fails (STRICT=1).
const {chromium} = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.ROOT, PART = process.env.PART || 'fit', PORT = Number(process.env.PORT || 8995);
const SHOTS = process.env.SHOTS || '', TAG = process.env.TAG || 'shot', STRICT = process.env.STRICT === '1';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TYPES = {html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', wasm: 'application/wasm', woff2: 'font/woff2', mp3: 'audio/mpeg', wav: 'audio/wav', txt: 'text/plain', zip: 'application/zip', py: 'text/plain', whl: 'application/zip', data: 'application/octet-stream', tar: 'application/x-tar'};
function serve() {
  return new Promise(resolve => {
    const s = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://127.0.0.1');
      let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
      if (!f.startsWith(path.resolve(ROOT)) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, {'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache'}); fs.createReadStream(f).pipe(res);
    });
    s.listen(PORT, '127.0.0.1', () => resolve(s));
  });
}
const BASE = `http://127.0.0.1:${PORT}/duetblox/`;
// The important parts of each screen: [name, selector (the first one shown counts)]
const KEYS = {
  pyblocks: [['run', '.pyb-run-main, .pyb-tabs .pyb-run'], ['stage', '.pyb-stage-canvas'], ['output', '.pyb-console'], ['palette', '.pyb .blocklyToolbox, .pyb .blocklyToolboxDiv'], ['blocks', '.pyb-blockly'], ['status', '.pyb-status']],
  challenge: [['run', '.pyb-run-main, .pyb-tabs .pyb-run, .pyb-run'], ['stage', '.pyb-stage-box'], ['work', '.pyb-main']],
  junior: [['run', '.junior-run, .junior-mobile-play'], ['stage', '.junior-stage-frame'], ['palette', '.junior-palette-content'], ['block', '.junior-palette-block'], ['characters', '.junior-characters'], ['code', '.junior-coding-area']],
  blocks: [['editor', '.editor-panel iframe']],
  kg: [['kg', '.kg-app, .kg, main']],
  python: [['run', '.python-toolbar .button.primary'], ['editor', '.python-source'], ['input', '.python-input-card textarea'], ['output', '.python-output']],
  ml: [['tabs', '.ml-mode-tabs'], ['collect', '.class-card'], ['train', '.training-card .button.primary, .training-card button'], ['test', '.test-card']],
  circuits: [['toolbar', '.circuit-toolbar'], ['work', '.circuit-work-area'], ['inspector', '.circuit-inspector']],
  boards: [['title', '.hardware-workflow-heading'], ['modes', '.hardware-mode-choice'], ['steps', '.hardware-guided-steps']],
  spice: [['editor', '.spice-editor'], ['run', '.spice-toolbar .button.primary'], ['results', '.spice-results']],
  classroom: [['join', '.classroom-card'], ['connect', '.classroom-card .button.primary']],
  home: [['start', '.home-intro'], ['cards', '.creation-cards']],
  learn: [['header', '.learn-header'], ['first', '.learn-center article, .learn-center .learn-card, .learn-center button']],
  projects: [['projects', '.projects-page .page-heading, .projects-page']],
  kgmap: [['map', '.kg-map'], ['back', '.kg-exit, .kg-back-btn']],
  kgpicker: [['picker', '.kg-picker'], ['back', '.kg-exit, .kg-back-btn']],
  kgstories: [['back', '.kg-back-btn']],
  kglesson: [['stage', '.kg-stage-main'], ['play', '.kg-play'], ['palette', '.kg-palette'], ['strip', '.kg-strips'], ['back', '.kg-map-btn, .kg-back-btn'], ['undo', '.kg-undo'], ['restart', '.kg-reset'], ['bin', '.kg-bin']],
  'ml-sound': [['tabs', '.ml-mode-tabs']], 'ml-pose': [['tabs', '.ml-mode-tabs']], 'ml-text': [['tabs', '.ml-mode-tabs']], 'ml-numbers': [['tabs', '.ml-mode-tabs']], 'ml-objects': [['tabs', '.ml-mode-tabs']],
};
const measure = (keys) => {
  const H = innerHeight, W = innerWidth, root = document.scrollingElement;
  const shown = e => { if (!e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const scrollers = e => { const out = []; for (let a = e.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) { const s = getComputedStyle(a); if (/(auto|scroll|hidden|clip)/.test(s.overflowY + s.overflowX)) out.push([a, s]); } return out; };
  const where = e => {
    const r = e.getBoundingClientRect(); let v = {l: Math.max(r.left, 0), t: Math.max(r.top, 0), r: Math.min(r.right, W), b: Math.min(r.bottom, H)};
    let inner = false, clip = false;
    for (const [a, s] of scrollers(e)) { const q = a.getBoundingClientRect(); v = {l: Math.max(v.l, q.left), t: Math.max(v.t, q.top), r: Math.min(v.r, q.right), b: Math.min(v.b, q.bottom)}; const scrolls = /(auto|scroll)/.test(s.overflowY) && a.scrollHeight > a.clientHeight + 1 || /(auto|scroll)/.test(s.overflowX) && a.scrollWidth > a.clientWidth + 1; if (scrolls) inner = true; else if ((r.bottom > q.bottom + 1 || r.top < q.top - 1) && /(hidden|clip)/.test(s.overflowY)) clip = true; }
    const area = Math.max(1, r.width * r.height), seen = Math.max(0, v.r - v.l) * Math.max(0, v.b - v.t);
    return {r, frac: seen / area, inner, clip};
  };
  const out = {H, W, page: Math.max(0, Math.round(root.scrollHeight - H)), hs: Math.max(0, Math.round(root.scrollWidth - W)), keys: {}, cut: [], clip: [], inner: 0};
  for (const [name, sel] of keys) {
    const e = [...document.querySelectorAll(sel)].find(shown);
    if (!e) { out.keys[name] = 'none'; continue; }
    const w = where(e); const sz = `${Math.round(w.r.width)}x${Math.round(w.r.height)}`;
    out.keys[name] = w.frac >= 0.95 ? `ok(${sz})` : w.frac > 0.05 ? `part${Math.round(w.frac * 100)}%${w.inner ? '-inner' : ''}(${sz} @${Math.round(w.r.top)}-${Math.round(w.r.bottom)})` : `${w.inner ? 'inner' : w.clip ? 'clip' : 'cut'}(${sz} @${Math.round(w.r.top)})`;
  }
  const items = [...document.querySelectorAll('.app button, .app input:not([type=hidden]), .app select, .app textarea, .app canvas, .app iframe, .app summary, .app [role=tab], .app pre')].filter(shown).filter(e => !e.closest('.modal-backdrop,.toast,.pyb-drawer-backdrop,dialog'));
  for (const e of items) {
    const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
    const off = r.bottom > H + 1 || r.right > W + 1; const w = where(e);
    const name = (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 24) || e.tagName;
    if (w.inner && w.frac < 0.95) { out.inner++; continue; }
    if (off) out.cut.push(`${name}@${Math.round(r.top)}`); else if (w.clip && w.frac < 0.95) out.clip.push(`${name}@${Math.round(r.top)}`);
  }
  out.cut = out.cut.slice(0, 8); out.clip = out.clip.slice(0, 8);
  return out;
};

async function newPage(w, h) {
  const browser = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']});
  const ctx = await browser.newContext({viewport: {width: w, height: h}, serviceWorkers: 'block', acceptDownloads: true, hasTouch: w < 1000 || process.env.TOUCH === '1', isMobile: process.env.TOUCH === '1' && w < 1000, deviceScaleFactor: 1});
  const blocked = [];
  await ctx.route('**/*', route => { const u = new URL(route.request().url()); if (u.hostname === '127.0.0.1' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue(); blocked.push(u.href); return route.abort(); });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(String(e.message)));
  return {browser, ctx, page, blocked, errors};
}
// Screens that are a state of a route: [route, clicks …]
const STATES = {
  'ml-sound': ['ml', '.ml-mode-tabs button:nth-child(2)'], 'ml-pose': ['ml', '.ml-mode-tabs button:nth-child(3)'], 'ml-text': ['ml', '.ml-mode-tabs button:nth-child(4)'],
  'ml-numbers': ['ml', '.ml-mode-tabs button:nth-child(5)'], 'ml-objects': ['ml', '.ml-mode-tabs button:nth-child(6)'],
  kgpicker: ['kg'], kgmap: ['kg', '[data-kg-add]', '[data-kg-animal]', '[data-kg-color]'], kglesson: ['kg', '[data-kg-add]', '[data-kg-animal]', '[data-kg-color]', '.kg-stone:not([disabled])'],
  kgstories: ['kg', '[data-kg-add]', '[data-kg-animal]', '[data-kg-color]', '[data-kg-stories]'],
};
async function go(page, route0, first) {
  const [route, ...clicks] = STATES[route0] || [route0];
  if (first) await page.goto(BASE + '#/' + route, {waitUntil: 'load', timeout: 30000});
  else await page.evaluate(r => { location.hash = '#/' + r; }, route);
  for (const c of clicks) { await sleep(700); const l = page.locator(c).filter({visible: true}).first(); if (await l.count()) await l.click({timeout: 4000}).catch(() => {}); }
  if (clicks.length) await sleep(900);
  // a KG lesson opens with its goal film big: close it as a child would (the pulsing start button)
  for (let i = 0; i < 6 && route === 'kg' && await page.locator('[data-kg-goal="big"]').count(); i++) { await page.locator('.kg-goal-ok').first().click({timeout: 2000, force: true}).catch(() => {}); await sleep(600); }
  const sel = {pyblocks: '.pyb-main', junior: '.junior-stage-frame', python: '.python-grid', challenge: '.pyb-main', kg: '.kg-focus', blocks: '.editor-panel iframe', ml: '.ml-mode-tabs', circuits: '.duet-circuit-lab', boards: '.board-list', spice: '.spice-studio', classroom: '.classroom-page'}[route];
  if (sel) await page.waitForSelector(sel, {timeout: 15000}).catch(() => {});
  await sleep(route === 'pyblocks' || route === 'challenge' ? 1800 : 1100);
}

// Build 28.1: contrast of the words on the children's labelled controls (WCAG 2 relative luminance)
function contrast() {
  const rgba = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
  const lum = ([r, g, b]) => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const behind = e => { // the colour under e: composite every see-through background up to the first solid one (white page last)
    const layers = []; for (let a = e; a; a = a.parentElement) { const c = rgba(getComputedStyle(a).backgroundColor); if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; } }
    let out = [255, 255, 255]; for (const c of layers.reverse()) out = out.map((v, i) => v * (1 - c[3]) + c[i] * c[3]); return out; };
  const out = [];
  for (const b of document.querySelectorAll('.kg-back-btn, .kg-ctl, .junior-home-button')) {
    const r = b.getBoundingClientRect(); if (!r.width || getComputedStyle(b).visibility === 'hidden') continue;
    const label = b.querySelector('b, small, .junior-home-label') || b; if (!label.getBoundingClientRect().width) { out.push({name: (b.getAttribute('aria-label') || '').slice(0, 24), icon: true}); continue; }
    const fg = rgba(getComputedStyle(label).color), bg = behind(label); const L1 = lum(fg), L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const px = parseFloat(getComputedStyle(label).fontSize) * (label.currentCSSZoom || 1);
    const hex = c => '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    out.push({name: label.textContent.trim().slice(0, 24), cls: b.className.toString().replace(/\s+/g, '.').slice(0, 40), fg: hex(fg), bg: hex(bg), ratio: Math.round(ratio * 100) / 100, px: Math.round(px * 10) / 10, size: `${Math.round(r.width)}x${Math.round(r.height)}`});
  }
  return out;
}

// Build 28.2: inside the iframes (Scratch-based Blocks editor; Titli Blocks' stage)
function insideFrame(kind) {
  const W = innerWidth, H = innerHeight, mx = Math.max, mn = Math.min;
  const seen = e => { // the part of e that can be seen: inside the frame and every clipping ancestor
    if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return {f: 0, r};
    let v = {l: mx(r.left, 0), t: mx(r.top, 0), r: mn(r.right, W), b: mn(r.bottom, H)};
    for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) { const s = getComputedStyle(a); if (/(auto|scroll|hidden|clip)/.test(s.overflowX + s.overflowY)) { const q = a.getBoundingClientRect(); v = {l: mx(v.l, q.left), t: mx(v.t, q.top), r: mn(v.r, q.right), b: mn(v.b, q.bottom)}; } }
    return {f: mx(0, v.r - v.l) * mx(0, v.b - v.t) / (r.width * r.height), r};
  };
  const sz = r => `${Math.round(r.width)}x${Math.round(r.height)}`;
  const coveredBy = e => { const r = e.getBoundingClientRect(); for (const [x, y] of [[.5, .5], [.12, .12], [.88, .12], [.12, .88], [.88, .88]]) { const h = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); if (!h || !(h === e || e.contains(h))) return h ? (h.className.baseVal ?? h.className).toString().split(' ')[0].slice(0, 32) || h.tagName : 'nothing'; } return ''; };
  const out = {W, H, bad: []};
  if (kind === 'junior') {
    const c = document.querySelector('canvas'); const v = seen(c);
    out.text = `stage picture ${v ? (v.f >= .99 ? 'ok' : 'cut ' + Math.round(v.f * 100) + '%') + '(' + sz(v.r) + ')' : 'none'}`; if (!v || v.f < .99) out.bad.push('stage');
    return out;
  }
  const q = s => document.querySelector(s);
  const stage = seen(q("[class*='stage-wrapper_stage-wrapper_'] canvas"));
  const fields = [...document.querySelectorAll("[class*='sprite-info_sprite-info_'] input")].map(seen);
  const tileEl = q("[class*='sprite-selector-item_sprite-selector-item_']"); const tile = seen(tileEl); const cover = tileEl && tile.f >= .99 ? coveredBy(tileEl) : '';
  const add = q("[class*='sprite-selector_add-button_']"); let overlap = false;
  if (add && tileEl) { const a = add.getBoundingClientRect(), t = tileEl.getBoundingClientRect(); overlap = a.left < t.right - 2 && a.right > t.left + 2 && a.top < t.bottom - 2 && a.bottom > t.top + 2; }
  const backdrop = seen(q("[class*='stage-selector_stage-selector_']"));
  const flyout = seen(q('.blocklyFlyout')), code = seen(q('.blocklyMainBackground'));
  const fieldsOk = fields.length > 0 && fields.every(v => v && v.f >= .95);
  const tileOk = tile && tile.f >= .99 && !cover && !overlap;
  const backOk = backdrop && backdrop.f >= .9;
  const palOk = flyout && flyout.f > .5 && flyout.r.height * flyout.f >= 150;
  const codeOk = code && code.r.width >= 250 && code.r.height * code.f >= 150;
  if (!fieldsOk) out.bad.push('sprite fields'); if (!tileOk) out.bad.push('sprite tile'); if (!backOk) out.bad.push('backdrop'); if (!palOk) out.bad.push('palette'); if (!codeOk) out.bad.push('code');
  out.text = `stage ${stage ? sz(stage.r) : 'none'} · sprite fields ${fields.length ? (fieldsOk ? 'ok' : fields.filter(v => !v || v.f < .95).length + '/' + fields.length + ' cut') : 'none'} · first tile ${!tile ? 'none' : tile.f < .99 ? 'cut ' + Math.round(tile.f * 100) + '% visible' : cover ? 'covered by ' + cover : overlap ? 'under the add button' : 'ok'}${tile ? '(' + sz(tile.r) + ')' : ''} · backdrop ${backOk ? 'ok' : backdrop ? Math.round(backdrop.f * 100) + '%' : 'none'} · palette ${flyout ? Math.round(flyout.r.height * flyout.f) + 'px' : 'none'} · code ${code ? Math.round(code.r.width) + 'x' + Math.round(code.r.height * code.f) : 'none'}`;
  return out;
}

async function fit() {
  const sizes = (process.env.SIZES || '1470x690').split(','), routes = (process.env.ROUTES || 'pyblocks').split(',');
  let bad = 0;
  for (const s of sizes) {
    const [w, h] = s.split('x').map(Number);
    const o = await newPage(w, h);
    let first = true;
    for (const r of routes) {
      await go(o.page, r, first); first = false;
      const m = await o.page.evaluate(measure, KEYS[r] || []);
      const keyText = Object.entries(m.keys).map(([k, v]) => `${k}=${v}`).join(' ');
      const fail = m.page > 0 || m.hs > 0 || Object.values(m.keys).some(v => !v.startsWith('ok') && v !== 'none') || m.cut.length > 0;
      if (fail && !['home', 'learn'].includes(r)) bad++;
      console.log(`${fail ? 'FIT-' : 'FIT+'} ${s} ${r.padEnd(9)} page+${m.page} hs+${m.hs} | ${keyText} | cut ${m.cut.length}${m.cut.length ? ' ' + m.cut.join(', ') : ''}${m.clip.length ? ' | clip ' + m.clip.join(', ') : ''} | inner ${m.inner}`);
      if (r === 'blocks' || r === 'junior') {
        const fr = o.page.frames().find(f => /\/scratch\//.test(f.url()) && /mode=stage/.test(f.url()) === (r === 'junior'));
        if (!fr) { console.log(`  INSIDE-  ${s} ${r.padEnd(9)} no editor frame`); bad++; }
        else {
          await fr.waitForSelector(r === 'blocks' ? "[class*='sprite-selector-item_sprite-selector-item_']" : 'canvas', {timeout: 20000}).catch(() => {});
          await sleep(900);
          const m2 = await fr.evaluate(insideFrame, r).catch(e => ({bad: ['crash'], text: e.message.slice(0, 120), W: 0, H: 0}));
          if (m2.bad.length) bad++;
          console.log(`  INSIDE${m2.bad.length ? '-' : '+'}  ${s} ${r.padEnd(9)} frame ${m2.W}x${m2.H} | ${m2.text}${m2.bad.length ? ' | FAILS: ' + m2.bad.join(', ') : ''}`);
          if (SHOTS && r === 'blocks') await o.page.screenshot({path: path.join(SHOTS, `${TAG}-${s}-${r}.png`)});
        }
      }
      if (process.env.CONTRAST === '1') for (const c of await o.page.evaluate(contrast)) {
        if (c.icon) { console.log(`  CONTRAST  ${s} ${r.padEnd(9)} ${c.name}: picture only (no words at this size)`); continue; }
        const ok = c.ratio >= 4.5; if (!ok) bad++;
        console.log(`  CONTRAST${ok ? '+' : '-'} ${s} ${r.padEnd(9)} "${c.name}" ${c.cls} ${c.fg} on ${c.bg} = ${c.ratio}:1, words ${c.px} px, pill ${c.size}`);
      }
      if (SHOTS) await o.page.screenshot({path: path.join(SHOTS, `${TAG}-${s}-${r}.png`)});
    }
    if (o.errors.length) console.log(`page errors at ${s}: ${o.errors.slice(0, 3).join(' | ').slice(0, 300)}`);
    if (o.blocked.length) console.log(`blocked outside requests at ${s}: ${o.blocked.length}`);
    await o.browser.close();
  }
  console.log(`fit: ${bad} screen(s) do not fit`);
  return bad;
}

const PANES = {
  pyblocks: ['.pyb-head', '.pyb-main', '.pyb-pane-blocks', '.pyb-pane-code', '.pyb-pane-stage', '.pyb-blockly', '.pyb-blockly .blocklySvg', '.pyb-stage-canvas', '.pyb-console', '.pyb-run-bar'],
  challenge: ['.pyb-head', '.pyb-main', '.pyb-pane-blocks', '.pyb-pane-stage', '.pyb-stage-box'],
  junior: ['.junior-topbar', '.junior-layout', '.junior-code-panel', '.junior-coding-area', '.junior-palette', '.junior-stage-panel', '.junior-stage-frame', '.junior-runbar', '.junior-stage-more'],
  python: ['.python-studio', '.python-grid', '.python-editor-card', '.python-source', '.python-results-column', '.python-output-card', '.python-output'],
  ml: ['.ml-mode-tabs', '.ml-grid', '.ml-grid > *'],
  circuits: ['.duet-circuit-lab', '.circuit-work-area'],
  spice: ['.spice-layout', '.spice-editor'],
  boards: ['.board-list', '.board-detail'],
};
async function jump() {
  const route = process.env.ROUTE || 'pyblocks', [w, h] = (process.env.SIZE || '1470x690').split('x').map(Number);
  const o = await newPage(w, h); const {page} = o;
  await go(page, route, true); await sleep(1500);
  await page.evaluate(sels => {
    window.__jump = {phase: 'idle', moves: [], shifts: []};
    const rects = () => sels.flatMap(sel => [...document.querySelectorAll(sel)].slice(0, 4).map((e, i) => { const r = e.getBoundingClientRect(); return [`${sel}#${i}`, r.width || r.height ? [r.left, r.top, r.width, r.height].map(n => Math.round(n)).join(',') : 'hidden']; }));
    let last = new Map(rects());
    setInterval(() => { for (const [k, v] of rects()) { if (last.has(k) && last.get(k) !== v && v !== 'hidden' && last.get(k) !== 'hidden') window.__jump.moves.push(`${window.__jump.phase}: ${k} ${last.get(k)} -> ${v}`); last.set(k, v); } }, 50);
    try { new PerformanceObserver(list => { for (const e of list.getEntries()) if (e.value > 0.0001) window.__jump.shifts.push(`${window.__jump.phase}: ${e.value.toFixed(4)} ${e.hadRecentInput ? '(after input)' : ''} ${(e.sources || []).map(s => s.node ? (s.node.className || s.node.nodeName).toString().slice(0, 30) : '?').join(' ')}`); }).observe({type: 'layout-shift', buffered: false}); } catch {}
  }, PANES[route] || ['main']);
  const phase = name => page.evaluate(n => { window.__jump.phase = n; }, name);
  const click = async (sel, name) => { const l = page.locator(sel).filter({visible: true}).first(); if (await l.count()) { await l.click({timeout: 3000}).catch(() => {}); return true; } console.log(`  (no ${name} here)`); return false; };
  if (route === 'challenge') { await page.locator('[data-dc-open]').first().click().catch(() => {}); await sleep(1500); }
  await phase('idle'); await sleep(Number(process.env.IDLE || 10000));
  if (route === 'pyblocks' || route === 'challenge') {
    await phase('run'); await click('.pyb-run-main, .pyb-tabs .pyb-run', 'Run'); await sleep(7000);
    if (route === 'challenge') { await phase('check'); await click('[data-dc="check"]', 'Check'); await sleep(5000); await phase('hint'); await click('[data-dc="hint"]', 'hint'); await sleep(1000); }
    else { await phase('hint'); if (await click('.pyb-help-toggle', 'How it works')) { await sleep(600); await click('.pyb-help .pyb-text-button', 'hint'); await sleep(800); await click('.pyb-help-toggle', 'How it works'); await sleep(600); } }
    await phase('next activity'); await click('.pyb-step >> nth=1', 'next'); await sleep(1500); await click('.pyb-step >> nth=0', 'previous'); await sleep(1200);
    await phase('language'); await click('.pyb-languages button:nth-child(2)', 'हिन्दी'); await sleep(1200); await click('.pyb-languages button:nth-child(3)', 'Hinglish'); await sleep(1200); await click('.pyb-languages button:nth-child(1)', 'English'); await sleep(1200);
    await phase('error message'); await page.evaluate(() => {}); await click('.pyb-code-input', 'code');
  } else if (route === 'junior') {
    await phase('run'); await click('.junior-run, .junior-mobile-play', 'Play story'); await sleep(6000);
    await phase('language'); const sel = page.locator('.junior-lang select'); if (await sel.count()) { await sel.selectOption('hi').catch(() => {}); await sleep(1200); await sel.selectOption('hg').catch(() => {}); await sleep(1200); await sel.selectOption('en').catch(() => {}); await sleep(1200); }
    await phase('add block'); await click('.junior-palette-block', 'a block'); await sleep(1500);
    await phase('save'); await click('.junior-file-actions button:nth-child(3)', 'Save story'); await sleep(2500);
  } else if (route === 'python') {
    await phase('run'); await click('.python-toolbar .button.primary', 'Run Python'); await sleep(8000);
  } else if (route === 'ml') {
    await phase('tabs'); await click('.ml-mode-tabs button:nth-child(2)', 'sound'); await sleep(1500); await click('.ml-mode-tabs button:nth-child(1)', 'image'); await sleep(1500);
  }
  if (route !== 'junior') { await phase('save'); await click('.topbar .button.primary', 'Save project'); await sleep(3500); }
  await phase('idle again'); await sleep(2000);
  const j = await page.evaluate(() => window.__jump);
  const byPhase = {}; for (const m of j.moves) { const p = m.split(':')[0]; byPhase[p] = (byPhase[p] || 0) + 1; }
  console.log(`${j.moves.length ? 'JUMP-' : 'JUMP+'} ${route} ${w}x${h}: ${j.moves.length} pane move(s) ${JSON.stringify(byPhase)}; layout-shift entries ${j.shifts.length}`);
  for (const m of j.moves.slice(0, Number(process.env.SHOW || 12))) console.log('  move ' + m);
  for (const s of j.shifts.slice(0, 6)) console.log('  shift ' + s);
  if (o.errors.length) console.log(`page errors: ${o.errors.slice(0, 3).join(' | ').slice(0, 300)}`);
  await o.browser.close();
  return j.moves.length;
}

(async () => {
  if (!ROOT || !fs.existsSync(path.join(ROOT, 'duetblox', 'index.html'))) { console.log('ROOT must hold duetblox/index.html'); process.exit(2); }
  const server = await serve(); let bad = 0;
  try { bad = PART === 'jump' ? await jump() : await fit(); }
  catch (e) { console.log('crash: ' + e.message); bad = 1; }
  server.close();
  process.exit(STRICT && bad ? 1 : 0);
})();
