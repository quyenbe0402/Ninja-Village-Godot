#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
find raw evidence tools -type f -print0 > /dev/null
{ find raw evidence tools -type f -print0; printf '%s\0' *.md RECOVERED_DATA_INVENTORY.json; } | LC_ALL=C sort -z | xargs -0 sha256sum > MANIFEST.sha256
sha256sum --quiet -c MANIFEST.sha256
python3 - <<'PY'
import zipfile,pathlib
p=pathlib.Path
out='Live-Server-Research-review.zip'
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
 for f in ['MANIFEST.sha256']+[x[66:] for x in p('MANIFEST.sha256').read_text().splitlines()]:
  z.write(f,'research/live-server/'+f)
with zipfile.ZipFile(out) as z:assert not z.testzip()
PY
sha256sum Live-Server-Research-review.zip > Live-Server-Research-review.zip.sha256
sha256sum -c Live-Server-Research-review.zip.sha256
