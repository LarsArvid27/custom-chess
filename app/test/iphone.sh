#!/usr/bin/env bash
# Opens the test version on the virtual iPhone, takes pictures and checks the KBTEST lines.
set -u
mkdir -p out
node test/serve-engine.mjs & # the engine files of this branch, in place of kingbreak.app
id=$(xcrun simctl list devices available -j | python3 -c "import json,sys; d=json.load(sys.stdin)['devices']; print([x['udid'] for k in sorted(d) if 'iOS' in k for x in d[k] if x['name'].startswith('iPhone') and 'Pro' in x['name']][-1])")
xcrun simctl boot "$id"; xcrun simctl bootstatus "$id" -b
xcrun simctl install "$id" build/Build/Products/Debug-iphonesimulator/App.app
# The first start on a fresh virtual phone is very slow, so open the app once before the real test.
xcrun simctl launch "$id" app.kingbreak.game; sleep 40; xcrun simctl terminate "$id" app.kingbreak.game
xcrun simctl launch --console-pty "$id" app.kingbreak.game > out/log.txt 2>&1 &
sleep 1; xcrun simctl io "$id" screenshot out/0-start.png
for n in 1 2 3; do
  for _ in $(seq 60); do grep -q "KBTEST screen$n" out/log.txt && break; sleep 1; done
  sleep 2; xcrun simctl io "$id" screenshot "out/$n.png"
done
sleep 10
xcrun simctl openurl "$id" 'app.kingbreak.game://auth?error=test'; echo "link exit $?" > out/link.txt
sleep 2; xcrun simctl io "$id" screenshot out/4-link.png
bash test/check.sh ios
