#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
export JAVA_HOME=/usr/lib/jvm/java-25-openjdk-amd64
/opt/ghidra/support/analyzeHeadless "$PWD/work/ghidra" AllTargets -process libgame.so -noanalysis -scriptPath "$PWD/tools/tails" -postScript Tails.java "$PWD" -max-cpu 4 >evidence/tails.log 2>&1
