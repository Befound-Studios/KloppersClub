#!/usr/bin/env bash
# Run on a fresh, dedicated Wear OS emulator. No physical-device mode.
# Usage: ANDROID_SERIAL=emulator-5554 bash capture.sh <extracted parent or ZIP directory> <evidence-dir>
set -uo pipefail
export ANDROID_SERIAL="${ANDROID_SERIAL:-emulator-5554}"
[[ $ANDROID_SERIAL == emulator-* ]] || { echo 'Use only the dedicated emulator'; exit 1; }
ADB="${ADB:-adb}"
android(){ timeout 70 "$ADB" -s "$ANDROID_SERIAL" "$@"; }
[[ "$(android shell getprop ro.kernel.qemu | tr -d '\r')" == 1 || "$(android shell getprop ro.boot.qemu | tr -d '\r')" == 1 ]] || { echo 'Boot an emulator first'; exit 1; }
android shell pm list features | grep -F 'android.hardware.type.watch' >/dev/null || { echo 'Use a Wear OS image'; exit 1; }
base=$(realpath "${1:?supply package folder}")
mkdir -p "${2:-wear-evidence}"
out=$(realpath "${2:-wear-evidence}")
exec > >(tee -a "$out/session.log") 2>&1
sleep_sec="${DELAY:-3}"
run=za.co.kloppersclub.test.run
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
android shell getprop ro.build.fingerprint
android shell wm size
sz=$(android shell wm size|tr -d '\r' |awk '/size:/ {size=$NF} END{print size}')
[[ $sz =~ ^[0-9]+x[0-9]+$ ]] || exit 1
w=${sz%x*}; h=${sz#*x}
android shell settings put system screen_off_timeout 1800000
android shell settings put global auto_time_zone 0
android shell cmd alarm set-timezone Asia/Tokyo
android shell settings put system time_12_24 24
android shell svc power stayon true
android shell cmd location set-location-enabled true
android shell input keyevent KEYCODE_WAKEUP
android shell wm dismiss-keyguard
android emu sensor status > "$out/sensor-status.log" 2>&1
android emu sensor set heart-rate 148
android shell input keyevent KEYCODE_HOME
android shell date
sleep "$sleep_sec"
capture(){
  android exec-out screencap -p > "$out/$1.png" || { echo "No screenshot $1"; return 1; }
  file "$out/$1.png"
  android shell dumpsys window windows |grep -E 'mCurrentFocus|mFocusedApp|mWallpaperTarget' > "$out/$1.focus" || true
}
capture baseline
installed=no
for edition in race pace performance midnight; do
  pkg=za.co.kloppersclub.test.$edition
  echo "==== $edition ===="
  folder="$base/$edition"
  if [[ ! -e "$folder/face.apk" ]]; then
    folder="$tmp/$edition"
    mkdir -p "$folder"
    for n in wear.apk face.apk SHA256SUMS.txt; do
      unzip -p "$base/km-$edition-galaxy.zip" "$n" >"$folder/$n" || exit 1
    done
  fi
  (cd "$folder";sha256sum -c SHA256SUMS.txt) || { echo "Invalid checksums: $edition"; continue; }
  if [[ "$installed" != yes ]];then
    android install -r -g "$folder/wear.apk" || continue
    installed=yes
  fi
  android install -r "$folder/face.apk" || continue
  android shell pm path "$pkg"
  android shell am force-stop "$run"
  android shell input keyevent KEYCODE_WAKEUP
  android shell input keyevent KEYCODE_HOME
  sleep "$sleep_sec"
  android shell am broadcast -a com.google.android.wearable.app.DEBUG_SURFACE --es operation set-watchface --es watchFaceId "$pkg"
  sleep "$sleep_sec"
  android shell input keyevent KEYCODE_HOME
  android emu sensor set heart-rate 148
  sleep "$sleep_sec"
  android emu sensor set heart-rate 133
  sleep 5
  android emu sensor set heart-rate 148
  sleep 5
  capture "$edition-face"
  android shell dumpsys package "$pkg" >"$out/$edition-package.log"
  android shell dumpsys sensorservice |grep -iE "heart|kloppers|face.rwf|watchface" >"$out/$edition-sensor.log" || true
  android shell dumpsys wallpaper > "$out/$edition-wallpaper.log"
  android shell input tap $((w/2)) $((h*368/500))
  sleep "$sleep_sec"
  capture "$edition-tap"
  if android shell dumpsys activity activities | grep -E 'mResumedActivity|topResumedActivity|ResumedActivity:' |grep -F "$run" ; then
    echo "$edition OPEN RUN launched the app. Check visual for correct theme."
  else
    echo "$edition OPEN RUN not confirmed. Separately launching activity alias."
    android shell am start -W -n "$run/.${edition^}"
    sleep "$sleep_sec"
    capture "$edition-direct"
  fi
  android shell input tap $((w/2)) $((h*368/500))
  sleep "$sleep_sec"
  android emu sensor set heart-rate 147
  android emu geo fix 26.210000 -29.100000 1380 10 3.4
  sleep 2
  android emu sensor set heart-rate 148
  android emu geo fix 26.210075 -29.100000 1380 10 3.4
  sleep 2
  android emu geo fix 26.210150 -29.100000 1380 10 3.4
  capture "$edition-workout"
  sleep 3
  android emu geo fix 26.210240 -29.100000 1380 10 3.4
  capture "$edition-progress"
  android shell dumpsys activity services "$run" > "$out/$edition-service.log"
  android shell input tap $((w/2)) $((h*368/500))
  sleep 2
  capture "$edition-confirm"
  android shell uiautomator dump /sdcard/window.xml >/dev/null
  android exec-out cat /sdcard/window.xml > "$out/$edition-confirm.xml"
  stop=$(python3 - "$out/$edition-confirm.xml" <<'CODE'
import re,sys,xml.etree.ElementTree as ET
for node in ET.parse(sys.argv[1]).iter():
    t=node.get("text","")+" "+node.get("content-desc","")
    if t.strip().lower() in ("end","end run","yes","stop","finish"):
        a,b,c,d=map(int,re.findall(r"[0-9]+",node.get("bounds")))
        print((a+c)//2,(b+d)//2)
        break
CODE
)
  if [[ -n "$stop" ]]; then android shell input tap $stop; fi
  sleep 3
  capture "$edition-after-end"
  android shell input keyevent KEYCODE_HOME
  android emu sensor set heart-rate 117
  sleep 8
  capture "$edition-return"
  android shell am force-stop "$run"
done
android logcat -d -v brief |grep -Ei 'kloppers|watchface|FATAL EXCEPTION|AndroidRuntime|SecurityException' |tail -n 1200 >"$out/diagnostics.log" || true
echo 'Capture session finished. Inspect downloaded evidence before deciding pass or fail.'
