// An update of the live DUETBlox site (/duetblox/) without its vendor downloads: the offline pack (offline-manifest.json
// and sw.js) of a new build, made exactly as scripts/build-offline.mjs makes it, except that scratch-media/ and models/
// (on the server already, not in a build made with `vite build` only) keep the live pack's entries unchanged.
// Run on the live deploy build it gives the live pack byte for byte. It also lists what differs from the live pack:
// "changed" and "added" are the files to upload (with sw.js and offline-manifest.json); "dropped" are older hashed
// files the new pack no longer lists – leave them on the server for tabs still running the older version.
//   DUETBLOX_BASE_PATH=/duetblox/ npx vite build
//   curl -o live-pack.json https://duetpower.in/duetblox/offline-manifest.json
//   node tools/deployment/live-pack.mjs . dist live-pack.json      (writes dist/offline-manifest.json, dist/sw.js)
import {readdir, readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [repo, dist, livePath] = process.argv.slice(2);
const {appPath, normalizeAppBase} = await import(pathToFileURL(path.join(repo, 'src/app-paths.js')).href);
const basePath = normalizeAppBase('/duetblox/');
const hash = (d) => createHash('sha256').update(d).digest('hex');
const live = JSON.parse(await readFile(livePath, 'utf8'));
// the web manifest's install scope (as build-offline.mjs)
const manifestPath = path.join(dist, 'manifest.webmanifest');
const pwa = JSON.parse(await readFile(manifestPath, 'utf8'));
pwa.id = basePath; pwa.start_url = basePath; pwa.scope = basePath;
pwa.icons = pwa.icons.map((icon) => ({...icon, src: appPath(icon.src.replace(/^\.\//, ''), basePath)}));
await writeFile(manifestPath, JSON.stringify(pwa, null, 2) + '\n');
const files = [];
async function walk(dir, rel = '') {
  for (const entry of await readdir(dir, {withFileTypes: true})) {
    const name = rel ? `${rel}/${entry.name}` : entry.name;
    if (['source', 'types'].includes(entry.name) || ['sw.js', 'offline-manifest.json'].includes(name) || name.endsWith('.map') || entry.name === '.DS_Store') continue;
    if (entry.isDirectory()) await walk(path.join(dir, entry.name), name);
    else if (entry.isFile()) {
      const deferredWorker = /^assets\/worker-[^/]+\.js$/.test(name);
      const data = await readFile(path.join(dir, entry.name));
      files.push({url: appPath(name, basePath), bytes: data.length, sha256: hash(data), shell: name === 'index.html' || name === 'favicon.svg' || name === 'manifest.webmanifest' || name.startsWith('assets/') && !deferredWorker || name.startsWith('fonts/')});
    }
  }
}
await walk(dist);
const have = new Set(files.map((f) => f.url));
const VENDOR = [basePath + 'scratch-media/', basePath + 'models/'];
let kept = 0;
for (const f of live.files) if (f.url !== basePath && !have.has(f.url) && VENDOR.some((v) => f.url.startsWith(v))) { files.push(f); kept++; }
const index = files.find((f) => f.url === appPath('index.html', basePath)); if (!index) throw new Error('no index.html');
files.push({...index, url: basePath}); files.sort((a, b) => a.url.localeCompare(b.url));
const modelLock = JSON.parse(await readFile(path.join(repo, 'scripts/ml-models.lock.json'), 'utf8'));
const mirrors = {}, resnet = modelLock.files.filter((file) => /^pose\/resnet50\/group1-shard(?:[1-9]|1[0-9]|2[0-3])of23\.bin$/.test(file.path));
if (resnet.length !== 23) throw new Error('Expected exactly 23 pinned ResNet50 weight shards.');
for (const file of resnet) {
  const localURL = appPath(`models/${file.path}`, basePath), built = files.find((e) => e.url === localURL);
  const official = `https://storage.googleapis.com/tfjs-models/savedmodel/posenet/resnet50/float/${path.posix.basename(file.path)}`;
  if (file.source !== official || !built || built.bytes !== file.bytes || built.sha256 !== file.sha256) throw new Error(`ResNet50 mirror differs: ${file.path}`);
  mirrors[localURL] = {url: official, bytes: file.bytes, sha256: file.sha256};
}
const workerSource = await readFile(path.join(repo, 'src/offline/worker.js'), 'utf8');
const workerSha256 = hash(workerSource), mirrorsSha256 = hash(JSON.stringify(mirrors));
const version = hash(JSON.stringify({files, workerSha256, mirrorsSha256})).slice(0, 20);
const manifest = {format: 'duetblox-offline-pack', schema: 1, basePath, version, workerSha256, mirrorsSha256, bytes: files.reduce((n, f) => n + f.bytes, 0), files};
await writeFile(path.join(dist, 'offline-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
await writeFile(path.join(dist, 'sw.js'), workerSource.replace('__DUET_OFFLINE_MANIFEST__', JSON.stringify(manifest)).replace('__DUET_OFFLINE_MIRRORS__', JSON.stringify(mirrors)));
// what differs from the live pack
const L = new Map(live.files.map((f) => [f.url, f])), N = new Map(files.map((f) => [f.url, f]));
const changed = [], added = [], dropped = [];
for (const f of files) { const o = L.get(f.url); if (!o) added.push(f.url); else if (o.sha256 !== f.sha256 || o.bytes !== f.bytes) changed.push(f.url); }
for (const f of live.files) if (!N.has(f.url)) dropped.push(f.url);
console.log(JSON.stringify({version, files: files.length, MiB: +(manifest.bytes / 1048576).toFixed(1), keptFromLive: kept, changed, added, dropped}, null, 1));
