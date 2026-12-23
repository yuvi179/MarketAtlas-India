#!/usr/bin/env bash
# Installs the debug app on a connected phone or emulator and checks that the site opens,
# first with a connection and then without one.
set -euo pipefail
cd "$(dirname "$0")"
APP=io.github.yuvi179.marketatlas
mkdir -p screenshots

wait_for() {
  for _ in $(seq 40); do
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
    if adb shell cat /sdcard/ui.xml 2>/dev/null | grep -qi "$1"; then return 0; fi
    sleep 2
  done
  adb exec-out screencap -p > screenshots/failed.png
  echo "Did not find '$1' on the screen" >&2
  adb shell cat /sdcard/ui.xml | grep -oE 'text="[^"]+"' | head -40 >&2
  adb logcat -d -s MarketAtlas:* chromium:* AndroidRuntime:E | tail -40 >&2
  return 1
}

# A phone that has just started may need a moment to get online.
for _ in $(seq 30); do
  if adb shell ping -c 1 -W 2 yuvi179.github.io >/dev/null 2>&1; then echo 'Phone is online'; break; fi
  sleep 1
done

adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -W -n "$APP/.MainActivity"
wait_for 'What to know today'
sleep 3
adb exec-out screencap -p > screenshots/online.png
echo 'Opens with a connection'

adb shell svc wifi disable
adb shell svc data disable
adb shell am force-stop "$APP"
sleep 3
adb shell am start -W -n "$APP/.MainActivity"
wait_for 'What to know today'
adb exec-out screencap -p > screenshots/offline.png
echo 'Opens without a connection'

adb shell svc wifi enable
adb shell svc data enable
