#!/bin/bash
# Build 10 (DUETBlox KG picture course) tests on the owner's computer: one piece per call, each under 3 minutes.
#   run.sh setup <bundle.tgz>   unpack a test bundle into $HOME/b10/t (KG sources, tests, tools, deploy files)
#   run.sh mirror               local copy of the live /duetblox/ + Build 9's files (= the site this update goes onto)
#   run.sh unit                 every lesson's checker: right, partly right and wrong solutions (node --test)
#   run.sh old | deploy | update | offline   the live-update check (offline pack, update, no network)
#   run.sh e2e <part>           one piece of the browser test (kg-e2e.cjs) against the local copy
# The browser's proxy goes nowhere and all non-127.0.0.1 requests are aborted: nothing reaches the live site.
set -u
B=$HOME/b10; P=8975; export NODE_PATH=$HOME/b5env/node_modules LD_LIBRARY_PATH=$HOME/libs/usr/lib/aarch64-linux-gnu
export BASE=http://127.0.0.1:$P/duetblox/ LOG=$B/serve.log SHOTS=$HOME/mnt/Downloads/DUET-Quest/b10-shots SRC=$B/t
export OLD=2d2f8e7ac3a316eee778 NEW=$(node -e "try{console.log(require('$B/t/deploy/pack.json').version)}catch{}") NEWFILES=$(ls $B/t/deploy/duetblox/assets 2>/dev/null | grep '^index-' | tr '\n' ',')
mkdir -p $SHOTS
serve() {
  if curl -s -o /dev/null http://127.0.0.1:$P/; then echo "port $P is in use"; exit 1; fi
  (exec node $B/t/tools/serve-local.mjs $B/mirror $P $LOG > $B/serve.out 2>&1) & SP=$!; trap 'kill $SP 2>/dev/null; wait $SP 2>/dev/null' EXIT
  for i in $(seq 1 20); do curl -s -o /dev/null http://127.0.0.1:$P/duetblox/ && return 0; sleep 0.3; done; echo "server did not start"; exit 1
}
case "$1" in
  setup) rm -rf $B/t.new && mkdir -p $B/t.new && tar -xzf "$2" -C $B/t.new && rm -rf $B/t && mv $B/t.new/t $B/t && rm -rf $B/t.new && echo "setup: pack $NEW; $(ls $B/t/deploy/duetblox $B/t/deploy/duetblox/assets | wc -l) entries" ;;
  mirror) rm -rf $B/mirror && mkdir -p $B/mirror && cp -r $HOME/b9/mirror-live-backup $B/mirror/duetblox && cp -r $HOME/b9/dx/new/duetblox/. $B/mirror/duetblox/ &&
    echo "mirror: $(find $B/mirror/duetblox -type f | wc -l) files, pack $(node -e "console.log(require('$B/mirror/duetblox/offline-manifest.json').version)")" ;;
  unit) cd $B/t/src/kg && KG_TABLE=1 timeout 170 node --test --test-reporter=spec engine.test.js store.test.js junior-export.test.js 2>&1 | grep -vE "^\s+✔ .*: (right|buildable)" | tail -${TAIL:-70} ;;
  old) rm -rf $B/profile $LOG; serve; PROFILE=$B/profile PHASE=old timeout 170 node $B/t/tools/live-update-check.cjs ;;
  deploy) cp -r $B/t/deploy/duetblox/. $B/mirror/duetblox/ && echo "deployed: $(cd $B/t/deploy/duetblox && find . -type f | wc -l) files over the copy (older files kept), pack now $(node -e "console.log(require('$B/mirror/duetblox/offline-manifest.json').version)")" ;;
  update) serve; PROFILE=$B/profile PHASE=update timeout 170 node $B/t/tools/live-update-check.cjs ;;
  offline) PROFILE=$B/profile PHASE=offline timeout 120 node $B/t/tools/live-update-check.cjs; PROFILE=$B/profile PART=offline timeout 55 node $B/t/tests/kg/kg-e2e.cjs 2>&1 | cut -c1-600 ;;
  e2e) serve; SECONDS=0; PROFILE=$B/prof-e2e PART=$2 timeout ${TMO:-170} node $B/t/tests/kg/kg-e2e.cjs 2>&1 | cut -c1-600; echo "[e2e $2] ${SECONDS}s" ;;
esac
