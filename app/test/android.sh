#!/usr/bin/env bash
# Opens the test version on the virtual Android phone, takes pictures and checks the KBTEST lines.
set -u
# Nothing here may wait forever: every phone command gets at most a minute (installing gets three).
# When the virtual phone itself crashes there is nothing left to test, so stop right away and say so.
adb() { local t=60; if [ -n "${emu:-}" ] && ! kill -0 "$emu" 2>/dev/null; then echo "::error::The virtual phone crashed (not the app)" >&2; tail -20 out/emulator.txt >&2; kill $$; exit 1; fi
   [ "$1" = install ] && t=180; timeout -k 5 $t "$(type -P adb)" "$@"; }
step() { echo "== $(date +%T) $*"; }
mkdir -p out
sdk=${ANDROID_HOME:-$ANDROID_SDK_ROOT}
tools=$(dirname "$(find "$sdk/cmdline-tools" -name sdkmanager | sort -V | tail -1)")
export PATH="$tools:$sdk/platform-tools:$sdk/emulator:$PATH"
export ANDROID_AVD_HOME="$PWD/out-avd"; mkdir -p "$ANDROID_AVD_HOME"
image='system-images;android-36;google_apis;x86_64'
yes | sdkmanager platform-tools emulator "$image" > out/tools.txt 2>&1 || { tail -20 out/tools.txt; exit 1; }
echo no | avdmanager create avd -f -n test -k "$image" -d pixel_7 || exit 1
ls -l /dev/kvm
# swangle: with the other software graphics (swiftshader) the virtual phone itself crashes.
emulator -avd test -no-window -gpu swangle_indirect -no-snapshot -noaudio -no-boot-anim > out/emulator.txt 2>&1 &
emu=$!
sleep 5; kill -0 $emu || { cat out/emulator.txt; exit 1; }
timeout 420 "$(type -P adb)" wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 1; done' || { tail -20 out/emulator.txt; exit 1; }
step phone started
# A fresh phone is busy for a while after it starts; wait until it calms down.
for _ in $(seq 24); do l=$(adb shell cat /proc/loadavg | cut -d. -f1); [ "${l:-99}" -lt 4 ] && break; sleep 5; done; echo "load $(adb shell cat /proc/loadavg)"
step install; adb install -r android/app/build/outputs/apk/debug/app-debug.apk
step first start
# The first start on a fresh virtual phone is very slow, so open the app once before the real test.
adb logcat -c
adb shell am start -W -n app.kingbreak.game/.MainActivity; sleep 50
adb logcat -d | grep -A12 'ANR in' | head -30
step real test; adb shell am force-stop app.kingbreak.game; sleep 3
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
adb shell am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'app.kingbreak.game://auth?error=test' | tee out/link.txt; sleep 5
adb logcat -d > out/log.txt; grep -A12 'ANR in' out/log.txt | head -30; adb shell dumpsys webviewupdate | grep -i 'current webview'
step results
adb root > /dev/null; sleep 3
# If the app hung, show what its main thread was doing.
adb shell 'cat /data/anr/anr_* 2>/dev/null' | grep -A40 '"main" prio' | head -90
adb logcat -d | grep -E 'Skipped [0-9]+ frames|Displayed app.kingbreak' | tail -12
bash test/check.sh android
