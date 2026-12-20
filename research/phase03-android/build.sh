#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:-$HOME/android-sdk}"
bt="$sdk/build-tools/36.1.0"
jar="$sdk/platforms/android-36/android.jar"
key="$HOME/.android/battlelab-debug.p12"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp"/{classes,dex}
javac --release 11 -classpath "$jar" -d "$tmp/classes" BattleCheck.java
"$bt/d8" --min-api 26 --lib "$jar" --output "$tmp/dex" "$tmp"/classes/local/nv/phase03/test/*.class
"$bt/aapt" package -f -M AndroidManifest.xml -I "$jar" -A assets -F "$tmp/test.apk"
(cd "$tmp/dex" && zip -q "$tmp/test.apk" classes.dex)
"$bt/zipalign" -f 4 "$tmp/test.apk" "$tmp/align.apk"
"$bt/apksigner" sign --ks "$key" --ks-pass pass:android --v4-signing-enabled false --out "$tmp/check.apk" "$tmp/align.apk"
cert() {
    "$bt/apksigner" verify --print-certs "$1" | awk '/Signer #1 certificate SHA-256 digest:/ {print $NF}'
}
expected=$(cert ../phase03/BattleLab-Phase03-debug.apk)
[[ -n "$expected" && "$(cert "$tmp/check.apk")" == "$expected" ]]
mv "$tmp/check.apk" BattleCheck.apk
sha256sum BattleCheck.apk > BattleCheck.apk.sha256
cat BattleCheck.apk.sha256
