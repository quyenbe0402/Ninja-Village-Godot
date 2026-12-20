set -e
echo no | avdmanager create avd -n NinjaC81_ARM -k 'system-images;android-30;google_apis;x86_64' -d pixel_4
sed -i -E 's/^hw.lcd.width *=.*/hw.lcd.width=720/;s/^hw.lcd.height *=.*/hw.lcd.height=1520/;s/^hw.lcd.density *=.*/hw.lcd.density=320/' ~/.android/avd/NinjaC81_ARM.avd/config.ini
exec emulator -avd NinjaC81_ARM -port 5580 -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader -memory 3072 -cores 2 -camera-back none -camera-front none > work/avd11-log 2>&1
