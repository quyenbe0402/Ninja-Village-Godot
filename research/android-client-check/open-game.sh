#!/bin/bash
set -eu
export ANDROID_HOME="$HOME/android-sdk"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export ANDROID_SERIAL=emulator-5580
if ! adb get-state >/dev/null 2>&1; then
 emulator -avd NinjaC81_ARM -port 5580 -no-snapshot -no-boot-anim -gpu swiftshader -memory 3072 -cores 2 -camera-back none -camera-front none >/dev/null 2>&1 &
fi
timeout 120 adb wait-for-device
test "$(adb emu avd name |head -1 |tr -d '\r')" = NinjaC81_ARM || exit 1
for i in {1..90}; do
 if [ "$(adb shell getprop sys.boot_completed |tr -d '\r')" = 1 ];then
   adb shell am start -W -n com.pn.web/com.crazyhornets.MyHokage.MyHokageActivity
   exit
 fi
 sleep 2
done
exit 1
