#!/usr/bin/env bash
# Reads the KBTEST lines in out/log.txt and fails when something is wrong.
r=$(grep -o 'KBTEST .*' out/log.txt | tr -d '\r' | awk '!seen[$0]++')
echo "$r"; echo "$r" > out/result.txt; cat out/link.txt
# Small copies of the pictures go into the log too, so they can be seen without downloading the results.
for f in out/*.png; do
  small="${f%.png}.jpg"
  if command -v sips > /dev/null; then sips -s format jpeg -s formatOptions 60 -Z 900 "$f" --out "$small" > /dev/null; else convert "$f" -resize x900 -quality 60 "$small"; fi
  echo "KBPIC $(basename "$small") $(base64 < "$small" | tr -d '\n')"
done
bad=0; need() { echo "$r" | grep -qE "$1" || { echo "::error::Missing: $1"; bad=1; }; }
need "KBTEST platform \"$1\""; need 'KBTEST font true'; need 'KBTEST signIn \["'; need 'KBTEST screen2 "home"'
need 'KBTEST back \[false,"bots",true,"home"\]'; need 'KBTEST done true'
# The iPhone app loads the engine from the website, so there it is only a warning.
if [ "$1" = android ]; then need 'KBTEST engine "ok"'; else echo "$r" | grep -q 'engine "ok"' || echo "::warning::The chess engine did not load from kingbreak.app"; fi
if echo "$r" | grep -q 'KBTEST error'; then echo "::error::The game reported an error"; bad=1; fi
exit $bad
