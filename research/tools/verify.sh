#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
export PATH="$HOME/android-sdk/build-tools/36.1.0:$PATH"
for tag in A B; do
 if [[ $tag = A ]];then apk=(../00-nguon/Ninja*.apk);else apk=(../00-nguon/com*.apk);fi
 aapt dump badging "${apk[0]}" > evidence/$tag-badging.txt
 apksigner verify --verbose --print-certs "${apk[0]}" >evidence/$tag-signature.txt 2>&1 || echo "signature verification failed: $tag"
 for dex in work/$tag/classes*.dex; do dexdump -f "$dex" | grep -E '^Class descriptor|Class descriptor  |^DEX file header|^class_defs_size|^method_ids_size' >evidence/$tag-$(basename "$dex").txt; done
 for abi in arm64-v8a armeabi-v7a; do
  so=work/$tag/lib/$abi/libgame.so
  if [[ -f $so ]];then
   readelf -WhSld "$so" >evidence/$abi-elf.txt
   readelf -Ws "$so" >evidence/$abi-raw.txt
   c++filt <evidence/$abi-raw.txt >evidence/$abi-symbols.txt
  fi
 done
done
