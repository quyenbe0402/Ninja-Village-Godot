#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:-$HOME/android-sdk}"
bt="$sdk/build-tools/36.1.0"
jar="$sdk/platforms/android-36/android.jar"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp"/{classes,dex,files}
cp -r app/* "$tmp/files/"
javac --release 11 -classpath "$jar" -d "$tmp/classes" android/BattleLab.java
"$bt/d8" --min-api 26 --lib "$jar" --output "$tmp/dex" "$tmp"/classes/local/nv/phase03/*.class
"$bt/aapt" package -f -M android/AndroidManifest.xml -I "$jar" -A "$tmp/files" -F "$tmp/base.apk"
(cd "$tmp/dex" && zip -q "$tmp/base.apk" classes.dex)
"$bt/zipalign" -f 4 "$tmp/base.apk" "$tmp/align.apk"
key="$HOME/.android/battlelab-debug.p12"
if [ ! -f "$key" ]; then
    mkdir -p "$HOME/.android"
    (umask 077
     keytool -genkeypair -keystore "$key" -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 3650 -storepass android -dname 'CN=BattleLab Debug')
fi
out=BattleLab-Phase03.1-debug.apk
"$bt/apksigner" sign --ks "$key" --ks-pass pass:android --v4-signing-enabled false --out "$out" "$tmp/align.apk"
"$bt/apksigner" verify --verbose --print-certs "$out"
"$bt/aapt" dump permissions "$out"
sha256sum "$out" > "$out.sha256"
cat "$out.sha256"
