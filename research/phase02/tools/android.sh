#!/usr/bin/env bash
# Standalone debug build, one disposable local signing identity per run.
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:-$HOME/android-sdk}"
bt="$sdk/build-tools/36.1.0"
jar="$sdk/platforms/android-36/android.jar"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp"/{classes,dex,files}
cp -r prototypes/{web,assets} "$tmp/files/"
javac --release 11 -classpath "$jar" -d "$tmp/classes" prototypes/android/BattleLab.java
"$bt/d8" --min-api 26 --lib "$jar" --output "$tmp/dex" "$tmp"/classes/local/nv/phase02/*.class
"$bt/aapt" package -f -M prototypes/android/AndroidManifest.xml -I "$jar" -A "$tmp/files" -F "$tmp/base.apk"
(cd "$tmp/dex" && zip -q "$tmp/base.apk" classes.dex)
"$bt/zipalign" -f 4 "$tmp/base.apk" "$tmp/align.apk"
keytool -genkeypair -keystore "$tmp/demo.p12" -alias demo -keyalg RSA -keysize 2048 -validity 60 -storepass testing -dname 'CN=Phase02 Test' >/dev/null
out=BattleLab-debug.apk
"$bt/apksigner" sign --ks "$tmp/demo.p12" --ks-pass pass:testing --v4-signing-enabled false --out "$out" "$tmp/align.apk"
"$bt/apksigner" verify --verbose "$out"
"$bt/aapt" dump permissions "$out"
sha256sum "$out" > "$out.sha256"
cat "$out.sha256"
