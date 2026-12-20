#!/usr/bin/env bash
set -euo pipefail
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
gjs tools/render.js "$d" > evidence/render.log
ffmpeg -loglevel error -y -framerate 24 -i "$d/%05d.png" -c:v libx264 -crf 20 -pix_fmt yuv420p -movflags +faststart evidence/preview.mp4
cat evidence/render.log
