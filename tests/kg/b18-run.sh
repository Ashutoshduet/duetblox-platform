#!/bin/bash
# Build 18 (KG 2.0) – DUET Jugnu tests on the owner's computer, one piece per call, each under 3 minutes. Made from
# $HOME/b17/b17-run.sh (its DUET Jugnu pieces); older folders ($HOME/b17 …) are only read, never changed.
#   b18-run.sh setup <bundle.tgz>   the kg-2 sources (bx/new); clips already made here are kept when the bundle has none
#   b18-run.sh live                  the packs: Build 17's (what goes live first: the base of this build) and today's live one
#   b18-run.sh build base|new        vite build (dist in /tmp) + live-pack: base = hand-in-2 (Build 17) must give Build 17's
#                                    pack byte for byte; new = kg-2 against Build 17's pack -> bx/out (changed and new files)
#   b18-run.sh unit | guard          DUET Jugnu's unit tests (npm test) | originality + i18n guards
#   b18-run.sh voice <count|voices|run [--limit N]|check>   the KG voice pack (tools/kg-voice/gen_kg_voice.py)  (key: $DUET_GCLOUD_KEY_FILE, default ~/.duet/gcloud-tts.key)
#   b18-run.sh site                  Build 17's site copy ($HOME/b17/site, hard links) with bx/out laid over it
#   b18-run.sh kg <part>             the KG browser test (tests/kg/kg-e2e.cjs), e.g. flow, units:u1,u2, voice, story …
#   b18-run.sh e2e <spec words>      DUET Jugnu's own Playwright specs (tests/e2e) on the site copy
#   b18-run.sh old | update | offline   the live-update check: Build 17's copy -> this build -> no network
#   b18-run.sh shots | samples | pull-voice | deploy | df | free
# Every browser has a proxy that goes nowhere and aborts requests that are not to 127.0.0.1: nothing reaches the live site.
set -u
B=$HOME/b18; T=/tmp/claude-0/b18; P=8988; BP=8987
[ -n "${HOME:-}" ] && [ "$B" != "/b18" ] || { echo "no HOME"; exit 1; }
export NODE_PATH=$HOME/b5env/node_modules LD_LIBRARY_PATH=$HOME/libs/usr/lib/aarch64-linux-gnu PATH=$B/bin:$PATH
export PLAYWRIGHT_BROWSERS_PATH=$B/pw
DL=$HOME/mnt/Downloads/DUET-Quest; SHOTS=$B/shots; OUT=$DL/b18-shots; DEP=$DL/b18-deploy; VS=$DL/b18-voice-samples
D=$B/bx/new; NM=$HOME/b11/dbxrepo/node_modules; RT=$HOME/b17/bx/live-rt
mkdir -p $T $B/bx
links() { ln -sfn $NM $1/node_modules; mkdir -p $1/public/python; rm -rf "$1/public/scratch" "$1/public/python/runtime"; ln -sfn $RT/scratch $1/public/scratch; ln -sfn $RT/python/runtime $1/public/python/runtime; }
serve() {   # $1 root, $2 port, $3 log
  if curl -s -o /dev/null http://127.0.0.1:$2/; then echo "port $2 is in use"; exit 1; fi
  (exec node $D/tools/deployment/serve-local.mjs $1 $2 $3 > $T/serve-$2.out 2>&1) & SPID=$!; trap 'kill $SPID 2>/dev/null; wait $SPID 2>/dev/null' EXIT
  for i in $(seq 1 30); do curl -s -o /dev/null http://127.0.0.1:$2/duetblox/ && return 0; sleep 0.3; done; echo "server did not start"; exit 1
}
packver() { node -e "console.log(require('$1').version)"; }
case "$1" in
  setup)
    rm -rf "${B:?}/bx/new.tmp" && mkdir -p $B/bx/new.tmp && tar -xzf "$2" -C $B/bx/new.tmp || exit 1
    if [ -d $B/bx/new.tmp/b18-deploy-extra ]; then rm -rf "${B:?}/extra" && mv $B/bx/new.tmp/b18-deploy-extra $B/extra; fi
    S=$B/bx/new.tmp/src-tree
    if [ ! -d $S/public/kg-voice ] && [ -d $D/public/kg-voice ]; then mkdir -p $S/public && mv $D/public/kg-voice $S/public/kg-voice; fi
    rm -rf "${D:?}" && mv $S $D && rm -rf "${B:?}/bx/new.tmp" && links $D
    [ -f $D/tests/kg/b18-run.sh ] && cp $D/tests/kg/b18-run.sh $B/b18-run.sh.new && chmod +x $B/b18-run.sh.new
    echo "setup: kg-2 $(cat $D/HEAD.txt 2>/dev/null) · $(find $D -type f -not -path '*/node_modules/*' | wc -l) files · clips $(ls $D/public/kg-voice/en $D/public/kg-voice/hi 2>/dev/null | grep -c mp3) · disk $(df -h $HOME | tail -1 | awk '{print $4}') free"
    [ -f $B/b18-run.sh.new ] && mv -f $B/b18-run.sh.new $B/b18-run.sh ;;
  live)
    cp $HOME/b17/bx/out/offline-manifest.json $B/bx/b17-pack.json && cp $HOME/b17/bx/live-pack.json $B/bx/b16-live-pack.json
    curl -sS -m 60 -o $B/bx/live-now.json https://duetpower.in/duetblox/offline-manifest.json 2>/dev/null || echo "(live site not reachable from here)"
    echo "Build 17 pack (base of this build): $(packver $B/bx/b17-pack.json) · pack live before Build 17: $(packver $B/bx/b16-live-pack.json) · live today: $(packver $B/bx/live-now.json 2>/dev/null)" ;;
  build)
    if [ "$2" = base ]; then SRC=$T/base; rm -rf $SRC && mkdir -p $SRC && (cd $HOME/b17/bx/new && tar --exclude=./node_modules --exclude=./public/scratch --exclude=./public/python/runtime --exclude=./dist -cf - .) | tar -xf - -C $SRC; links $SRC; LIVE=$B/bx/b16-live-pack.json
    else SRC=$D; LIVE=$B/bx/b17-pack.json; fi
    rm -rf $T/dist && cd $SRC && SECONDS=0 && DUETBLOX_BASE_PATH=/duetblox/ timeout 170 node node_modules/vite/bin/vite.js build --outDir $T/dist --emptyOutDir > $T/$2-build.log 2>&1; echo "vite $2: exit $? in ${SECONDS}s $(grep -m1 -o 'built in [0-9.]*s' $T/$2-build.log)"
    node tools/deployment/live-pack.mjs . $T/dist $LIVE > $B/bx/$2-pack.out 2>&1; node -e "const t=require('fs').readFileSync('$B/bx/$2-pack.out','utf8');const j=JSON.parse(t.slice(t.indexOf('{')));console.log('pack', j.version, j.files, 'files', j.MiB, 'MiB; changed', j.changed.length, j.changed.join(' '), '; added', j.added.length, j.added.filter(u=>!u.includes('/kg-voice/')).join(' '), '+', j.added.filter(u=>u.includes('/kg-voice/')).length, 'voice clips; dropped', j.dropped.length)"
    if [ "$2" = base ]; then cmp -s $T/dist/offline-manifest.json $B/bx/b17-pack.json && echo "BASE = BUILD 17: hand-in-2 rebuilt here gives Build 17's pack byte for byte" || echo "BASE DIFFERS from Build 17's pack"; rm -rf $T/dist $SRC; fi
    if [ "$2" = new ]; then rm -rf $B/bx/out && mkdir -p $B/bx/out && node -e "const t=require('fs').readFileSync('$B/bx/new-pack.out','utf8');const j=JSON.parse(t.slice(t.indexOf('{')));for(const u of [...j.changed,...j.added])console.log(u.replace(/^\/duetblox\//,'')||'index.html')" | sort -u | grep -v '^$' > $B/bx/new-files.txt
      while read -r f; do mkdir -p "$B/bx/out/$(dirname "$f")"; cp "$T/dist/$f" "$B/bx/out/$f"; done < $B/bx/new-files.txt; cp $T/dist/sw.js $T/dist/offline-manifest.json $B/bx/out/; rm -rf $T/dist
      echo "out: $(find $B/bx/out -type f | wc -l) files, $(du -sh $B/bx/out | cut -f1): $(cd $B/bx/out && find . -type f -not -path './kg-voice/*' | sort | tr '\n' ' ') + $(find $B/bx/out/kg-voice -type f 2>/dev/null | wc -l) clips"; fi ;;
  unit) cd $D && SECONDS=0 && timeout 175 npm test 2>&1 | grep -E "^# (tests|pass|fail|skipped|voice)|^not ok|^# Subtest: .*(FAIL)" | head -40; echo "[unit] ${SECONDS}s" ;;
  kgunit) cd $D/src/kg && timeout 170 node --test ${2:-*.test.js} 2>&1 | grep -E "^# (tests|pass|fail|voice)|^not ok|AssertionError|^\s+(actual|expected|message|\+|-) " | head -${N:-40} ;;
  guard) (cd $D && node --test tools/originality/originality-guard.test.mjs 2>&1 | grep -E "^# (pass|fail)|^not ok"; node tools/originality/originality-guard.mjs | tail -2; timeout 90 node --test tools/i18n/i18n-guard.test.mjs 2>&1 | grep -E "^# (tests|pass|fail)|^not ok|^\s+[+-] |problems" | head -40) ;;
  voice)
    shift; cd $D && node tools/kg-voice/jobs.mjs > /dev/null && DUET_GCLOUD_KEY_FILE=${DUET_GCLOUD_KEY_FILE:-$HOME/.duet/gcloud-tts.key} DUET_KG_LEDGER=$B/kg-voice-billed.json timeout 175 python3 -I tools/kg-voice/gen_kg_voice.py "$@" 2>&1 | tail -40 ;;
  site)
    rm -rf "${B:?}/site" && mkdir -p $B/site && cp -al $HOME/b17/site/duetblox $B/site/duetblox && cp -r --remove-destination $B/bx/out/. $B/site/duetblox/
    echo "site: DUET Jugnu = Build 17's copy (pack $(packver $HOME/b17/site/duetblox/offline-manifest.json)) + this build: pack $(packver $B/site/duetblox/offline-manifest.json), $(ls $B/site/duetblox/kg-voice/*/ 2>/dev/null | grep -c mp3) clips · disk $(df -h $HOME | tail -1 | awk '{print $4}') free" ;;
  kg)
    serve $B/site $P $T/serve-kg.log; mkdir -p $SHOTS; SECONDS=0
    BASE=http://127.0.0.1:$P/duetblox/ PART=$2 PROFILE=${PROFILE:-$T/prof-kg} SHOTS=$SHOTS SRC=$D timeout ${TMO:-170} node $D/tests/kg/kg-e2e.cjs 2>&1 | tr -d '\000' | grep -E "${GREP:-^FAIL|^PASS|passed|crash|error}" | cut -c1-330
    echo "[kg $2] ${SECONDS}s" ;;
  e2e)
    cat > $T/bxe2e.config.mjs <<EOC
import base from '$D/playwright.config.js';
export default { ...base, testDir: '$D/tests/e2e', outputDir: '$T/bxe2e-out', reporter: [['line']],
  use: { ...base.use, channel: undefined, baseURL: 'http://127.0.0.1:$P/duetblox/', trace: 'off', screenshot: 'off',
    proxy: { server: 'http://127.0.0.1:9', bypass: '127.0.0.1,localhost' } } };
EOC
    serve ${SITE:-$B/site} $P $T/serve-e2e.log; SECONDS=0
    cd $D && timeout ${TMO:-170} node node_modules/@playwright/test/cli.js test --config $T/bxe2e.config.mjs ${2:-} 2>&1 | grep -E "^ +[0-9]+ (passed|failed|skipped|flaky|did not run|interrupted)|✘|^ +[0-9]+\) |Error:" | head -30 | cut -c1-250; echo "[e2e ${2:-}] ${SECONDS}s" ;;
  old|update|offline)
    PH=$1; ROOT=$B/site; PROF=$T/bxprofile
    [ $PH = old ] && { ROOT=$HOME/b17/site; rm -rf "${PROF:?}" $T/serve-live.log; }
    mkdir -p $B/bx/shots
    node -e "const fs=require('fs'),t=fs.readFileSync('$B/bx/new-pack.out','utf8');fs.writeFileSync('$B/bx/pack.json',t.slice(t.indexOf('{')))"
    OLD=$(packver $B/bx/b17-pack.json); NEW=$(packver $B/bx/pack.json)
    [ $PH != offline ] && serve $ROOT $BP $T/serve-live.log
    SECONDS=0; NEWFILES=$(ls $B/bx/out/assets | grep '^index-' | tr '\n' ',') PACK=$B/bx/pack.json OLD=$OLD NEW=$NEW SHOTS=$B/bx/shots BASE=http://127.0.0.1:$BP/duetblox/ \
      LOG=$T/serve-live.log PROFILE=$PROF PHASE=$PH timeout 172 node $D/tools/deployment/live-update-check.cjs 2>&1 | cut -c1-500; echo "[$PH] ${SECONDS}s" ;;
  kgoffline)   # after "offline": the KG course (Build 10's part: a child, two lessons) and its voice from the offline pack, no server, no network
    for part in offline offline-voice; do NEW=$(packver $B/bx/pack.json) PROFILE=$T/bxprofile BASE=http://127.0.0.1:$BP/duetblox/ PART=$part SHOTS=$SHOTS SRC=$D timeout 80 node $D/tests/kg/kg-e2e.cjs 2>&1 | grep -E "^FAIL|^PASS|crash|passed" | cut -c1-330; done ;;
  shots) mkdir -p $OUT && cp $SHOTS/b18-*.png $SHOTS/b18-*.pdf $OUT/ 2>/dev/null; echo "shots: $(ls $OUT | wc -l) files in Downloads/DUET-Quest/b18-shots" ;;
  samples) shift; mkdir -p $VS && cd $D && node tools/kg-voice/jobs.mjs > /dev/null && python3 -I tools/kg-voice/gen_kg_voice.py samples $VS "$@" ;;
  pull-voice) N=$DL/b18-voice-clips-$(date +%H%M).tgz; (cd $D && tar -czf $N public/kg-voice) && echo "voice clips: $N $(du -h $N | cut -f1) $(sha256sum $N | cut -c1-16)" ;;
  deploy)
    [ -d $B/bx/out ] || { echo "run build new first"; exit 1; }
    mkdir -p $DEP/duetblox && cp -r $B/bx/out/. $DEP/duetblox/ && python3 - "$DEP/duetblox" "$B/bx/new-pack.out" "$B/bx/b17-pack.json" <<'PYEOF'
import hashlib, json, os, sys
d, packout, base = sys.argv[1:4]
t = open(packout).read(); j = json.loads(t[t.index('{'):]); bv = json.load(open(base))['version']
files = sorted(os.path.relpath(os.path.join(r, f), d) for r, _, fs in os.walk(d) for f in fs if f not in ('UPLOAD.txt', 'SHA256SUMS.txt'))
last = ['index.html', 'sw.js', 'offline-manifest.json']; order = [f for f in files if f not in last] + [f for f in last if f in files]
sha = lambda f: hashlib.sha256(open(os.path.join(d, f), 'rb').read()).hexdigest()
open(os.path.join(d, 'SHA256SUMS.txt'), 'w').write(''.join(f'{sha(f)}  {f}\n' for f in order))
clips = [f for f in order if f.startswith('kg-voice/')]; mb = sum(os.path.getsize(os.path.join(d, f)) for f in clips) / 1048576
why = {'index.html': 'changed: new main asset (last but two)', 'sw.js': f'changed: offline list for pack {j["version"]} (cache names unchanged)', 'offline-manifest.json': f'changed: offline pack {j["version"]} ({j["files"]} files; scratch-media/ and models/ as live)'}
w = max(map(len, order)); tgt = '/web/duetpower.in/public_html/duetblox/'
rows = '\n'.join(f'{i:3}. {f.ljust(w)} -> {(tgt + f).ljust(len(tgt) + w)} {os.path.getsize(os.path.join(d, f)):>9} bytes  {why.get(f, "KG voice clip (new)" if f.startswith("kg-voice/") else "new file (new hash): KG 2.0")}' for i, f in enumerate(order, 1))
open(os.path.join(d, 'UPLOAD.txt'), 'w').write(f"""DUET Jugnu – Build 18 "KG 2.0": recorded voice (English, Hindi, Hinglish), story maker, NCF-FS goal tags and a parent card,
printable floor mat and arrow cards, 32 more lessons (75 in all), two-child turns on big panels. NOT UPLOADED YET.
Built on the owner's computer from duetblox-platform branch kg-2 (on hand-in-2 ea18ef5 = Build 17) with
DUETBLOX_BASE_PATH=/duetblox/ (vite build; the Scratch editor and the Python runtime are the live ones, unchanged) and
tools/deployment/live-pack.mjs against Build 17's pack {bv} (checked first: hand-in-2 rebuilt the same way gives Build 17's
pack byte for byte). New offline pack {j["version"]}. {len(order)} files: changed and new only ({len(clips)} of them voice clips, {mb:.2f} MB).

BUILD 17 MUST GO UP FIRST (b17-deploy: the LMS, then its duetblox/ folder). This folder replaces nothing Build 17 needs.
ORDER: upload each file to /web/duetpower.in/public_html/duetblox/<same path> (keep folders): kg-voice/ and assets/ first,
and last index.html, sw.js, offline-manifest.json. Delete nothing: the older hashed assets stay for tabs still open on the
older version ({len(j["dropped"])} files the new pack no longer lists).

{rows}

AFTER UPLOAD: open https://duetpower.in/duetblox/update.html once (or wait for the "new version" notice). Then open
https://duetpower.in/duetblox/#/kg on a tablet: a new child hears "Choose your animal"; the grown-ups' area has the
NCF-FS goals, the parent card and the floor mat.
""")
print('duetblox deploy:', len(order), 'files,', len(clips), 'clips,', f'{mb:.2f} MB of voice, pack', j['version'])
PYEOF
    [ -f $B/extra/B18-review.txt ] && cp $B/extra/B18-review.txt $DEP/ ; [ -f $B/extra/README.txt ] && cp $B/extra/README.txt $DEP/
    (cd $DEP/duetblox && echo "duetblox sums: $(sha256sum -c SHA256SUMS.txt 2>&1 | grep -c ': OK$') OK of $(grep -c . SHA256SUMS.txt)"; sha256sum -c SHA256SUMS.txt 2>&1 | grep -v ': OK$' | head -3); [ -f $DEP/B18-review.txt ] && echo "review: $(sha256sum $DEP/B18-review.txt | cut -c1-16) $(wc -c < $DEP/B18-review.txt) bytes" ;;
  pw) mkdir -p $B/pw && [ -d $B/pw/chromium_headless_shell-1248 ] || cp -al $HOME/b17/pw/chromium_headless_shell-1248 $B/pw/; [ -d $B/pw/ffmpeg-1013 ] || cp -al $HOME/b17/pw/ffmpeg-1013 $B/pw/ 2>/dev/null; [ -d $B/pw/chromium_headless_shell-1243 ] || cp -al $HOME/b17/pw/chromium_headless_shell-1243 $B/pw/ 2>/dev/null; echo "browsers: $(ls $B/pw | tr '\n' ' ')" ;;
  df) echo "disk: $HOME $(df -h $HOME | tail -1 | awk '{print $4}') free, /tmp $(df -h /tmp | tail -1 | awk '{print $4}') free; b18 $(du -sh $B 2>/dev/null | cut -f1), tmp $(du -sh $T 2>/dev/null | cut -f1)" ;;
  free) for x in site bx/out shots extra; do rm -rf "${B:?}/$x"; done; rm -rf "${T:?}"; echo "freed: disk $(df -h $HOME | tail -1 | awk '{print $4}') free" ;;
esac
