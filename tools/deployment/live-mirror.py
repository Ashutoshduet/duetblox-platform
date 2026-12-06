#!/usr/bin/env python3
"""A local, read-only mirror of the live DUETBlox folder: every file of its offline pack (offline-manifest.json), plus
sw.js and the manifest itself, each checked against the pack's SHA-256. Used to test a new build on top of the live
files before it is uploaded (live-update-check.cjs). Resumable: run it again until it says "complete".

usage: live-mirror.py <out dir> [seconds] [--base https://duetpower.in/duetblox/]
Writes <out>/duetblox/... . Only GET requests, a few at a time; nothing is ever sent to the site."""
import concurrent.futures, hashlib, json, os, sys, time, urllib.parse, urllib.request

a = sys.argv[1:]
base = a[a.index('--base') + 1] if '--base' in a else 'https://duetpower.in/duetblox/'
a = [x for i, x in enumerate(a) if x != '--base' and (i == 0 or a[i - 1] != '--base')]
out = os.path.join(a[0], urllib.parse.urlparse(base).path.strip('/'))
budget = float(a[1]) if len(a) > 1 else 150
t0 = time.time()


def get(rel):
    req = urllib.request.Request(base + urllib.parse.quote(rel), headers={'User-Agent': 'DUETBlox-deploy-check (read-only mirror)'})
    with urllib.request.urlopen(req, timeout=60) as r:
        if r.status != 200:
            raise ValueError('HTTP %d' % r.status)
        return r.read()


def put(rel, data):
    p = os.path.join(out, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p + '.part', 'wb').write(data)
    os.replace(p + '.part', p)


os.makedirs(out, exist_ok=True)
if not os.path.exists(os.path.join(out, 'offline-manifest.json')):
    put('sw.js', get('sw.js'))
    put('offline-manifest.json', get('offline-manifest.json'))
pack = json.load(open(os.path.join(out, 'offline-manifest.json')))
prefix = pack['basePath']
done_path = os.path.join(out, '.mirror-done')
done = set(open(done_path).read().split('\n')) if os.path.exists(done_path) else set()
todo = [f for f in pack['files'] if f['url'] != prefix and f['url'] not in done]


def one(f):
    if time.time() - t0 > budget:
        return None
    rel = f['url'][len(prefix):]
    b = get(rel)
    if len(b) != f['bytes'] or hashlib.sha256(b).hexdigest() != f['sha256']:
        return ('bad', f['url'])
    put(rel, b)
    return ('ok', f['url'])


bad = []
with concurrent.futures.ThreadPoolExecutor(4) as ex, open(done_path, 'a') as log:
    for r in ex.map(one, todo):
        if r and r[0] == 'ok':
            log.write(r[1] + '\n'); done.add(r[1])
        elif r:
            bad.append(r[1])
left = len([f for f in pack['files'] if f['url'] != prefix and f['url'] not in done])
print('live mirror %s: %d of %d files, %d left%s, version %s%s' % (out, len(pack['files']) - 1 - left, len(pack['files']) - 1, left,
      '' if left else ' – complete', pack['version'], ('; failed check: ' + ', '.join(bad[:5])) if bad else ''))
