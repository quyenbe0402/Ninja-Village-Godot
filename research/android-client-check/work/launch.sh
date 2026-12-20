set -eu
test "$(adb emu avd name | head -1 | tr -d '\r')" = NinjaC81_ARM
apk="$HOME/Bản tải về/com.pn.web-8.1.apk"
sha=34ecc9fc70b5e9ef615f3df67ebe72457796ab1b22db457566bff4b30983d85b
test "$(sha256sum "$apk" |cut -d' ' -f1)" = "$sha"
adb shell getprop ro.product.cpu.abilist | grep -E 'arm64-v8a|armeabi-v7a'
if ! adb shell pm path com.pn.web |grep -q '^package:'; then
 adb install -R "$apk"
fi
ap=$(adb shell pm path com.pn.web|sed 's/^package://;s/\r//g')
test "$(adb shell sha256sum "$ap" |cut -d' ' -f1)" = "$sha"
echo "Verified installed APK SHA256 $sha"
adb shell dumpsys package com.pn.web |grep -E 'versionCode=|versionName=|primaryCpuAbi=|secondaryCpuAbi=|targetSdk=|android.permission.(ACCESS_(FINE|COARSE)_LOCATION|READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE): granted='
date -u +%FT%TZ
adb shell am start -W -n com.pn.web/com.crazyhornets.MyHokage.MyHokageActivity &
pid=$!
for n in 01 02 03 04 05 06 07 08;do
 sleep 1
 date -u +%FT%TZ
 adb exec-out screencap -p > "work/s$n.png"
done
wait "$pid"
