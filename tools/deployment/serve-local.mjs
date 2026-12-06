// A static server for a local copy of the website (e.g. <root>/duetblox/...), with the live server's cache headers
// (hashed assets, index.html, sw.js and update.html for 10 years; the folder address and JSON without), and a log of
// every request. Only for tests on 127.0.0.1.   usage: node serve-local.mjs <root> <port> <log file>
import http from 'node:http';
import {createReadStream, statSync, appendFileSync} from 'node:fs';
import path from 'node:path';
const [root, port, log] = process.argv.slice(2);
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8', '.zip': 'application/zip', '.bin': 'application/octet-stream', '.ino': 'text/plain; charset=utf-8', '.py': 'text/plain; charset=utf-8', '.sb3': 'application/octet-stream', '.cur': 'image/x-icon'};
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  let p = decodeURIComponent(u.pathname);
  if (p.includes('..')) { res.writeHead(400); return res.end(); }
  let file = path.join(root, p), dirIndex = false;
  try { const st = statSync(file); if (st.isDirectory()) { if (!p.endsWith('/')) { res.writeHead(301, {location: p + '/'}); return res.end(); } file = path.join(file, 'index.html'); dirIndex = true; } } catch { /* below */ }
  let st; try { st = statSync(file); } catch { appendFileSync(log, `404 ${req.method} ${p}\n`); res.writeHead(404, {'content-type': 'text/plain'}); return res.end('not found'); }
  appendFileSync(log, `200 ${req.method} ${p}\n`);
  const ext = path.extname(file).toLowerCase(), h = {'content-type': TYPES[ext] || 'application/octet-stream', 'content-length': st.size, 'last-modified': st.mtime.toUTCString()};
  if (!dirIndex && ext !== '.json') h['cache-control'] = 'max-age=315360000';
  res.writeHead(200, h);
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}).listen(+port, '127.0.0.1', () => console.log(`serving ${root} on http://127.0.0.1:${port}/`));
