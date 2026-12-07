// DUET STEM originality guard (Build 11). Fails when user-visible text uses a name a school could take for STEMROBO's,
// PictoBlox's or STEMpedia's – or one of our own old names that Build 11 replaced. Only text a person can see is checked:
// string literals of JS / PHP (not comments), HTML text and attributes, JSON values and keys, lesson text files.
// Allowed: internal ids, routes and file names (#/junior, /duetblox/, .junior.json, trk-py-b, DUET-CSE-… certificate
// numbers), and the clause of a line that explains the rename (it says "formerly", "Build 11" or "Build 15").
// Build 15 (owner's decision): the old display names DUET Prabhav, Shuruaati / Aakhri Jaanch, DUET Sopaan, Kaksha Diary,
// Paheli Pitara and the levels Ankur / Paudha / Bargad are caught too (now DUET Lumen, Baseline / Endline test, DUET Compass,
// Class Spotlight, Puzzle Galaxy, Spark / Rise / Summit).
//   node originality-guard.mjs [--root DIR] [--config FILE.json] [--list] [extra files or folders…]
// The same file is in every DUET STEM repo; each repo's guard.config.json says what to scan there.
import fs from 'node:fs';
import path from 'node:path';

// [pattern, why] – case-insensitive unless the pattern says otherwise
export const BANNED = [
  [/\bjunior blocks?\b/i, 'Junior Blocks is a PictoBlox mode name – say Titli Blocks (तितली ब्लॉक्स)'],
  [/\b(?:block-based python programming|block-to-text conversion|graphical python activities)\b/i, 'a heading of STEMROBO AI Connect'],
  [/\b50\s*\+\s*(?:activities|projects)\b/i, 'STEMROBO AI Connect wording – say the true count (64 activities in 11 levels)'],
  [/\bcertified\s+(?:stem\s+)?educators?\b/i, 'STEMROBO "Certified Educators Program" – say DUET Lab-Guru Pathway'],
  [/प्रमाणित STEM शिक्षक/, 'old name – say DUET लैब-गुरु पथ'],
  [/\bvideo watch time report\b|\bdownloadable progress report\b/i, 'STEMROBO LMS feature wording – say Class Pulse'],
  [/\bteacher-managed\b/i, 'STEMROBO AR/VR lab wording'],
  [/\bvirtual robotics\b/i, 'STEMROBO SIL category name'],
  [/\btry it virtually\b/i, 'old tab name – say "Test on the 360 bench"'],
  [/\bcoding tracks?\b|कोडिंग ट्रैक/i, 'old name – say DUET Code Paths'],
  [/\b(?:stemrobo|stempedia|pictoblox|quarky|wizbot|tecbits|boffin)\b|\bevive\b/i, 'another company’s name or board'],
  [/\bai connect\b|\binnokit\b|\binnosdg\b|\bmaker league\b|\bstem innovation league\b/i, 'a STEMROBO programme name'],
  [/\bDUET Learn\b/, 'too close to "STEMROBO Learn"'],
  [/\bkachhua code\b|\bchitra blocks?\b/i, 'a name the owner did not choose (Python Blocks stays; Junior Blocks → Titli Blocks)'],
  [/[·•]\s*(?:Beginner|Intermediate|Expert|Advanced)\b|\b(?:Beginner|Intermediate|Expert)\s+(?:level|course|track|band)s?\b|★[★☆]{2}\s*(?:Beginner|Intermediate|Advanced|Expert)\b/,
    'STEMROBO level names – say Spark / Rise / Summit'],
  [/·\s*(?:शुरुआती|मध्यम|उन्नत)\b|★[★☆]{2}\s*(?:शुरुआती|मध्यम|उन्नत)/, 'old level names – say स्पार्क / राइज़ / समिट'],
  [/\b(?:Junior|Middle|Senior)\s*(?:·\s*)?(?:Class|कक्षा)|\b(?:Junior|Middle|Senior)\s+(?:blocks?|Python|bands?)\b|(?:जूनियर|मिडिल|सीनियर)\s*(?:·|कक्षा|बैंड)/,
    'old challenge bands – say Nova / Orbit / Zenith'],
  [/\b(?:Chingari|Jwala|Mashaal)\s*(?:·|\((?:Class|\d|spark|flame|torch)|Class\b|band)|(?:चिंगारी|ज्वाला|मशाल)\s*(?:·|–\s*कक्षा|\(कक्षा|\(\d)/,
    'Build 11 band names – the bands are Nova / Orbit / Zenith now (codes J / M / S stay)'],
  [/\bLevel\s*\d\s*·\s*(?:Foundation|Practitioner|Mentor)\b|स्तर\s*\d\s*·\s*(?:फ़ाउंडेशन|प्रैक्टिशनर|मेंटर)/, 'old educator levels – say Lab Sanchalak / Lab Shilpi / Lab Guru'],
  [/\bthis is to certify\b/i, 'boilerplate certificate wording – we use our own'],
  [/(?<![\w/.\-])(?:DUETBlox|DuetBlox|DUETBLOX)(?!\w|-[\w$]|\/[a-z0-9_.])/, 'the app is called DUET Jugnu now (DUETBlox only in URLs, ids, file names or a "formerly DUETBlox" line)'],
  // Build 13 (CBSE CT & AI kit): our puzzles, plans and journal are our own – never another CT programme's name or task
  [/\bbebras\b|\bcs\s*unplugged\b|\bkodable\b|\bcodingal\b/i, 'another computational-thinking programme’s name – Puzzle Galaxy, DUET Compass and Class Spotlight are our own'],
  // Build 14 (DUET Lumen, then called DUET Prabhav): our impact dashboard and checks are our own – never another school platform's product name
  // (the playground "see-saw" / "seesaw" in a question is fine: only the capitalised product name is caught)
  // (Build 15: a lesson's "Seesaw (lever)" is the playground too – the product only before app / dashboard … or after like / on …)
  [/\bTeachmint\b|\bteachmint\b|\bSeesaw(?=\s+(?:app|dashboard|portfolio|journal|platform|reports?|class\s+app)\b)|(?<=\b(?:like|from|on|in|with|via)\s)Seesaw\b/,
    'another school platform’s name – DUET Lumen, the Baseline test and the Endline test are our own'],
  // Build 15 (owner's decision): English display names – the old ones must not come back in what people see (ids, routes,
  // file names and short addresses such as #/sopaan, /lms/paheli/, prabhav.html, jaanch/ stay and are not text)
  // (शुरुआती / आख़िरी जाँच alone is everyday Hindi – "the final check before a flight" – so only the old pair is caught)
  [/\bDUET\s+Prabhav\b|DUET\s+प्रभाव|\bShuruaati\s+Jaanch\b|\bAakhri\s+Jaanch\b|शुरुआती\s+जाँच\s*[\/,]\s*आख़िरी\s+जाँच|\b(?:Start|End)\s+checks?\b/i,
    'Build 15 names – say DUET Lumen (DUET ल्यूमेन), Baseline test / Endline test (बेसलाइन / एंडलाइन टेस्ट)'],
  [/\bDUET\s+Sopaan\b|DUET\s+सोपान|\bKaksha\s+Diary\b|कक्षा\s+डायरी|\bPaheli\s+Pitara\b|पहेली\s+पिटारा/i,
    'Build 15 names – say DUET Compass (DUET कम्पास), Class Spotlight (क्लास स्पॉटलाइट), Puzzle Galaxy (पज़ल गैलेक्सी)'],
  [/[·•]\s*(?:Ankur|Paudha|Bargad)\b|★[★☆]{2}\s*(?:Ankur|Paudha|Bargad)\b|\b(?:Ankur|Paudha|Bargad)\s*(?:\(Class|[–-]\s*(?:the\s+(?:first|second|third)|pehla|doosra|teesra))|[·•]\s*(?:अंकुर|पौधा|बरगद)(?=$|[\s(,.।])|(?:अंकुर|पौधा|बरगद)\s*[–-]\s*(?:पहला|दूसरा|तीसरा)\s+स्तर/,
    'Build 15 level names – say Spark / Rise / Summit (स्पार्क / राइज़ / समिट)'],
];
// only in the competition's own files (configured as "challenge"): category words STEMROBO's league uses
export const BANNED_CHALLENGE = [[/\bleague\b|(?<!Meta\s)\bQuest\b|\bhackathon\b/i, 'never League / Quest / Hackathon as a challenge name']];
// text that explains the rename may name the old words – only the clause that explains it, not the rest of the line
export const ALLOW = /\bformerly\b|\bBuild 1[15]\b|\bpehle ka naam\b|पहले का नाम/i;
const CLAUSE = /(?<=[.;!?,।])\s+|[()[\]—–]/;
const parts = (line, allow) => (ALLOW.test(line) || allow.some((r) => r.test(line)) ? line.split(CLAUSE) : [line])
  .filter((p) => p && !ALLOW.test(p) && !allow.some((r) => r.test(p)));

/* ---------- visible text of a file ---------- */
// string literals of C-like source (JS, PHP), comments skipped; regex literals skipped where they can be told apart
export function literals(src, php = false) {
  const out = []; let i = 0, prevSig = '';
  const n = src.length;
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/' || php && c === '#' && d !== '[') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { const j = src.indexOf('*/', i + 2); i = j < 0 ? n : j + 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1, s = '';
      // a JS '…' or "…" string never runs past the end of its line, so an apostrophe in JSX text ("It's") cannot swallow the file
      while (j < n && src[j] !== c && !(c !== '`' && !php && src[j] === '\n')) { if (src[j] === '\\') { s += src[j + 1] ?? ''; j += 2; continue; } s += src[j]; j++; }
      out.push(s); i = j + 1; prevSig = 'x'; continue;
    }
    if (c === '/' && !php && src[i - 1] !== '<' && /(^|[(,=:[!&|?{};+\-*%<>~^]|return|typeof)$/.test(prevSig)) {   // a regex literal (not a JSX </tag>)
      let j = i + 1, cls = false;
      while (j < n && src[j] !== '\n') { const e = src[j]; if (e === '\\') { j += 2; continue; } if (e === '[') cls = true; else if (e === ']') cls = false; else if (e === '/' && !cls) break; j++; }
      i = j + 1; prevSig = 'x'; continue;
    }
    if (!/\s/.test(c)) { if (/[\w$]/.test(c)) { let j = i; while (j < n && /[\w$]/.test(src[j])) j++; prevSig = src.slice(i, j); i = j; continue; } prevSig = c; }
    i++;
  }
  return out;
}
export function htmlText(src) {
  const parts = [];
  src = src.replace(/<!--[\s\S]*?-->/g, ' ');
  src = src.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (m, js) => { parts.push(...literals(js)); return ' '; });
  src = src.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ');
  parts.push(src.replace(/<(?:link|meta)\b[^>]*\b(?:href|src)="[^"]*"[^>]*>/gi, (m) => m.replace(/\b(href|src)="[^"]*"/gi, '')));
  return parts;
}
// JSX text between tags or next to an {expression} (">Titli Blocks<", "<p>{n} Titli Blocks</p>"), comments and
// HTML entities (&amp;) removed first
export function jsxText(src) {
  const code = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/&[a-zA-Z#0-9]+;/g, ' ');
  return [...code.matchAll(/[>}]([^<>{}=;`]*[A-Za-z\u0900-\u097F][^<>{}=;`]*)(?=[<{])/g)].map((m) => m[1]);
}
export function jsonText(src) {
  const out = []; const walk = (o) => { if (typeof o === 'string') out.push(o); else if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { out.push(k); walk(v); } };
  walk(JSON.parse(src)); return out;
}
export function visible(file, src) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.json' || ext === '.webmanifest') return jsonText(src);
  if (ext === '.jsx') return literals(src).concat(jsxText(src));
  if (['.js', '.mjs', '.cjs', '.ts'].includes(ext)) return literals(src);
  if (ext === '.php') return literals(src, true);
  if (ext === '.html' || ext === '.htm' || ext === '.svg') return htmlText(src);
  return [src];   // .txt, .md: all of it
}

/* ---------- check ---------- */
export function check(file, src, { challenge = false, known = [], allow = [] } = {}) {
  const hits = [];
  // a name split over two elements in the markup ("DUET<span>Blox</span>")
  if (/\.(jsx|html?)$/i.test(file)) for (const m of src.matchAll(/DUET\s*<span[^>]*>\s*Blox\b/g)) hits.push({ file, text: m[0], where: m[0], why: 'the app is called DUET Jugnu now', known: '' });
  const rules = challenge ? BANNED.concat(BANNED_CHALLENGE) : BANNED;
  for (const s of visible(file, src)) {
    for (const line of String(s).split('\n')) for (const part of parts(line, allow)) {
      for (const [rx, why] of rules) {
        const m = rx.exec(part); if (!m) continue;
        const k = known.find((x) => x.file && file.endsWith(x.file) && new RegExp(x.match, 'i').test(m[0]));
        hits.push({ file, text: m[0], where: line.trim().slice(0, 160), why, known: k ? k.why : '' });
      }
    }
  }
  return hits;
}
function* walkFiles(p, skip) {
  const st = fs.statSync(p);
  if (st.isFile()) { yield p; return; }
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    if (e.name.startsWith('.') || skip.some((s) => e.name === s)) continue;
    yield* walkFiles(path.join(p, e.name), skip);
  }
}
export function scan(root, cfg, extra = []) {
  const ext = new Set(cfg.ext || ['.js', '.mjs', '.cjs', '.jsx', '.php', '.html', '.json', '.txt', '.md', '.webmanifest', '.svg']);
  const skipName = cfg.skip || ['node_modules', 'dist', 'test-results'];
  const skipRx = (cfg.skipPaths || []).map((x) => new RegExp(x));
  const challenge = (cfg.challenge || []).map((x) => new RegExp(x));
  const hits = []; let files = 0;
  for (const top of (cfg.scan || ['.']).concat(extra)) {
    const abs = path.resolve(root, top); if (!fs.existsSync(abs)) continue;
    for (const f of walkFiles(abs, skipName)) {
      const rel = path.relative(root, f).split(path.sep).join('/');
      if (!ext.has(path.extname(f).toLowerCase()) || skipRx.some((r) => r.test(rel))) continue;
      files++;
      let src; try { src = fs.readFileSync(f, 'utf8'); } catch { continue; }
      try { hits.push(...check(rel, src, { challenge: challenge.some((r) => r.test(rel)), known: cfg.known || [], allow: (cfg.allow || []).map((x) => new RegExp(x)) })); }
      catch (e) { hits.push({ file: rel, text: '', where: String(e.message).slice(0, 120), why: 'could not be read' }); }
    }
  }
  return { files, hits };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const a = process.argv.slice(2);
  const opt = (k, d) => (a.includes(k) ? a[a.indexOf(k) + 1] : d);
  const here = path.dirname(new URL(import.meta.url).pathname);
  const root = path.resolve(opt('--root', path.join(here, '..', '..')));
  const cfgFile = opt('--config', path.join(here, 'guard.config.json'));
  const cfg = JSON.parse(fs.readFileSync(cfgFile, 'utf8'));
  const extra = a.filter((x, i) => !x.startsWith('--') && !['--root', '--config'].includes(a[i - 1]));
  const { files, hits } = scan(root, cfg, extra);
  const bad = hits.filter((h) => !h.known), warn = hits.filter((h) => h.known);
  for (const h of bad) console.log(`FAIL  ${h.file}: "${h.text}" – ${h.why}\n      ${h.where}`);
  for (const h of warn) console.log(`KNOWN ${h.file}: "${h.text}" – ${h.known}`);
  console.log(`originality guard: ${files} files, ${bad.length} problem(s)${warn.length ? `, ${warn.length} known item(s) for a later build` : ''}`);
  process.exit(bad.length ? 1 : 0);
}
