#!/bin/bash
# Build 28 ("DUET Jugnu fits one screen with no layout jumps") – the tests on the owner's computer (Linux VM via
# device_bash), one short piece per call (each well under 45 s; nothing runs in the background). Older folders ($HOME/b21,
# $HOME/b17, $HOME/b5env …) are only read, never changed.
#   b28-run.sh sync              fetch duetblox-platform fit-screen into $HOME/b28/repo (detached at its head) + runtimes
#   b28-run.sh build             vite build (website: no DUETBLOX_TARGET) + tools/deployment/live-pack.mjs against the live
#                                pack (Build 21's c9d347a62e90ec869426 = $HOME/b21/site) -> $HOME/b28/bx/out (changed files)
#   b28-run.sh site              Build 21's site copy (hard links; = the live site) with bx/out laid over it -> $HOME/b28/site
#   b28-run.sh fit <before|after> <sizes> <routes>   tests/fit/fit-check.cjs PART=fit (before = Build 21 = live, after = b28)
#   b28-run.sh jump <before|after> <route> <size>    tests/fit/fit-check.cjs PART=jump
#   b28-run.sh test <files…>     node --test on files of the repo;  b28-run.sh guard   originality + i18n guards
#   b28-run.sh pyb <part>        Build 21's Python Blocks browser test (tests/pyblocks/b21-e2e.cjs) on this build
#   b28-run.sh e2e <spec words>  DUET Jugnu's Playwright specs (tests/e2e) on this build
#   b28-run.sh old | update | offline   the live-update check: Build 21's copy -> this build -> no network
#   b28-run.sh shots | deploy | df | free | clean
# Every browser aborts requests that are not to 127.0.0.1: nothing reaches the live site.
set -u
B=$HOME/b28; T=/tmp/claude-0/b28; P=8994; BP=8993
[ -n "${HOME:-}" ] && [ "$B" != "/b28" ] || { echo "no HOME"; exit 1; }
export NODE_PATH=$HOME/b5env/node_modules LD_LIBRARY_PATH=$HOME/libs/usr/lib/aarch64-linux-gnu PLAYWRIGHT_BROWSERS_PATH=$HOME/b21/pw
DL=$HOME/mnt/Downloads/DUET-Quest; OUT=$DL/b28-shots; DEP=$DL/b28-deploy
R=$B/repo; RT=${RT:-$HOME/b17/bx/live-rt}; LIVESITE=${LIVESITE:-$HOME/b21/site}; LIVEPACK=$LIVESITE/duetblox/offline-manifest.json
mkdir -p $T $B/bx $B/shots
links() { mkdir -p $1/public/python; rm -rf "$1/public/scratch" "$1/public/python/runtime"; ln -sfn $RT/scratch $1/public/scratch; ln -sfn $RT/python/runtime $1/public/python/runtime; }
serve() {   # $1 root, $2 port, $3 log
  if curl -s -o /dev/null http://127.0.0.1:$2/; then echo "port $2 is in use"; exit 1; fi
  (exec node $R/tools/deployment/serve-local.mjs $1 $2 $3 > $T/serve-$2.out 2>&1) & SPID=$!; trap 'kill $SPID 2>/dev/null; wait $SPID 2>/dev/null' EXIT
  for i in $(seq 1 30); do curl -s -o /dev/null http://127.0.0.1:$2/duetblox/ && return 0; sleep 0.3; done; echo "server did not start"; exit 1
}
packver() { node -e "console.log(require('$1').version)"; }
# npm test's files, in parts that each finish in one call
UNIT_1="src/pyblocks/pyblocks.test.js src/pyblocks/debug.test.js"
UNIT_2="src/pyblocks/activities.test.js src/pyblocks/data.test.js"
UNIT_3="src/pyblocks/pyparse.test.js"
UNIT_4="src/kg/*.test.js src/ct/*.test.js src/handin/*.test.js tools/originality/originality-guard.test.mjs tools/i18n/i18n-guard.test.mjs"
UNIT_5="src/save-feedback.test.js src/project-library.test.js src/app-paths.test.js src/ml/*.test.js src/ml/text/*.test.js src/ml/audio/waveform.test.js src/junior/*.test.js src/hardware/tests/*.test.mjs src/hardware/*.test.js tools/windows-bridge/server.test.mjs"
UNIT_6="src/programming/*.test.js src/workspace.test.js src/offline/*.test.js src/learn/*.test.js src/python/*.test.js src/ml/numbers/*.test.js src/classroom/*.test.js tools/classroom-server/*.test.mjs src/ml/objects/*.test.js src/circuits/*.test.js src/spice/*.test.js src/celebrations/*.test.js"
siteof() { [ "$1" = before ] && echo $LIVESITE || echo $B/site; }
case "$1" in
  sync)
    if [ -d $R/.git ]; then timeout 40 git -C $R fetch -q origin fit-screen; else timeout 40 git clone -q --no-checkout https://github.com/Ashutoshduet/duetblox-platform $R && git -C $R fetch -q origin fit-screen; fi
    cd $R && git checkout -q --detach FETCH_HEAD && ln -sfn $HOME/b21/repo/node_modules node_modules && links $R
    echo "sync: fit-screen $(git log -1 --format='%h %s' | cut -c1-90) · disk $(df -h $HOME | tail -1 | awk '{print $4}') free" ;;
  build)
    rm -rf $T/dist && cd $R && SECONDS=0 && DUETBLOX_BASE_PATH=/duetblox/ timeout 40 node node_modules/vite/bin/vite.js build --outDir $T/dist --emptyOutDir > $T/build.log 2>&1; echo "vite (website): exit $? in ${SECONDS}s $(grep -m1 -o 'built in [0-9.]*s' $T/build.log)"
    grep -c "__DUET_ANDROID__\|duet-gate" $T/dist/assets/*.js 2>/dev/null | grep -v ":0$" | head -3
    node tools/deployment/live-pack.mjs . $T/dist $LIVEPACK > $B/bx/new-pack.out 2>&1; node -e "const t=require('fs').readFileSync('$B/bx/new-pack.out','utf8');const j=JSON.parse(t.slice(t.indexOf('{')));console.log('pack', j.version, j.files, 'files', j.MiB, 'MiB; changed', j.changed.length, j.changed.join(' '), '; added', j.added.length, j.added.join(' '), '; dropped', j.dropped.length)"
    rm -rf $B/bx/out && mkdir -p $B/bx/out && node -e "const t=require('fs').readFileSync('$B/bx/new-pack.out','utf8');const j=JSON.parse(t.slice(t.indexOf('{')));for(const u of [...j.changed,...j.added])console.log(u.replace(/^\/duetblox\//,'')||'index.html')" | sort -u | grep -v '^$' > $B/bx/new-files.txt
    while read -r f; do mkdir -p "$B/bx/out/$(dirname "$f")"; cp "$T/dist/$f" "$B/bx/out/$f"; done < $B/bx/new-files.txt; cp $T/dist/sw.js $T/dist/offline-manifest.json $B/bx/out/; rm -rf $T/dist
    echo "out: $(find $B/bx/out -type f | wc -l) files, $(du -sh $B/bx/out | cut -f1): $(cd $B/bx/out && find . -type f | sort | tr '\n' ' ')" ;;
  site)
    rm -rf "${B:?}/site" && mkdir -p $B/site && cp -al $LIVESITE/duetblox $B/site/duetblox && cp -r --remove-destination $B/bx/out/. $B/site/duetblox/
    echo "site: Build 21's copy (pack $(packver $LIVEPACK)) + this build: pack $(packver $B/site/duetblox/offline-manifest.json) · disk $(df -h $HOME | tail -1 | awk '{print $4}') free" ;;
  fit)
    SECONDS=0; ROOT=$(siteof $2) PART=fit SIZES=$3 ROUTES=$4 SHOTS= TAG=$2 PORT=$P timeout 43 node $R/tests/fit/fit-check.cjs 2>&1 | cut -c1-${W:-400}; echo "[fit $2] ${SECONDS}s" ;;
  all)    # every size of the brief (+ the panels; 15-19 = phones and tablets held upright; 20 = 1190x645, the owner's Chrome) for the given screens: one size per call, e.g. all after 1 pyblocks,junior
    SIZES=(1280x600 1366x657 1366x768 1440x760 1470x690 1536x730 1920x969 1920x1080 2560x1440 3840x2160 1024x600 1280x800 960x540 915x412 412x915 390x844 360x800 768x1024 800x1280 1190x645)
    S=${SIZES[$(( $3 - 1 ))]}; SECONDS=0; ROOT=$(siteof $2) PART=fit SIZES=$S ROUTES=$4 SHOTS= TAG=$2 PORT=$P timeout 43 node $R/tests/fit/fit-check.cjs 2>&1 | cut -c1-${W:-400}; echo "[all $2 $S] ${SECONDS}s" ;;
  shot)   # the same with pictures into $B/shots
    SECONDS=0; ROOT=$(siteof $2) PART=fit SIZES=$3 ROUTES=$4 SHOTS=$B/shots TAG=b28-$2 PORT=$P timeout 43 node $R/tests/fit/fit-check.cjs 2>&1 | cut -c1-${W:-400}; echo "[shot $2] ${SECONDS}s" ;;
  jump)
    SECONDS=0; ROOT=$(siteof $2) PART=jump ROUTE=$3 SIZE=${4:-1470x690} PORT=$P timeout 43 node $R/tests/fit/fit-check.cjs 2>&1 | cut -c1-${W:-300}; echo "[jump $2 $3] ${SECONDS}s" ;;
  test) shift; cd $R && SECONDS=0 && timeout ${TMO:-40} node --test "$@" 2>&1 | grep -E "^# (tests|pass|fail|skipped)|^not ok|AssertionError|Error:" | head -${N:-40}; echo "[test] ${SECONDS}s" ;;
  unit) eval "FILES=\$UNIT_$2"; cd $R && SECONDS=0 && timeout 42 node --test $FILES 2>&1 | grep -E "^# (tests|pass|fail|skipped)|^not ok" | head -30; echo "[unit $2] ${SECONDS}s" ;;
  kg)
    serve $B/site $P $T/serve-kg.log; SECONDS=0
    BASE=http://127.0.0.1:$P/duetblox/ PART=$2 PROFILE=${PROFILE:-$T/prof-kg} SHOTS=$B/shots SRC=$R timeout ${TMO:-40} node $R/tests/kg/kg-e2e.cjs 2>&1 | tr -d '\000' | grep -E "${GREP:-^FAIL|^PASS|passed|crash|error}" | cut -c1-330
    echo "[kg $2] ${SECONDS}s" ;;
  controls) SECONDS=0; ROOT=$B/site PART=$2 PORT=8992 timeout 43 node $R/tests/fit/controls.cjs 2>&1 | cut -c1-260; echo "[controls $2] ${SECONDS}s" ;;
  guard) (cd $R && node tools/originality/originality-guard.mjs | tail -2; timeout 40 node --test tools/i18n/i18n-guard.test.mjs 2>&1 | grep -E "^# (tests|pass|fail)|^not ok|^\s+[+-] |problems" | head -40) ;;
  pyb)
    serve $B/site $P $T/serve-pyb.log; SECONDS=0
    BASE=http://127.0.0.1:$P/duetblox/ PART=$2 PROFILE=${PROFILE:-$T/prof-pyb} SHOTS=$B/shots SRC=$R timeout ${TMO:-40} node $R/tests/pyblocks/b21-e2e.cjs 2>&1 | tr -d '\000' | grep -E "${GREP:-^FAIL|^PASS|passed|crash|error}" | cut -c1-330
    echo "[pyb $2] ${SECONDS}s" ;;
  e2e)
    cat > $T/bxe2e.config.mjs <<EOC
import base from '$R/playwright.config.js';
export default { ...base, testDir: '$R/tests/e2e', outputDir: '$T/bxe2e-out', reporter: [['line']],
  use: { ...base.use, channel: undefined, baseURL: 'http://127.0.0.1:$P/duetblox/', trace: 'off', screenshot: 'off',
    proxy: { server: 'http://127.0.0.1:9', bypass: '127.0.0.1,localhost' } } };
EOC
    serve $B/site $P $T/serve-e2e.log; SECONDS=0
    cd $R && timeout ${TMO:-40} node node_modules/@playwright/test/cli.js test --config $T/bxe2e.config.mjs ${2:-} 2>&1 | grep -E "^ +[0-9]+ (passed|failed|skipped|flaky|did not run|interrupted)|✘|^ +[0-9]+\) |Error:" | head -30 | cut -c1-250; echo "[e2e ${2:-}] ${SECONDS}s" ;;
  old|update|offline)
    PH=$1; ROOT=$B/site; PROF=$T/bxprofile
    [ $PH = old ] && { ROOT=$LIVESITE; rm -rf "${PROF:?}" $T/serve-live.log; }
    mkdir -p $B/bx/shots
    node -e "const fs=require('fs'),t=fs.readFileSync('$B/bx/new-pack.out','utf8');fs.writeFileSync('$B/bx/pack.json',t.slice(t.indexOf('{')))"
    OLD=$(packver $LIVEPACK); NEW=$(packver $B/bx/pack.json)
    [ $PH != offline ] && serve $ROOT $BP $T/serve-live.log
    SECONDS=0; NEWFILES=$(ls $B/bx/out/assets | grep '^index-' | tr '\n' ',') PACK=$B/bx/pack.json OLD=$OLD NEW=$NEW SHOTS=$B/bx/shots BASE=http://127.0.0.1:$BP/duetblox/ \
      LOG=$T/serve-live.log PROFILE=$PROF PHASE=$PH timeout 42 node $R/tools/deployment/live-update-check.cjs 2>&1 | cut -c1-500; echo "[$PH] ${SECONDS}s" ;;
  shots) mkdir -p $OUT && cp $B/shots/b28-*.png $OUT/ 2>/dev/null; echo "shots: $(ls $OUT | wc -l) files in Downloads/DUET-Quest/b28-shots" ;;
  deploy)
    [ -d $B/bx/out ] || { echo "run build first"; exit 1; }
    mkdir -p $DEP/duetblox && cp -r $B/bx/out/. $DEP/duetblox/ && python3 - "$DEP/duetblox" "$B/bx/new-pack.out" "$LIVEPACK" <<'PYEOF'
import hashlib, json, os, sys
d, packout, base = sys.argv[1:4]
t = open(packout).read(); j = json.loads(t[t.index('{'):]); bv = json.load(open(base))['version']
files = sorted(os.path.relpath(os.path.join(r, f), d) for r, _, fs in os.walk(d) for f in fs if f not in ('UPLOAD.txt', 'SHA256SUMS.txt'))
last = ['index.html', 'sw.js', 'offline-manifest.json']; order = [f for f in files if f not in last] + [f for f in last if f in files]
sha = lambda f: hashlib.sha256(open(os.path.join(d, f), 'rb').read()).hexdigest()
open(os.path.join(d, 'SHA256SUMS.txt'), 'w').write(''.join(f'{sha(f)}  {f}\n' for f in order))
why = {'index.html': 'changed: new main asset (last but two)', 'sw.js': f'changed: offline list for pack {j["version"]} (cache names unchanged)', 'offline-manifest.json': f'changed: offline pack {j["version"]} ({j["files"]} files; scratch-media/ and models/ as live)'}
w = max(map(len, order)); tgt = '/web/duetpower.in/public_html/duetblox/'
rows = '\n'.join(f'{i:3}. {f.ljust(w)} -> {(tgt + f).ljust(len(tgt) + w)} {os.path.getsize(os.path.join(d, f)):>9} bytes  {why.get(f, "new file (new hash): fits one screen, no layout jumps")}' for i, f in enumerate(order, 1))
open(os.path.join(d, 'UPLOAD.txt'), 'w').write(f"""DUET Jugnu – Build 28 "fits one screen, no layout jumps": every studio screen fits the window (no page scroll; panes
scroll inside themselves), Python Blocks has a compact top (the description and hints are in "How it works", which opens
over the work area), messages sit in fixed slots or toasts so nothing moves, Titli Blocks keeps its stage on screen with a
scrolling column under it. NOT UPLOADED YET.
Built on the owner's computer from duetblox-platform branch fit-screen (on jugnu-play 04044d8 = main 4725cb0 + Build 27's
Android-only gate, which is not in this website build) with DUETBLOX_BASE_PATH=/duetblox/ (vite build; the Scratch editor
and the Python runtime are the live ones, unchanged) and tools/deployment/live-pack.mjs against the live pack {bv}.
New offline pack {j["version"]}. {len(order)} files: changed and new only.

ORDER: upload each file to /web/duetpower.in/public_html/duetblox/<same path> (keep folders): assets/ first, and last
index.html, sw.js, offline-manifest.json. Delete nothing: the older hashed assets stay for tabs still open on the
older version ({len(j["dropped"])} files the new pack no longer lists).

{rows}

AFTER UPLOAD: open https://duetpower.in/duetblox/update.html once (or wait for the "new version" notice). Then open
https://duetpower.in/duetblox/#/pyblocks on a laptop: the whole screen (blocks, Python, Run, the drawing and Output) fits
without scrolling, and nothing moves when you press Run, open a hint or switch the language.
""")
print('duetblox deploy:', len(order), 'files, pack', j['version'])
PYEOF
    for f in $B/extra/B28-review.txt; do [ -f $f ] && cp $f $DEP/; done
    (cd $DEP/duetblox && echo "duetblox sums: $(sha256sum -c SHA256SUMS.txt 2>&1 | grep -c ': OK$') OK of $(grep -c . SHA256SUMS.txt)"; sha256sum -c SHA256SUMS.txt 2>&1 | grep -v ': OK$' | head -3) ;;
  df) echo "disk: $HOME $(df -h $HOME | tail -1 | awk '{print $4}') free, /tmp $(df -h /tmp | tail -1 | awk '{print $4}') free" ;;
  free) for x in site shots; do rm -rf "${B:?}/$x"; done; rm -rf "${T:?}"; echo "freed: disk $(df -h $HOME | tail -1 | awk '{print $4}') free" ;;
  clean) rm -rf "${B:?}" "${T:?}"; echo "removed $B and $T (this build's own VM temp files)"; df -h $HOME | tail -1 ;;
  *) echo "unknown step $1" ;;
esac
