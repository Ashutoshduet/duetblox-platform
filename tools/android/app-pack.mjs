// Build 27: the files of DUET Jugnu's Android app (Google Play, in.duetpower.stem.jugnu), made from
//   1. a new build of this repository for the app:
//        DUETBLOX_BASE_PATH=/duetblox/ node scripts/source-archive.mjs        (public/source/duetblox-source.zip, AGPL source)
//        DUETBLOX_TARGET=android DUETBLOX_BASE_PATH=/duetblox/ npx vite build --outDir <dist>
//   2. the vendor files that a full `npm run build` adds and the live site already serves (the Scratch-based editor,
//      Scratch media, the ML checkpoints, the Python runtime), taken from a read-only mirror of the live pack whose every
//      file was checked against the pack's SHA-256 (duetpower.in/duetblox/offline-manifest.json).
// Left out of the app: the precompiled board firmware (the app cannot reach a board: USB and Bluetooth boards work from
// Chrome or Edge on a computer), the 95 MB ResNet50 pose checkpoint (the website fetches it through its offline worker;
// the app has none and says so), source maps, and the website's offline worker and list (the app itself keeps every file).
//   node tools/android/app-pack.mjs <repo> <dist> <live mirror: folder with duetblox/> <live pack json> <out folder>
// Writes <out>/duetblox/… (every file the app carries) and <out>/app-pack.json ({version, files: [{path, bytes, sha256}]}),
// and prints what differs from the live site outside the vendor folders (normally only index.html and assets/).
import {readdir, readFile, writeFile, mkdir, copyFile, link, rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';

const [repo, dist, mirror, livePath, out] = process.argv.slice(2);
if (!out) { console.error('usage: app-pack.mjs <repo> <dist> <mirror> <live-pack.json> <out>'); process.exit(2); }
const BASE = '/duetblox/';
const VENDOR = ['scratch/', 'scratch-media/', 'models/', 'python/runtime/'];
const LEAVE_OUT = (p) => p.startsWith('firmware/') || p.startsWith('models/pose/resnet50/') || p.endsWith('.map') || p === 'sw.js' || p === 'offline-manifest.json' || p.endsWith('/.DS_Store') || p === '.DS_Store';
const hash = (d) => createHash('sha256').update(d).digest('hex');

async function walk(dir, rel = '', list = []) {
  for (const e of await readdir(dir, {withFileTypes: true})) {
    const p = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) await walk(path.join(dir, e.name), p, list); else if (e.isFile()) list.push(p);
  }
  return list;
}

const live = JSON.parse(await readFile(livePath, 'utf8'));
if (live.basePath !== BASE) throw new Error('the live pack is not for ' + BASE);
const liveFiles = new Map(live.files.filter((f) => f.url !== BASE).map((f) => [f.url.slice(BASE.length), f]));
const files = new Map(); // path -> {from, bytes, sha256}
for (const p of await walk(dist)) {
  if (LEAVE_OUT(p)) continue;
  const d = await readFile(path.join(dist, p)); files.set(p, {from: path.join(dist, p), bytes: d.length, sha256: hash(d)});
}
let vendor = 0;
for (const [p, f] of liveFiles) {
  if (LEAVE_OUT(p) || files.has(p) || !VENDOR.some((v) => p.startsWith(v))) continue;
  const src = path.join(mirror, 'duetblox', p); const d = await readFile(src);
  if (d.length !== f.bytes || hash(d) !== f.sha256) throw new Error(`mirror file differs from the live pack: ${p}`);
  files.set(p, {from: src, bytes: f.bytes, sha256: f.sha256}); vendor++;
}
// what differs from the live site outside the vendor folders (a check that the app is the live site + this branch)
const changed = [], added = [], missing = [];
for (const [p, f] of files) { const l = liveFiles.get(p); if (!l) added.push(p); else if (l.sha256 !== f.sha256) changed.push(p); }
for (const p of liveFiles.keys()) if (!files.has(p) && !LEAVE_OUT(p) && !p.startsWith('assets/')) missing.push(p);
if (!files.has('index.html')) throw new Error('no index.html in ' + dist);
await rm(path.join(out, 'duetblox'), {recursive: true, force: true});
// hard links where the disk allows (no second copy of 250 MB), a copy otherwise
for (const [p, f] of files) { const to = path.join(out, 'duetblox', p); await mkdir(path.dirname(to), {recursive: true}); await link(f.from, to).catch(() => copyFile(f.from, to)); }
const list = [...files].map(([p, f]) => ({path: p, bytes: f.bytes, sha256: f.sha256})).sort((a, b) => a.path.localeCompare(b.path));
const version = hash(JSON.stringify(list)).slice(0, 20);
await writeFile(path.join(out, 'app-pack.json'), JSON.stringify({format: 'duet-jugnu-app-pack', basePath: BASE, version, livePack: live.version, bytes: list.reduce((n, f) => n + f.bytes, 0), files: list}, null, 1) + '\n');
console.log(JSON.stringify({version, files: list.length, MiB: +(list.reduce((n, f) => n + f.bytes, 0) / 1048576).toFixed(1), vendorFromLive: vendor,
  changedFromLive: changed.sort(), addedToLive: added.filter((p) => !p.startsWith('assets/') && !p.startsWith('source/')).sort(), addedAssets: added.filter((p) => p.startsWith('assets/')).length, addedSource: added.filter((p) => p.startsWith('source/')).length,
  liveFilesNotInApp: missing.sort()}, null, 1));
