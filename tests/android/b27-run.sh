#!/bin/bash
# Build 27 (DUET Jugnu on Google Play) – the tests on the owner's computer (Linux VM via device_bash), one piece per call
# (each well under 45 s; nothing survives in the background). Older folders ($HOME/b21, $HOME/b25 …) are only read.
#   b27-run.sh df                 free space ($HOME must keep more than 1 GB)
#   b27-run.sh sync               clone / fetch duetblox-platform jugnu-play into $HOME/b27/repo (detached at its head) and
#                                 the shell's Java files of duet-lms-media jugnu-android into $HOME/b27/shell
#   b27-run.sh sums               sha256sum -c of the pack in ~/Downloads/DUET-Quest/play/jugnu (SHA256SUMS)
#   b27-run.sh unpack             the APK's web files → $HOME/b27/app/duetblox (+ licences.json), as the app serves them
#   b27-run.sh static             bundletool validate, aapt2 badging / manifest, apksigner v2 + v3 + certificate,
#                                 the APK's asset list against its own offline list and app-pack.json
#   b27-run.sh jvm                LinksTest (javac + java) on the jugnu-android shell sources
#   b27-run.sh e2e <part> <lang>  tests/android/jugnu-app.cjs: part start | code | notes | kg | python, lang en | hi | hg
#   b27-run.sh rebuild-a          (when the AAB is not on the computer yet) the app's web build of the branch on this
#                                 computer: vite build with DUETBLOX_TARGET=android (node_modules and the Scratch runtime
#                                 entry of $HOME/b21 are only read)
#   b27-run.sh rebuild-b          tools/android/app-pack.mjs on it + the live vendor files of $HOME/b21/site (each checked
#                                 against the live pack) → $HOME/b27/vmpack; its content id (every file but the AGPL source
#                                 zip, whose bytes carry the time it was zipped) must be the AAB's: c1dee7817b426fe3d84d
#                                 (ROOT=$HOME/b27/vmpack for e2e then tests exactly the AAB's web files)
#   b27-run.sh clean              delete this build's own VM temp folders ($HOME/b27, /tmp/claude-0/b27)
# Every browser aborts requests that are not to 127.0.0.1; /licences.json is the test's own list (a random test code that
# exists only inside one run – never printed, never saved, never a real school code).
set -u
[ -n "${HOME:-}" ] || { echo "no HOME"; exit 1; }
B=$HOME/b27; T=/tmp/claude-0/b27
export NODE_PATH=$HOME/b5env/node_modules LD_LIBRARY_PATH=$HOME/libs/usr/lib/aarch64-linux-gnu PLAYWRIGHT_BROWSERS_PATH=$HOME/b21/pw
DL=$HOME/mnt/Downloads/DUET-Quest; PACK=$DL/play/jugnu
APK=$PACK/in.duetpower.stem.jugnu-1.0.0-1-test.apk; AAB=$PACK/in.duetpower.stem.jugnu-1.0.0-1.aab
CERT=a5709d8ebedf758a3da350fc15c5649a9c97cf014b92ea04b73b3cc54b7e7949
mkdir -p $B $T
tool() { for p in "$@"; do [ -e "$p" ] && { echo "$p"; return 0; }; done; return 1; }
# Build 28: BRANCH=fit-screen (the branch whose web files the AAB carries); EXPECT = the AAB's content id for rebuild-b
BR=${BRANCH:-jugnu-play}; EXPECT=${EXPECT:-c1dee7817b426fe3d84d}
case "$1" in
  df) df -h $HOME | tail -1 ;;
  sync)
    if [ -d $B/repo/.git ]; then git -C $B/repo fetch -q origin $BR; else timeout 40 git clone -q --no-checkout https://github.com/Ashutoshduet/duetblox-platform $B/repo && git -C $B/repo fetch -q origin $BR; fi
    git -C $B/repo checkout -q --detach FETCH_HEAD && echo "repo: $BR $(git -C $B/repo log -1 --format='%h %s' | cut -c1-80)"
    mkdir -p $B/shell && R=https://raw.githubusercontent.com/Ashutoshduet/duet-lms-media/jugnu-android/devtools/android
    for f in app/src/main/java/in/duetpower/stem/shell/{Links,CamRule,NetRule,FileTypes,MainActivity}.java app/src/main/AndroidManifest.xml test/jvm/LinksTest.java; do curl -sSf -m 20 -o $B/shell/$(basename $f) $R/$f || echo "could not fetch $f"; done
    echo "shell: $(ls $B/shell | tr '\n' ' ')" ;;
  sums) cd $PACK && sha256sum -c --quiet SHA256SUMS && echo "SHA256SUMS: all $(wc -l < SHA256SUMS) files OK" ;;
  unpack)
    rm -rf $B/app && mkdir -p $B/app/x && cd $B/app/x && unzip -q -o "$APK" 'assets/*' && mv assets/app $B/app/duetblox && mv assets/licences.json $B/app/ && rm -rf $B/app/x
    echo "unpacked: $(find $B/app/duetblox -type f | wc -l) files, $(du -sh $B/app | cut -f1)" ;;
  static)
    BT=$(tool $HOME/bundletool*.jar $HOME/tools/bundletool*.jar $HOME/b25/bundletool*.jar $HOME/android/bundletool*.jar) && { timeout 40 java -jar $BT validate --bundle="$AAB" > $T/bt.txt 2>&1 && echo "bundletool validate: OK ($(grep -c . $T/bt.txt) lines)" || { echo "bundletool validate: FAILED"; tail -5 $T/bt.txt; }; } || echo "bundletool: not found here (say where it is)"
    A2=$(tool $(ls -d $HOME/android-sdk/build-tools/*/aapt2 $HOME/sdk/build-tools/*/aapt2 2>/dev/null | tail -1) $(command -v aapt2)) && $A2 dump badging "$APK" | grep -E "^package|sdkVersion|uses-permission|application-label:|launchable" ; $A2 dump xmltree --file AndroidManifest.xml "$APK" 2>/dev/null | grep -E "allowBackup|usesCleartext|debuggable|screenOrientation" | sed 's/^ *//'
    AS=$(tool $(ls -d $HOME/android-sdk/build-tools/*/apksigner $HOME/sdk/build-tools/*/apksigner 2>/dev/null | tail -1) $(command -v apksigner)) && $AS verify -v --print-certs "$APK" 2>/dev/null | grep -E "Verified using v[23] scheme|Signer #1 certificate SHA-256" && { $AS verify --print-certs "$APK" 2>/dev/null | grep -q "$CERT" && echo "certificate = the DUET upload key (A5:70:…:79:49)" || echo "CERTIFICATE DIFFERS"; }
    python3 - "$APK" "$PACK/app-pack.json" <<'PYEOF'
import hashlib, json, sys, zipfile
z = zipfile.ZipFile(sys.argv[1]); names = [n for n in z.namelist() if n.startswith('assets/app/') and not n.endswith('/')]
off = json.loads(z.read('assets/app/offline.json')); files = off['files']; have = {n[len('assets/app/'):] for n in names} - {'offline.json'}
bad = [p for p, (h, size) in files.items() if p not in have or len(z.read('assets/app/' + p)) != size or hashlib.sha256(z.read('assets/app/' + p)).hexdigest()[:12] != h]
print(f"APK assets vs its offline list ({off['v']}): {len(have)} files, {len(files)} listed, missing/changed {len(bad)} {bad[:3]}, extra {sorted(have - set(files))[:3]}, licences.json {'assets/licences.json' in z.namelist()}")
try:
    pk = json.load(open(sys.argv[2])); want = {f['path']: f for f in pk['files']}
    diff = [p for p, f in want.items() if p not in have or hashlib.sha256(z.read('assets/app/' + p)).hexdigest() != f['sha256']]
    print(f"APK assets vs app-pack.json {pk['version']}: {len(want)} files, {len(diff)} differ, {len(have - set(want))} extra")
except FileNotFoundError: print('app-pack.json not in the pack')
PYEOF
    ;;
  jvm) cd $B/shell && rm -rf $T/jvm && mkdir -p $T/jvm && javac -d $T/jvm Links.java CamRule.java NetRule.java FileTypes.java LinksTest.java 2>&1 | grep -v "^Picked up\|^Note:" ; java -cp $T/jvm in.duetpower.stem.shell.LinksTest MainActivity.java AndroidManifest.xml 2>&1 | grep -v "^Picked up" ;;
  e2e)
    SECONDS=0; ROOT=$B/app PART=$2 APPLANG=$3 SHOTS=$B/shots PORT=${PORT:-8996} timeout 42 node $B/repo/tests/android/jugnu-app.cjs 2>&1 | grep -E "${GREP:-^FAIL|passed|PASS}" | cut -c1-200
    echo "[e2e $2 $3] ${SECONDS}s" ;;
  rebuild-a)
    cd $B/repo && ln -sfn $HOME/b21/repo/node_modules node_modules && mkdir -p public/scratch && cp $HOME/b21/site/duetblox/scratch/runtime-entry.json public/scratch/
    [ -n "${SCRATCH_ADD:-}" ] && cp $SCRATCH_ADD/* public/scratch/ && echo "Scratch editor files added: $(ls $SCRATCH_ADD | tr '\n' ' ')"   # Build 28.2: rebuilt editor files
    rm -rf $T/dist && SECONDS=0 && DUETBLOX_TARGET=android DUETBLOX_BASE_PATH=/duetblox/ timeout 42 node node_modules/vite/bin/vite.js build --outDir $T/dist --emptyOutDir > $T/vite.log 2>&1; echo "vite (android): exit $? in ${SECONDS}s $(grep -m1 -o 'built in [0-9.]*s' $T/vite.log) · $(ls $T/dist/assets 2>/dev/null | wc -l) assets" ;;
  rebuild-b)
    curl -sS -m 30 -o $B/live-pack.json https://duetpower.in/duetblox/offline-manifest.json && cd $B/repo && SECONDS=0 && timeout 42 node tools/android/app-pack.mjs . $T/dist $HOME/b21/site $B/live-pack.json $B/vmpack > $T/pack.out 2>&1; echo "app-pack: exit $? in ${SECONDS}s"; grep -E '"(version|files|MiB|vendorFromLive)"' $T/pack.out | tr -d '\n '; echo
    node -e "const d=require('$B/vmpack/app-pack.json');const c=require('crypto');const l=d.files.filter(f=>f.path!=='source/duetblox-source.zip');const id=c.createHash('sha256').update(JSON.stringify(l)).digest('hex').slice(0,20);console.log('content id', id, l.length, 'files', id==='$EXPECT'?'= THE AAB\'S ($EXPECT)':'DIFFERS from the AAB ($EXPECT)')" ;;
  clean) rm -rf "${B:?}" "${T:?}"; echo "removed $B and $T (this build's own VM temp files)"; df -h $HOME | tail -1 ;;
  *) echo "usage: b27-run.sh df|sync|sums|unpack|static|jvm|e2e <part> <lang>|clean" ;;
esac
