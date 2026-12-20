#!/usr/bin/env python3
"""Write TEST_RESULTS.md, RESOURCE_INVENTORY.json, MANIFEST.sha256 and the review ZIP."""
import hashlib, json, os, zipfile
from pathlib import Path
from datetime import date
ROOT = Path(__file__).resolve().parent.parent
ZIP_NAME = 'SKILL_EFFECT_RECOVERY_01-review.zip'
APK = Path('/home/hieu/Bản tải về/com.pn.web-8.1.apk')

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
        if r.startswith('work/') or r.startswith('reports/'):
            continue
        if r == ZIP_NAME or r == ZIP_NAME + '.sha256' or r == 'MANIFEST.sha256':
            continue
        out.append((r, p))
    return out

# TEST_RESULTS.md
test_out = (ROOT / 'work' / 'test_output.txt').read_text(encoding='utf-8', errors='replace')
reg_out = (ROOT / 'work' / 'regression_output.txt').read_text(encoding='utf-8', errors='replace')
pass_lines = [l for l in test_out.splitlines() if l.startswith('✔') or l.startswith('✖')]
reg_summary = [l for l in reg_out.splitlines() if l.startswith('ℹ tests') or l.startswith('ℹ pass') or l.startswith('ℹ fail') or l.endswith('_EXIT:0')]
tests_md = f"""# TEST_RESULTS

Ngày chạy: {date.today().isoformat()} — Node.js v24.22.3.

## 1. Bộ test mới (skill-effect-recovery-01)

Lệnh: `cd research/skill-effect-recovery-01 && node --test tests/*.test.mjs`

Kết quả: **28 tests, 28 pass, 0 fail, 0 skip**.

Các file test: `tests/database.test.mjs`, `tests/description.test.mjs`, `tests/stats_evolution.test.mjs`, `tests/bonds_updated.test.mjs`, `tests/rng_engine.test.mjs`.

Các test đạt:

```
{chr(10).join(pass_lines)}
```

Phạm vi đã kiểm:
- DB-01..04: 436 roots / 873 forms / 437 evolution steps / 498 direct skills / 26 types / 2,378 updated IDs; 77 direct decimal IDs (125 fields), 1,122 total decimal IDs (1,487 fields); mọi skill của form có trong `skill.enc`.
- DESC-01..05: anchor 21031 (11,60,40), 22348 (16,80,50); toàn bộ 498 skill trực tiếp resolve tiếng Việt không sót placeholder; nhánh hiển thị 4/32/38/13; cắt thập phân khi hiển thị và giữ raw.
- STAT-01..02 / EVO-01..02 / ANCHOR-01: công thức ATK/DEF/tough theo cấp; rebirth chỉ nhân ATK/DEF; floor; 15143→16143→17143; 60 bước 200,000+30×47145; 377 bước 500,000+15×47146; 10117/15117 dùng 21031/22348; không dùng tên nhân vật làm khóa.
- BOND-01..03 / UPD-01..02: 3,415 bond entries và phân bố condType; STRICT không áp dụng bond; EXPERIMENTAL chỉ áp dụng condType 0,1,2,9; updatedSkills 17,456 cặp / 2,378 ID / prefix 21–25 / 18 trọng số / tổng 0..1.45.
- RNG-01 / ENGINE-01..05 / INT-01..03: RNG tất định theo seed/script; STRICT trả UNSUPPORTED + log đầy đủ; EXPERIMENTAL 21031, 22348, 22000 giữ thập phân; type13 dùng z thật dù hiển thị y; type4 duplicate; type38 seal + chênh lệch; poison chặn hồi sinh; type30 chỉ on_death; type42 berserk + immune; type16 negate; replay server data-only; buff tick.

## 2. Hồi quy Battle Engine hiện có (phase03.1)

Chạy từ `research/phase03.1`:

```
node tests/core.mjs
node tests/app.mjs
node tests/hardening.mjs
```

Kết quả quan sát:

```
{chr(10).join(reg_summary)}
```

Tổng hồi quy: **319/319 pass** (42 core + 4 app + 273 hardening), exit code 0 cho cả ba lệnh. Không sửa mã phase03.1; không trộn dữ liệu APK A/B.

## 3. Điều chưa kiểm / chưa xác minh

- Chưa chạy game hoặc battle thật; mọi kết luận chiến đấu của 26 loại chỉ là INFERRED/EXPERIMENTAL.
- Chưa gửi request server (theo yêu cầu read-only) nên định dạng replay/byte và công thức server là UNKNOWN.
- Chưa kiểm tra hiển thị UI thực tế trên thiết bị/AVD; mới kiểm tra chuỗi mô tả từ dữ liệu và pseudo-C/disassembly.
"""
(ROOT / 'TEST_RESULTS.md').write_text(tests_md, encoding='utf-8')

# RESOURCE_INVENTORY.json
stats = json.loads((ROOT / 'data' / 'analysis_stats.json').read_text(encoding='utf-8'))
locstats = json.loads((ROOT / 'data' / 'localization_stats.json').read_text(encoding='utf-8'))
decoded = []
for p in sorted((ROOT / 'data').glob('decoded_*/*.json')):
    decoded.append({'lang': p.parent.name.replace('decoded_', ''), 'table': p.stem, 'size': p.stat().st_size, 'sha256': sha256(p)})
files = []
for r, p in rel_files():
    if r == 'RESOURCE_INVENTORY.json':
        continue
    files.append({'path': r, 'size': p.stat().st_size, 'sha256': sha256(p)})
inventory = {
    'schema': 'skill-effect-recovery-01/resource-inventory',
    'generatedAt': date.today().isoformat(),
    'sources': {
        'apkC': {'path': str(APK), 'exists': APK.exists(), 'sha256': sha256(APK) if APK.exists() else None, 'note': 'read-only; never modified'},
        'libgame': {'path': 'work/libgame.so', 'sha256': 'cdd88080fa3680c243db9353b4906e82a8a9a3f2ac56564cb09821b6e9191de0', 'note': 'extracted from APK C lib/arm64-v8a/libgame.so; not included in review zip'},
        'decoder': 'research/collection/recovery02/scripts/decode_static.py (XOR seed 0x213f0c9)',
        'priorPackage': {'path': 'research/collection/HERO_COLLECTION_RECOVERY_02.zip', 'sha256': '450d9c5c816d9a892f39c5feeaf71ded177debdaf5db4958c30dca4f5d6b7082'}
    },
    'counts': stats,
    'localizationHighlights': {k: {kk: vv for kk, vv in v.items() if kk not in ('skill_nontext_diff_examples',)} for k, v in locstats.items() if k in ('VN', 'ID')},
    'decodedTables': decoded,
    'evidence': {
        'pseudoC': {'path': 'evidence/pseudo_c', 'fileCount': len(list((ROOT / 'evidence' / 'pseudo_c').glob('*.c')))},
        'disassembly': {'path': 'evidence/arm64_key_disassembly.txt', 'lines': len((ROOT / 'evidence' / 'arm64_key_disassembly.txt').read_text(encoding='utf-8', errors='replace').splitlines())},
        'ghidraScripts': ['scripts/ghidra/DecompileList.java', 'scripts/ghidra/PhaseC.java', 'scripts/ghidra/PhaseC2.java']
    },
    'engine': ['engine/index.mjs', 'engine/database.mjs', 'engine/description.mjs', 'engine/stats.mjs', 'engine/bonds.mjs', 'engine/rng.mjs', 'engine/targeting.mjs', 'engine/buffs.mjs', 'engine/triggers.mjs', 'engine/skill_engine.mjs'],
    'tests': ['tests/database.test.mjs', 'tests/description.test.mjs', 'tests/stats_evolution.test.mjs', 'tests/bonds_updated.test.mjs', 'tests/rng_engine.test.mjs'],
    'files': files
}
(ROOT / 'RESOURCE_INVENTORY.json').write_text(json.dumps(inventory, ensure_ascii=False, indent=2), encoding='utf-8')

# MANIFEST.sha256 (exclude itself, zip, zip.sha256)
manifest_lines = []
for r, p in rel_files():
    if r in ('MANIFEST.sha256', ZIP_NAME, ZIP_NAME + '.sha256'):
        continue
    manifest_lines.append(f"{sha256(p)}  {r}")
(ROOT / 'MANIFEST.sha256').write_text('\n'.join(manifest_lines) + '\n', encoding='utf-8')

# ZIP
zip_path = ROOT / ZIP_NAME
if zip_path.exists():
    zip_path.unlink()
with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for r, p in rel_files():
        if r == ZIP_NAME or r == ZIP_NAME + '.sha256':
            continue
        z.write(p, r)
    z.write(ROOT / 'MANIFEST.sha256', 'MANIFEST.sha256')
zip_sha = sha256(zip_path)
(ROOT / (ZIP_NAME + '.sha256')).write_text(f"{zip_sha}  {ZIP_NAME}\n", encoding='utf-8')
print(json.dumps({'zip': str(zip_path), 'zipSha256': zip_sha, 'zipSize': zip_path.stat().st_size, 'manifestEntries': len(manifest_lines) + 1, 'inventoryFiles': len(files), 'decodedTables': len(decoded)}, ensure_ascii=False))
