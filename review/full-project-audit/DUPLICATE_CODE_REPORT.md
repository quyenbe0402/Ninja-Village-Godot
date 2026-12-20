# DUPLICATE_CODE_REPORT — Mã trùng lặp / nhiều phiên bản

Mục tiêu: chỉ ra các cặp/triplet triển khai cùng chức năng để reviewer biết đâu là bản active, đâu là bản lịch sử. **Không xoá** bất kỳ bản nào.

## 1. Engine chiến đấu — 4 nhóm triển khai song song

| Chức năng | Bản 1 | Bản 2 | Bản 3 | Bản active |
|---|---|---|---|---|
| Battle simulator JS | `research/skill-effect-recovery-01/engine/battle_sim.mjs`? (không có trong 01; 01 có skill_engine) | `research/skill-effect-recovery-02/engine/battle_sim.mjs` (628 dòng) | `research/phase03-c81/engine/battle_sim.mjs` (628 dòng) | `phase03-c81/engine` — active reference; bản 02.2 giống sau patch round-start |
| Battle simulator GDScript | — | — | `research/phase03-c81/godot/scripts/engine/battle_sim.gd` (813 dòng) | Có — runtime |
| Skill engine JS | `skill-effect-recovery-01/engine/skill_engine.mjs` | `skill-effect-recovery-02/engine/skill_engine.mjs` | `phase03-c81/engine/skill_engine.mjs` (395 dòng) | `phase03-c81` |
| Skill engine GDScript | — | — | `phase03-c81/godot/scripts/engine/skill_engine.gd` (529 dòng) | Có — runtime |
| Engine TypeScript | `research/phase03/src/{core,rules,stats}.ts` | `research/phase03.1/src/{core,rules,stats,definitions}.ts` | — | Không (archived) |

- Engine 01/02/phase03-c81 JS gần như là chuỗi tiến hoá; 02.2 và phase03-c81 có `battle_sim.mjs` cùng 628 dòng (khác patch nhỏ `round-start-local.patch`).
- GDScript là port 1:1 của JS phase03-c81; trùng lặp có chủ đích để runtime không phụ thuộc Node và để differential test.

## 2. UI / app trùng lặp

| Chức năng | Bản cũ | Bản mới | Ghi chú |
|---|---|---|---|
| UI trận/làng/túi/đội hình | `03-godot/scripts/{main,village,bag,squad,battle,ui_kit,egret_atlas}.gd` | `research/phase03-c81/godot/scripts/ui/*.gd` + `main.gd` | Hai sản phẩm khác nhau: 03-godot là remake v1.0.6 theo video; phase03-c81 là BattleLab 7 màn |
| Web app battle | `research/phase03/app/*` | `research/phase03.1/app/*` | Hai bản gần giống (core.js/adapter.js/ui.js/stage.js) |
| Android wrapper | `research/phase03/android/BattleLab.java` | `research/phase03.1/android/BattleLab.java`, `research/phase03-android/runtime/BattleLab.java` | Các bản wrapper WebView khác nhau |

## 3. Dữ liệu / catalog trùng lặp

| File | Bản sao | Kích thước | Ghi chú |
|---|---|---|---|
| `SKILL_DATABASE_C81.json` | `research/phase03-c81/` ↔ `research/phase03-c81/godot/data/` | 2.79 MB mỗi bản | Bản trong `godot/data` là copy cần cho runtime; nên sync từ một nguồn |
| `SKILL_PARAMETER_MAPPING.json` | `research/phase03-c81/` ↔ `godot/data/` | 184 KB mỗi bản | Như trên |
| `BOND_DATA.json` | `research/phase03-c81/` ↔ `godot/data/` | 273 KB mỗi bản | Như trên |
| `catalog.json` | `research/phase03/src/` ↔ `research/phase03.1/src/` | 1.15 MB mỗi bản | Hai bản giống nhau về kích thước |
| `data/decoded_*` | `skill-effect-recovery-01`? (không có decoded) / `-02/data/decoded_{EN,VN,ID}` | ~ | Chỉ `-02` có bản giải mã đầy đủ |
| Các file kết quả audit | `skill-effect-recovery-02/*.json` và `phase03-c81/*.json` | 2.7 MB/1.8 MB | 02.2 là nguồn sinh, phase03-c81 copy/regenerate cùng schema |

## 4. Script / tool trùng lặp

- `package.py` xuất hiện ở `research/phase01/tools`, `phase02/tools`, `phase03/tools`, `phase03.1/tools`, `skill-effect-recovery-01/scripts`, `skill-effect-recovery-02/scripts`, `phase03-c81/scripts/package*.py` — mỗi phase có bản đóng gói riêng.
- `render.js`, `run.mjs`, `check_pages.py`, `import_a.py`, `build.mjs` có ở cả `phase03/tools` và `phase03.1/tools`.
- `verify.py` / `test_phase*.py` / `compare.py` / `video.py` lặp giữa các phase.
- `research/live-server/tools`, `live-server-02/tools`, `live-server-02-verified/tools` có bộ script gần trùng (check_client, compare, inspect_config, test_local, verify_capture).
- `research/phase03-c81/scripts/phase02_*` kế thừa script recovery 02; `phase02_1_stress.mjs` / `phase02_2_stress.mjs` / `phase03_expanded_stress.mjs` cùng khung stress.

## 5. Bằng chứng / giải dịch trùng lặp

- `research/decompiled/*.c` (144 file) và `research/skill-effect-recovery-01/evidence/pseudo_c` (37), `-02/evidence/pseudo_c` (37), `research/live-server/evidence/decompiled` (41) — các bản pseudo-C Ghidra chồng lấn.
- APK/BattleLab build: `phase02/BattleLab-debug.apk`, `phase03/BattleLab-Phase03-debug.apk`, `phase03.1/BattleLab-Phase03.1-debug.apk`, `phase03-android/BattleLab-0.3.1-debug.apk`, `03-godot/build/ninja-village-1.0.6.apk` — các bản build lịch sử, không phải source.
- Bản sao thư mục APK giải nén trong `research/work/A`, `research/work/B`, `research/work/A-resolved` (không đưa vào archive).

## 6. Kết luận

- Không có bằng chứng cho thấy bản nào bị xoá/sửa đè; các bản là chuỗi lịch sử hoặc copy có chủ đích.
- Đề xuất: giữ `phase03-c81` làm nguồn chuẩn; thêm ghi chú deprecation trong README các phase cũ; với dữ liệu copy trong `godot/data`, thêm `scripts/sync_runtime_data.sh` + checksum trong tương lai.
