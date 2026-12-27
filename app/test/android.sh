#!/usr/bin/env bash
# Opens the test version on the virtual Android phone, takes pictures and checks the KBTEST lines.
set -u
mkdir -p out
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -W -n app.kingbreak.game/.MainActivity
sleep 1; adb exec-out screencap -p > out/0-start.png
log() { adb logcat -d | grep -o 'KBTEST .*' | sort -u; }
for n in 1 2 3; do
  for _ in $(seq 60); do log | grep -q "screen$n" && break; sleep 1; done
  sleep 2; adb exec-out screencap -p > "out/$n.png"
done
sleep 10
adb shell settings put system user_rotation 1; adb shell settings put system accelerometer_rotation 0
sleep 3; adb exec-out screencap -p > out/4-phone-turned.png
adb shell settings put system user_rotation 0
# The address that Google sign-in uses must open the app.
adb shell input keyevent HOME; sleep 1
adb shell am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'app.kingbreak.game://auth?error=test' | tee out/link.txt
adb logcat -d > out/log.txt
bash test/check.sh android
