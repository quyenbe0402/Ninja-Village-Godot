#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage"/{android,tools}
cp -r ../phase03/app "$stage/"
cp ../phase03/tools/android.sh "$stage/tools/"
cp runtime/BattleLab.java runtime/AndroidManifest.xml "$stage/android/"
cp runtime/ui.js "$stage/app/"
bash "$stage/tools/android.sh"
mv "$stage/BattleLab-Phase03-debug.apk" BattleLab-0.3.1-debug.apk
sha256sum BattleLab-0.3.1-debug.apk > BattleLab-0.3.1-debug.apk.sha256
cat BattleLab-0.3.1-debug.apk.sha256
