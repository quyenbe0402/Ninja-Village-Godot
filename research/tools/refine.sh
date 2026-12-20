#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
export JAVA_HOME=/usr/lib/jvm/java-25-openjdk-amd64
/opt/ghidra/support/analyzeHeadless "$PWD/work/ghidra" Focus -import "$PWD/work/B/lib/arm64-v8a/libgame.so" -overwrite -noanalysis -scriptPath "$PWD/tools/refine" -postScript Refine.java "$PWD" -max-cpu 4 >evidence/refine.log 2>&1
