#!/usr/bin/env python3
"""Build MANIFEST.sha256 and SKILL_EFFECT_RECOVERY_02.2-review.zip for Phase 02.2 deliverable."""
import hashlib, json, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZIP_NAME = 'SKILL_EFFECT_RECOVERY_02.2-review.zip'
SHA_NAME = ZIP_NAME + '.sha256'
EXCLUDE = {
    ZIP_NAME, SHA_NAME, 'MANIFEST.sha256',
    # Earlier review packages are kept on disk but are not nested in the 02.2 package.
    'SKILL_EFFECT_RECOVERY_02-review.zip', 'SKILL_EFFECT_RECOVERY_02-review.zip.sha256',
    'SKILL_EFFECT_RECOVERY_02.1-review.zip', 'SKILL_EFFECT_RECOVERY_02.1-review.zip.sha256',
    # Self-referential logs written after packaging.
    'logs/manifest_check_02_2.txt', 'logs/clean_extract_tests_02_2.txt',
}

def sha256(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()

def rel_files():
    out = []
    for p in sorted(ROOT.rglob('*')):
        if not p.is_file():
            continue
        r = p.relative_to(ROOT).as_posix()
        if r.startswith('work/') or r in EXCLUDE:
            continue
        if '__pycache__' in r or r.endswith('.pyc'):
            continue
        if r.lower().endswith(('.apk', '.mp4', '.so')):
            continue
        out.append((r, p))
    return out

files = rel_files()
manifest_lines = []
for r, p in files:
    manifest_lines.append(f"{sha256(p)}  {r}")
(ROOT / 'MANIFEST.sha256').write_text('\n'.join(manifest_lines) + '\n', encoding='utf-8')

zip_path = ROOT / ZIP_NAME
if zip_path.exists():
    zip_path.unlink()
with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for r, p in files:
        z.write(p, r)
    z.write(ROOT / 'MANIFEST.sha256', 'MANIFEST.sha256')
zip_sha = sha256(zip_path)
(ROOT / SHA_NAME).write_text(f"{zip_sha}  {ZIP_NAME}\n", encoding='utf-8')
print(json.dumps({'zip': str(zip_path), 'zipSha256': zip_sha, 'zipSize': zip_path.stat().st_size, 'manifestEntries': len(manifest_lines), 'manifestWithSelf': len(manifest_lines) + 1}, ensure_ascii=False))
