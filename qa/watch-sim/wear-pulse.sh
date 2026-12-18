#!/usr/bin/env bash
# Isolated diagnostic experiment. Never distribute these temporary APKs.
set -euo pipefail
export ANDROID_SERIAL=emulator-5554
test "$(adb shell getprop ro.kernel.qemu |tr -d '\r')" = 1 || test "$(adb shell getprop ro.boot.qemu |tr -d '\r')" = 1
base="$(realpath "$1")"
out="$(realpath "$2")"
bt=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d |sort -V|tail -1)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
exec > >(tee "$out/pulse-test.log") 2>&1
keytool -genkeypair -alias diagnostic -keyalg RSA -keystore temp.jks -storepass android -keypass android -validity 2 -dname "CN=LocalEmulatorOnly" -noprompt
adb shell settings put system screen_off_timeout 1800000
adb shell settings put global auto_time_zone 0
adb shell cmd alarm set-timezone Asia/Tokyo
adb shell settings put system time_12_24 24
adb shell svc power stayon true
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell input keyevent KEYCODE_HOME
adb shell date
adb emu sensor set heart-rate 148
adb shell wm size
for name in race pace performance midnight; do
  echo "Temporary emulator build for $name"
  unzip -p "$base/km-$name-galaxy.zip" face.apk >source.apk
  python3 - <<'PY'
import zipfile,re
with zipfile.ZipFile('source.apk') as s, zipfile.ZipFile('variant.apk','w') as d:
  for item in s.infolist():
    if item.filename.startswith('META-INF/'):continue
    data=s.read(item.filename)
    if item.filename=='res/raw/watchface.xml':
      new=b'[HEART_RATE] &gt; 0 ? [HEART_RATE_Z] : &quot;--&quot;'
      data,n=re.subn(rb'\[HEART_RATE\] &gt; 0 \? numberFormat[^"]+',new,data)
      assert n==1
    d.writestr(item.filename,data,compress_type=item.compress_type)
PY
  "$bt/zipalign" -f 4 variant.apk aligned.apk
  "$bt/apksigner" sign --ks temp.jks --ks-pass pass:android --out signed.apk aligned.apk
  adb install signed.apk
  adb shell input keyevent KEYCODE_HOME
  sleep 3
  adb shell am broadcast -a com.google.android.wearable.app.DEBUG_SURFACE --es operation set-watchface --es watchFaceId "za.co.kloppersclub.test.$name"
  sleep 4
  adb shell input keyevent KEYCODE_HOME
  adb emu sensor set heart-rate 148
  sleep 6
  adb exec-out screencap -p > "$out/$name-variant.png"
  adb emu sensor set heart-rate 137
  sleep 5
  adb exec-out screencap -p > "$out/$name-variant2.png"
done
adb logcat -d |grep -iE 'heart.rate|HEART_RATE|WearHealth|expression|parse error' |tail -n 150 > "$out/pulse-diagnostics.log" || true
