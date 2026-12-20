#!/usr/bin/env python3
"""Sinh layout JSON cho Godot từ EXML đã biên dịch trong APK.

Nguồn: 02-du-lieu/resource/default.thm.json  (220 skin, XML gốc còn nguyên)
Đích : 03-godot/data/layout_home.json    (HomeUISkin: thanh tab + thanh trên cùng)
       03-godot/data/layout_village.json (VillageAreaSkin: nền, top bar, roster)

Mỗi phần tử: id/name, rect tuyệt đối trong design space 720x1280 (đã nhân scale
của cha), source ảnh, text + màu + size nếu là Label.

Dùng: python3 tools/gen_layout.py
"""
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
THEME = ROOT / "02-du-lieu/resource/default.thm.json"
OUT = ROOT / "03-godot/data"

NS = {"e": "http://ns.egret.com/eui"}
SKINS = {
    "HomeUISkin": "layout_home.json",
    "VillageAreaSkin": "layout_village.json",
}
ALL_DIR = ROOT / "03-godot/data/skins"


def num(value, default=0.0):
    if value is None:
        return default
    value = str(value).strip()
    if value.endswith("%"):
        return default
    try:
        return float(value)
    except ValueError:
        return default


def color(value):
    if not value:
        return None
    value = value.strip()
    if value.startswith("0x"):
        v = int(value, 16)
    elif value.startswith("#"):
        v = int(value[1:], 16)
    else:
        return None
    return [(v >> 16) & 0xFF, (v >> 8) & 0xFF, v & 0xFF]


def walk(node, ox, oy, sx, sy, out, depth=0, skin_h=1280.0):
    for child in node:
        tag = child.tag.split("}")[-1]
        if tag == "Skin":          # skin lồng nhau (trạng thái nút) — bỏ qua
            continue
        if tag == "layout":
            continue

        x = num(child.get("x"))
        y = num(child.get("y"))
        w = num(child.get("width"))
        h = num(child.get("height"))
        csx = num(child.get("scaleX"), 1.0) or 1.0
        csy = num(child.get("scaleY"), 1.0) or 1.0

        ax = ox + x * sx
        ay = oy + y * sy
        aw = w * sx * csx
        ah = h * sy * csy

        # neo phải/giữa/dưới theo skin gốc (720x1280 hoặc 720x1166)
        # left=0 + right=0 => giãn hết bề ngang
        if child.get("left") is not None and child.get("right") is not None and not w:
            w = 720 - num(child.get("left")) - num(child.get("right"))
            aw = w * sx * csx
            ax = ox + num(child.get("left")) * sx
        if child.get("right") is not None and w:
            aw = w * sx * csx
            ax = 720 - num(child.get("right")) * sx - aw
        if child.get("horizontalCenter") is not None and w:
            aw = w * sx * csx
            ax = 360 + num(child.get("horizontalCenter")) * sx - aw / 2
        if child.get("bottom") is not None and h:
            ah = h * sy * csy
            ay = skin_h - num(child.get("bottom")) * sy - ah
        if child.get("verticalCenter") is not None and h:
            ah = h * sy * csy
            ay = skin_h / 2 + num(child.get("verticalCenter")) * sy - ah / 2

        entry = {
            "tag": tag,
            "id": child.get("id") or "",
            "source": child.get("source") or "",
            "rect": [round(ax, 2), round(ay, 2), round(aw, 2), round(ah, 2)],
        }
        text = child.get("text")
        if text:
            entry["text"] = text
            entry["size"] = num(child.get("size"), 20)
            c = color(child.get("textColor"))
            if c:
                entry["color"] = c
            if child.get("stroke"):
                entry["stroke"] = num(child.get("stroke"))
        # nút có skin lồng: lấy source của Image bên trong
        if not entry["source"]:
            inner = child.find(".//e:Image", NS)
            if inner is not None and inner.get("source"):
                entry["source"] = inner.get("source")
                for state in ("down", "disabledAndSelected"):
                    v = inner.get(f"source.{state}")
                    if v:
                        entry[f"source_{state}"] = v
        # source của trạng thái down/selected (dùng cho nút tab)
        for state in ("down", "disabledAndSelected"):
            v = child.get(f"source.{state}")
            if v:
                entry[f"source_{state}"] = v
        out.append(entry)

        if tag in ("Group", "Skin", "Scroller", "List", "Panel"):
            walk(child, ax, ay, sx * csx, sy * csy, out, depth + 1, skin_h)


def main():
    theme = json.loads(THEME.read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    ALL_DIR.mkdir(parents=True, exist_ok=True)
    exported = 0
    for exml in theme["exmls"]:
        path = exml["path"]
        name = Path(path).stem
        # xuất TẤT CẢ skin để các màn khác dựng được bằng dữ liệu
        root_all = ET.fromstring(exml["content"])
        out_all = []
        walk(root_all, 0, 0, 1, 1, out_all, 0, num(root_all.get("height"), 1280.0))
        (ALL_DIR / f"{name}.json").write_text(
            json.dumps({"skin": name, "elements": out_all}, ensure_ascii=False), encoding="utf-8")
        exported += 1
        if name not in SKINS:
            continue
        root = ET.fromstring(exml["content"])
        out = []
        skin_h = num(root.get("height"), 1280.0)
        walk(root, 0, 0, 1, 1, out, 0, skin_h)
        dst = OUT / SKINS[name]
        dst.write_text(json.dumps({"skin": name, "elements": out}, ensure_ascii=False, indent=1),
                       encoding="utf-8")
        print(f"{name}: {len(out)} phần tử -> {dst.relative_to(ROOT)}")
    print(f"xuất toàn bộ: {exported} skin -> {ALL_DIR.relative_to(ROOT)}/")


if __name__ == "__main__":
    main()
