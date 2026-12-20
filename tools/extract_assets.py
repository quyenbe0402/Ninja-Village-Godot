#!/usr/bin/env python3
"""Bóc asset Egret 1.0.6 từ APK ra cây tên thật.

Nguồn:
  01-boc-tach/assets/egret-game/resource/<2>/<hash>_<size>.<ext bị cắt 1 ký tự>
  01-boc-tach/assets/egret-game/code/all.manifes   (đường dẫn thật -> {v: hash, s: size})

Đích:
  02-du-lieu/resource/<đường dẫn thật>       (assets/..., json/..., custom_skins/...)
  02-du-lieu/code/{main.min.j,libs,manifest.jso,all.manifes}

Dùng: python3 tools/extract_assets.py [--force]
"""
import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_RES = ROOT / "01-boc-tach/assets/egret-game/resource"
SRC_CODE = ROOT / "01-boc-tach/assets/egret-game/code"
OUT = ROOT / "02-du-lieu"
FORCE = "--force" in sys.argv

mapping = json.loads((SRC_CODE / "all.manifes").read_text(encoding="utf-8"))
print(f"manifest: {len(mapping)} mục")

# 1) đánh index file nguồn theo "<hash>_<size>."
index = {}
for p in SRC_RES.glob("*/*"):
    stem = p.name.split(".")[0]
    index[stem] = p
print(f"nguồn: {len(index)} file")

res_out = OUT / "resource"
copied = missing = 0
for real_path, meta in mapping.items():
    key = f"{meta['v']}_{meta['s']}"
    src = index.get(key)
    if src is None:
        missing += 1
        continue
    dst = res_out / real_path.removeprefix("resource/")
    if dst.exists() and not FORCE:
        copied += 1
        continue
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)
    copied += 1
print(f"copy: {copied}  thiếu: {missing}")

# 2) code
code_out = OUT / "code"
code_out.mkdir(parents=True, exist_ok=True)
for name in ("main.min.j", "manifest.jso", "all.manifes"):
    shutil.copy2(SRC_CODE / name, code_out / name)
lib_dst = code_out / "libs"
if lib_dst.exists():
    shutil.rmtree(lib_dst)
shutil.copytree(SRC_CODE / "libs", lib_dst)
print("code -> 02-du-lieu/code")

# 3) thống kê các bảng/atlas hay dùng
for sub in ("json", "assets/Image/ui", "assets/Image/ninjia", "custom_skins"):
    d = res_out / sub
    n = len(list(d.glob("*"))) if d.exists() else 0
    print(f"  {sub}: {n} file")
