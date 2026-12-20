#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
export JAVA_HOME=/usr/lib/jvm/java-25-openjdk-amd64
/opt/ghidra/support/analyzeHeadless "$PWD/work/ghidra" AllTargets -import "$PWD/work/B/lib/arm64-v8a/libgame.so" -overwrite -noanalysis -scriptPath "$PWD/tools/all" -postScript Phase.java "$PWD" -max-cpu 4 >evidence/ghidra-all.log 2>&1
