# UNUSED_CODE_REPORT — Mã không dùng bởi runtime hiện tại

Phân loại dựa trên phân tích đường dẫn/import và trạng thái phase. Runtime hiện tại = `research/phase03-c81/godot/`; reference engine = `research/phase03-c81/engine/`.

## 1. Đang dùng bởi runtime hiện tại (không phải unused)

- Toàn bộ `research/phase03-c81/godot/scripts/**` (35 file `.gd` gồm 12 engine, 8 UI, 4 core, tests/tools).
- Toàn bộ `research/phase03-c81/godot/data/*.json`, `fixtures/*.json`, `project.godot`, `scenes/main.tscn`, `tests/*`.
- `research/phase03-c81/engine/*.mjs` (11 file) — dùng làm reference và cho test harness; không được Godot import trực tiếp (đây là chủ đích).
- `research/phase03-c81/scripts/compare_differential.mjs`, `gen_differential_fixtures.mjs` — dùng cho kiểm thử; các script audit/phase02_* là tooling nghiên cứu.

## 2. Legacy nhưng vẫn chạy được (không phải runtime hiện tại)

| Thư mục | File | Ghi chú |
|---|---|---|
| `03-godot/scripts/` | `main.gd`, `village.gd`, `bag.gd`, `squad.gd`, `battle.gd`, `ui_kit.gd`, `egret_atlas.gd` | Nhánh remake Ninja Coming 1.0.6; APK legacy `build/ninja-village-1.0.6.apk`; không được BattleLab import |
| `tools/` | `extract_assets.py`, `gen_layout.py` | Pipeline sinh asset/layout cho 03-godot; không chạy bởi BattleLab |

## 3. Archived / không phải runtime hiện tại (giữ làm bằng chứng)

- `research/phase01/**` — script replay/animation/video, không runtime.
- `research/phase02/**` — prototype `prototypes/main.gd`, tools bake/combat/video, test player.js; không nối runtime.
- `research/phase03/**` — engine TS + app HTML + Android wrapper; thay bởi phase03.1 rồi phase03-c81.
- `research/phase03.1/**` — engine TS + app + tests (319 test vẫn chạy được nhưng không phải runtime).
- `research/phase03-android/**` — APK/check runtime cũ.
- `research/phase04/**` — `profile.mjs`, `tests/reference-A.mjs`; prototype persistence, dừng, không nối runtime.
- `research/skill-effect-recovery-01/**` — engine JS đầu tiên; thay bởi `-02`.
- `research/skill-effect-recovery-02/**` — engine JS 02.2 + 86 test; tiền thân trực tiếp của phase03-c81; giữ làm bằng chứng và regression.
- `research/live-server/**`, `live-server-02/**`, `live-server-02-verified/**` — script phân tích config/network offline; không runtime.
- `research/gameplay-reference/**`, `gameplay-runtime/**` — tool trích video/profile; `profile.mjs`/`gameplay_reference.py`; không runtime.
- `research/collection/**` — `count.py`, `grid.py`, `nav.py`, `pack.py`, `pages.py` + recovery02 scripts; không runtime.
- `research/android-client-check/**` — `device.py`, `open-game.sh`; kiểm tra client Android, không runtime.
- `research/tools/**` — 21 file Java/JS/Python helper cho dịch ngược/kiểm kê (`Phase.java`, `Refine.java`, `Tails.java`, `bounds.sh`, `all/Phase.java`, `index.py`, `inventory.py`…); không runtime.
- `research/phase03-c81/scripts/ghidra/*` — `DecompileList.java`, `PhaseC.java`, `PhaseC2.java`; chỉ dùng tạo bằng chứng pseudo-C, không runtime.

## 4. Thư mục bằng chứng / third-party (không tính source dự án, không runtime)

- `research/decompiled/` (144 `.c`), `research/evidence/` (26 MB), `research/work/` (628 MB APK/Ghidra DB), `research/collection/work/` (thư viện Python + ảnh), `research/gameplay-runtime/work` + `evidence` (video `.h264`), `research/gameplay-reference/work`, `research/skill-effect-recovery-0x/work`, `research/phase0x/work` + `evidence` (frame/ảnh/log).
- `00-nguon/` (APK + video gốc), `01-boc-tach/`, `02-du-lieu/`, `03-godot/egret/`, `03-godot/build/`.
- Các file ZIP review/APK trong `research/**` và `Bản tải về/` ngoài dự án.

## 5. Nhận xét

- Phần lớn code không dùng là **cố ý lưu trữ theo yêu cầu dự án** ("Do not delete or modify existing implementations"); không nên xoá.
- Nếu cần giảm repo, có thể chuyển bằng chứng nặng sang release asset/storage ngoài, nhưng vẫn giữ source + báo cáo + test của mọi phase.
- Không phát hiện module active nào bị "mồ côi" trong runtime phase03-c81 (các script trong `scripts/` đều có tests hoặc được nêu trong báo cáo).
