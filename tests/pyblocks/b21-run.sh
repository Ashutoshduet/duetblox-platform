#!/bin/bash
# Build 21 (Python Blocks 2.0) – DUET Jugnu tests on the owner's computer, one piece per call (each well under 45 s).
# Made from $HOME/b18/b18-run.sh; older folders ($HOME/b17, $HOME/b18 …) are only read, never changed.
# The sources come from the public branch python-blocks-2 (git fetch into $HOME/b21/repo, a clone made for this build).
#   b21-run.sh sync                  fetch python-blocks-2 into repo/ (detached at its head) and link the live runtimes
#   b21-run.sh live                  the packs: Build 18's (live since 9 Dec: the base of this build), Build 17's, and today's
#   b21-run.sh build base|new        vite build (dist in /tmp) + live-pack: base = main b5df711 (Build 18) must give Build 18's
#                                    pack byte for byte; new = python-blocks-2 against Build 18's pack -> bx/out
#   b21-run.sh test <files…>         node --test on files of the repo (e.g. src/pyblocks/pyparse.test.js)
#   b21-run.sh unit <n>              npm test's file list in parts (n = 1…6) so each part fits in one call
#   b21-run.sh guard                 originality + i18n guards
#   b21-run.sh site                  Build 18's site copy ($HOME/b18/site, hard links) with bx/out laid over it
#   b21-run.sh pyb <part>            the Build 21 browser test (tests/pyblocks/b21-e2e.cjs), e.g. back, debug, data, shots-en …
#   b21-run.sh pyb3 <section>        Build 3's Python Blocks browser test (desktop, phone, tablet, panel, offline)
#   b21-run.sh kg <part>             the KG browser test (Build 18, tests/kg/kg-e2e.cjs)
#   b21-run.sh e2e <spec words>      DUET Jugnu's own Playwright specs (tests/e2e) on the site copy
#   b21-run.sh old | update | offline   the live-update check: Build 18's copy -> this build -> no network
#   b21-run.sh shots | deploy | df | free
# Every browser has a proxy that goes nowhere and aborts requests that are not to 127.0.0.1: nothing reaches the live site.
set -u
B=$HOME/b21; T=/tmp/claude-0/b21; P=8998; BP=8997
[ -n "${HOME:-}" ] && [ "$B" != "/b21" ] || { echo "no HOME"; exit 1; }
export NODE_PATH=$HOME/b5env/node_modules LD_LIBRARY_PATH=$HOME/libs/usr/lib/aarch64-linux-gnu PATH=$B/bin:$PATH
export PLAYWRIGHT_BROWSERS_PATH=$B/pw
DL=$HOME/mnt/Downloads/DUET-Quest; SHOTS=$B/shots; OUT=$DL/b21-shots; DEP=$DL/b21-deploy
R=$B/repo; RT=$HOME/b17/bx/live-rt; BASE_COMMIT=b5df711
mkdir -p $T $B/bx
links() { mkdir -p $1/public/python; rm -rf "$1/public/scratch" "$1/public/python/runtime"; ln -sfn $RT/scratch $1/public/scratch; ln -sfn $RT/python/runtime $1/public/python/runtime; }
serve() {   # $1 root, $2 port, $3 log
  if curl -s -o /dev/null http://127.0.0.1:$2/; then echo "port $2 is in use"; exit 1; fi
  (exec node $R/tools/deployment/serve-local.mjs $1 $2 $3 > $T/serve-$2.out 2>&1) & SPID=$!; trap 'kill $SPID 2>/dev/null; wait $SPID 2>/dev/null' EXIT
  for i in $(seq 1 30); do curl -s -o /dev/null http://127.0.0.1:$2/duetblox/ && return 0; sleep 0.3; done; echo "server did not start"; exit 1
}
packver() { node -e "console.log(require('$1').version)"; }
# npm test's files, split into parts that each finish in one call
UNIT_1="src/pyblocks/pyblocks.test.js src/pyblocks/debug.test.js"
UNIT_2="src/pyblocks/activities.test.js src/pyblocks/data.test.js"
UNIT_3="src/pyblocks/pyparse.test.js"
UNIT_4="src/kg/*.test.js src/ct/*.test.js src/handin/*.test.js tools/originality/originality-guard.test.mjs tools/i18n/i18n-guard.test.mjs"
UNIT_5="src/save-feedback.test.js src/project-library.test.js src/app-paths.test.js src/ml/*.test.js src/ml/text/*.test.js src/ml/audio/waveform.test.js src/junior/*.test.js src/hardware/tests/*.test.mjs src/hardware/*.test.js tools/windows-bridge/server.test.mjs"
UNIT_6="src/programming/*.test.js src/workspace.test.js src/offline/*.test.js src/learn/*.test.js src/python/*.test.js src/ml/numbers/*.test.js src/classroom/*.test.js tools/classroom-server/*.test.mjs src/ml/objects/*.test.js src/circuits/*.test.js src/spice/*.test.js src/celebrations/*.test.js"
case "$1" in
  sync)
    cd $R && timeout 40 git fetch -q origin python-blocks-2 && git checkout -q --detach FETCH_HEAD && links $R
    echo "sync: python-blocks-2 $(git log -1 --format='%h %s' | cut -c1-90) · disk $(df -h $HOME | tail -1 | awk '{print $4}') free" ;;
  live)
    cp $HOME/b18/bx/out/offline-manifest.json $B/bx/b18-pack.json && cp $HOME/b18/bx/b17-pack.json $B/bx/b17-pack.json
    curl -sS -m 30 -o $B/bx/live-now.json https://duetpower.in/duetblox/offline-manifest.json 2>/dev/null || echo "(live site not reachable from here)"
    echo "Build 18 pack (base of this build): $(packver $B/bx/b18-pack.json) · Build 17's: $(packver $B/bx/b17-pack.json) · live today: $(packver $B/bx/live-now.json 2>/dev/null)" ;;
  build)
    if [ "$2" = base ]; then SRC=$T/base; rm -rf $SRC && mkdir -p $SRC && git -C $R archive $BASE_COMMIT | tar -xf - -C $SRC && ln -sfn $R/node_modules $SRC/node_modules && links $SRC; LIVE=$B/bx/b17-pack.json
    else SRC=$R; LIVE=$B/bx/b18-pack.json; fi
    rm -rf $T/dist && cd $SRC && SECONDS=0 && DUETBLOX_BASE_PATH=/duetblox/ timeout 40 node node_modules/vite/bin/vite.js build --outDir $T/dist --emptyOutDir > $T/$2-build.log 2>&1; echo "vite $2: exit $? in ${SECONDS}s $(grep -m1 -o 'built in [0-9.]*s' $T/$2-build.log)"
    node tools/deployment/live-pack.mjs . $T/dist $LIVE > $B/bx/$2-pack.out 2>&1; node -e "const t=require('fs').readFileSync('$B/bx/$2-pack.out','utf8');const j=JSON.parse(t.slice(t.indexOf('{')));console.log('pack', j.version, j.files, 'files', j.MiB, 'MiB; changed', j.changed.length, j.changed.join(' '), '; added', j.added.length, j.added.join(' '), '; dropped', j.dropped.length)"
    if [ "$2" = base ]; then cmp -s $T/dist/offline-manifest.json $B/bx/b18-pack.json && echo "BASE = BUILD 18: main $BASE_COMMIT rebuilt here gives Build 18's pack byte for byte" || echo "BASE DIFFERS from Build 18's pack"; rm -rf $T/dist $SRC; fi
    if [ "$2" = new ]; then rm -rf $B/bx/out && mkdir -p $B/bx/out && node -e "const t=require('fs').readFileSync('$B/bx/new-pack.out','utf8');const j=JSON.parse(t.slice(t.indexOf('{')));for(const u of [...j.changed,...j.added])console.log(u.replace(/^\/duetblox\//,'')||'index.html')" | sort -u | grep -v '^$' > $B/bx/new-files.txt
      while read -r f; do mkdir -p "$B/bx/out/$(dirname "$f")"; cp "$T/dist/$f" "$B/bx/out/$f"; done < $B/bx/new-files.txt; cp $T/dist/sw.js $T/dist/offline-manifest.json $B/bx/out/; rm -rf $T/dist
      echo "out: $(find $B/bx/out -type f | wc -l) files, $(du -sh $B/bx/out | cut -f1): $(cd $B/bx/out && find . -type f | sort | tr '\n' ' ')"; fi ;;
  test) shift; cd $R && SECONDS=0 && timeout ${TMO:-40} node --test ${PATTERN:+--test-name-pattern="$PATTERN"} "$@" 2>&1 | grep -E "^# (tests|pass|fail|skipped)|^not ok|^# Subtest|AssertionError|^\s+(actual|expected|message|\+|-) |Error:|^\s+at .*pyblocks" | grep -v "^# Subtest" | head -${N:-60}; echo "[test] ${SECONDS}s" ;;
  unit) eval "FILES=\$UNIT_$2"; cd $R && SECONDS=0 && timeout 42 node --test $FILES 2>&1 | grep -E "^# (tests|pass|fail|skipped)|^not ok" | head -30; echo "[unit $2] ${SECONDS}s" ;;
  guard) (cd $R && node tools/originality/originality-guard.mjs | tail -2; timeout 40 node --test tools/i18n/i18n-guard.test.mjs 2>&1 | grep -E "^# (tests|pass|fail)|^not ok|^\s+[+-] |problems" | head -40) ;;
  site)
    rm -rf "${B:?}/site" && mkdir -p $B/site && cp -al $HOME/b18/site/duetblox $B/site/duetblox && cp -r --remove-destination $B/bx/out/. $B/site/duetblox/
    echo "site: DUET Jugnu = Build 18's copy (pack $(packver $HOME/b18/site/duetblox/offline-manifest.json)) + this build: pack $(packver $B/site/duetblox/offline-manifest.json) · disk $(df -h $HOME | tail -1 | awk '{print $4}') free" ;;
  pyb)
    serve ${SITE:-$B/site} $P $T/serve-pyb.log; mkdir -p $SHOTS; SECONDS=0
    BASE=http://127.0.0.1:$P/duetblox/ PART=$2 PROFILE=${PROFILE:-$T/prof-pyb} SHOTS=$SHOTS SRC=$R timeout ${TMO:-40} node $R/tests/pyblocks/b21-e2e.cjs 2>&1 | tr -d '\000' | grep -E "${GREP:-^FAIL|^PASS|passed|crash|error}" | cut -c1-330
    echo "[pyb $2] ${SECONDS}s" ;;
  pyboffline)   # after "update": the new pack is in the live-update profile; no server, no network
    SECONDS=0; BASE=http://127.0.0.1:$BP/duetblox/ PART=offline PROFILE=$T/bxprofile SHOTS=$SHOTS timeout ${TMO:-40} node $R/tests/pyblocks/b21-e2e.cjs 2>&1 | tr -d '\000' | grep -E "^FAIL|^PASS|passed|crash|error" | cut -c1-330; echo "[pyb offline] ${SECONDS}s" ;;
  pyb3)   # Build 3's own Python Blocks browser test (scripts/pyblocks-e2e.mjs), one section per call
    serve ${SITE:-$B/site} $P $T/serve-pyb3.log; mkdir -p $SHOTS/b3; SECONDS=0
    cd $R && PYBLOCKS_URL=http://127.0.0.1:$P/duetblox/ PYBLOCKS_PROXY=http://127.0.0.1:9 SECTION=$2 timeout ${TMO:-40} node scripts/pyblocks-e2e.mjs $SHOTS/b3 2>&1 | grep -E "^(FAIL|PASS)|checks passed|SKIP|Error" | grep -E "${GREP:-.}" | cut -c1-250; echo "[pyb3 $2] ${SECONDS}s" ;;
  kg)
    serve $B/site $P $T/serve-kg.log; mkdir -p $SHOTS; SECONDS=0
    BASE=http://127.0.0.1:$P/duetblox/ PART=$2 PROFILE=${PROFILE:-$T/prof-kg} SHOTS=$SHOTS SRC=$R timeout ${TMO:-40} node $R/tests/kg/kg-e2e.cjs 2>&1 | tr -d '\000' | grep -E "${GREP:-^FAIL|^PASS|passed|crash|error}" | cut -c1-330
    echo "[kg $2] ${SECONDS}s" ;;
  e2e)
    cat > $T/bxe2e.config.mjs <<EOC
import base from '$R/playwright.config.js';
export default { ...base, testDir: '$R/tests/e2e', outputDir: '$T/bxe2e-out', reporter: [['line']],
  use: { ...base.use, channel: undefined, baseURL: 'http://127.0.0.1:$P/duetblox/', trace: 'off', screenshot: 'off',
    proxy: { server: 'http://127.0.0.1:9', bypass: '127.0.0.1,localhost' } } };
EOC
    serve ${SITE:-$B/site} $P $T/serve-e2e.log; SECONDS=0
    cd $R && timeout ${TMO:-40} node node_modules/@playwright/test/cli.js test --config $T/bxe2e.config.mjs ${2:-} 2>&1 | grep -E "^ +[0-9]+ (passed|failed|skipped|flaky|did not run|interrupted)|✘|^ +[0-9]+\) |Error:" | head -30 | cut -c1-250; echo "[e2e ${2:-}] ${SECONDS}s" ;;
  old|update|offline)
    PH=$1; ROOT=$B/site; PROF=$T/bxprofile
    [ $PH = old ] && { ROOT=$HOME/b18/site; rm -rf "${PROF:?}" $T/serve-live.log; }
    mkdir -p $B/bx/shots
    node -e "const fs=require('fs'),t=fs.readFileSync('$B/bx/new-pack.out','utf8');fs.writeFileSync('$B/bx/pack.json',t.slice(t.indexOf('{')))"
    OLD=$(packver $B/bx/b18-pack.json); NEW=$(packver $B/bx/pack.json)
    [ $PH != offline ] && serve $ROOT $BP $T/serve-live.log
    SECONDS=0; NEWFILES=$(ls $B/bx/out/assets | grep '^index-' | tr '\n' ',') PACK=$B/bx/pack.json OLD=$OLD NEW=$NEW SHOTS=$B/bx/shots BASE=http://127.0.0.1:$BP/duetblox/ \
      LOG=$T/serve-live.log PROFILE=$PROF PHASE=$PH timeout 42 node $R/tools/deployment/live-update-check.cjs 2>&1 | cut -c1-500; echo "[$PH] ${SECONDS}s" ;;
  shots) mkdir -p $OUT && cp $SHOTS/b21-*.png $OUT/ 2>/dev/null; echo "shots: $(ls $OUT | wc -l) files in Downloads/DUET-Quest/b21-shots" ;;
  deploy)
    [ -d $B/bx/out ] || { echo "run build new first"; exit 1; }
    mkdir -p $DEP/duetblox && cp -r $B/bx/out/. $DEP/duetblox/ && python3 - "$DEP/duetblox" "$B/bx/new-pack.out" "$B/bx/b18-pack.json" <<'PYEOF'
import hashlib, json, os, sys
d, packout, base = sys.argv[1:4]
t = open(packout).read(); j = json.loads(t[t.index('{'):]); bv = json.load(open(base))['version']
files = sorted(os.path.relpath(os.path.join(r, f), d) for r, _, fs in os.walk(d) for f in fs if f not in ('UPLOAD.txt', 'SHA256SUMS.txt'))
last = ['index.html', 'sw.js', 'offline-manifest.json']; order = [f for f in files if f not in last] + [f for f in last if f in files]
sha = lambda f: hashlib.sha256(open(os.path.join(d, f), 'rb').read()).hexdigest()
open(os.path.join(d, 'SHA256SUMS.txt'), 'w').write(''.join(f'{sha(f)}  {f}\n' for f in order))
why = {'index.html': 'changed: new main asset (last but two)', 'sw.js': f'changed: offline list for pack {j["version"]} (cache names unchanged)', 'offline-manifest.json': f'changed: offline pack {j["version"]} ({j["files"]} files; scratch-media/ and models/ as live)'}
w = max(map(len, order)); tgt = '/web/duetpower.in/public_html/duetblox/'
rows = '\n'.join(f'{i:3}. {f.ljust(w)} -> {(tgt + f).ljust(len(tgt) + w)} {os.path.getsize(os.path.join(d, f)):>9} bytes  {why.get(f, "new file (new hash): Python Blocks 2.0")}' for i, f in enumerate(order, 1))
open(os.path.join(d, 'UPLOAD.txt'), 'w').write(f"""DUET Jugnu – Build 21 "Python Blocks 2.0": Python text back to blocks (text-only blocks keep every line), a step
debugger with a variable box, and 13 Data and AI activities for Classes 6-8 (77 activities in 12 levels). NOT UPLOADED YET.
Built on the owner's computer from duetblox-platform branch python-blocks-2 (on main b5df711 = Build 18) with
DUETBLOX_BASE_PATH=/duetblox/ (vite build; the Scratch editor and the Python runtime are the live ones, unchanged) and
tools/deployment/live-pack.mjs against Build 18's pack {bv} (checked first: main rebuilt the same way gives Build 18's
pack byte for byte). New offline pack {j["version"]}. {len(order)} files: changed and new only.

ORDER: upload each file to /web/duetpower.in/public_html/duetblox/<same path> (keep folders): assets/ first, and last
index.html, sw.js, offline-manifest.json. Delete nothing: the older hashed assets stay for tabs still open on the
older version ({len(j["dropped"])} files the new pack no longer lists).

{rows}

AFTER UPLOAD: open https://duetpower.in/duetblox/update.html once (or wait for the "new version" notice). Then open
https://duetpower.in/duetblox/#/pyblocks: the activity list ends with Level 12 "Data and AI"; "Step through" next to Run
("Steps" on a phone) opens the step debugger; "Back to blocks" in text mode turns the Python back into blocks.
""")
print('duetblox deploy:', len(order), 'files, pack', j['version'])
PYEOF
    [ -f $B/extra/B21-review.txt ] && cp $B/extra/B21-review.txt $DEP/
    (cd $DEP/duetblox && echo "duetblox sums: $(sha256sum -c SHA256SUMS.txt 2>&1 | grep -c ': OK$') OK of $(grep -c . SHA256SUMS.txt)"; sha256sum -c SHA256SUMS.txt 2>&1 | grep -v ': OK$' | head -3) ;;
  pw) mkdir -p $B/pw && for x in chromium_headless_shell-1248 chromium_headless_shell-1243 ffmpeg-1013; do [ -d $B/pw/$x ] || cp -al $HOME/b18/pw/$x $B/pw/ 2>/dev/null; done; echo "browsers: $(ls $B/pw | tr '\n' ' ')" ;;
  df) echo "disk: $HOME $(df -h $HOME | tail -1 | awk '{print $4}') free, /tmp $(df -h /tmp | tail -1 | awk '{print $4}') free" ;;
  free) for x in site bx/out shots; do rm -rf "${B:?}/$x"; done; rm -rf "${T:?}"; echo "freed: disk $(df -h $HOME | tail -1 | awk '{print $4}') free" ;;
  *) echo "unknown step $1" ;;
esac
