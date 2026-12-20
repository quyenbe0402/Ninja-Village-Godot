#!/bin/bash
export PATH="$HOME/android-sdk/build-tools/36.1.0:$PATH"
for t in python3 readelf nm objdump c++filt ffmpeg ffprobe node java javac aapt dexdump apksigner jadx;do command -v "$t" || echo "$t missing on PATH";done
python3 --version
readelf --version|head -1
node --version
node --expose-internals -p "require('internal/deps/acorn/acorn/dist/acorn').version"
java -version
grep '^application.version' /opt/ghidra/Ghidra/application.properties
~/.local/share/rea/pwntools-venv/bin/python -c 'import capstone,elftools; print("capstone",capstone.__version__,"elftools",elftools.__version__)'
rea --version
getent hosts github.com || echo 'DNS github.com unavailable'
