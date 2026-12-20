# PROJECT_ARCHITECTURE — Kiến trúc tổng thể

## 1. Mục tiêu dự án

Dựng lại game **Ninja Coming 1.0.6** (Egret/JS, bản EN, APK A) thành game offline chạy native bằng **Godot 4.8** trên Android. Không nhúng web, không gọi server. Bước tiến hoá:

1. **Nhánh remake UI (03-godot)** — dựng lại giao diện làng/túi/đội hình/trận từ asset APK 1.0.6 (M1–M5).
2. **Nhánh nghiên cứu engine chiến đấu** — bóc dữ liệu APK C 8.1, dịch ngược `libgame.so`, phục hồi kỹ năng/chiến đấu, rồi xây engine mô phỏng offline.
3. **Nhánh tích hợp hiện tại (research/phase03-c81)** — BattleLab bằng Godot + engine tham chiếu JavaScript, dữ liệu 498 kỹ năng trực tiếp, UI 7 màn hình, kiểm thử sai phân JS↔GDScript.

## 2. Sơ đồ tầng

```
┌──────────────────────────────────────────────────────────────────────┐
│  RUNTIME HIỆN TẠI: research/phase03-c81/godot (Godot 4.8, 720x1280) │
│  scenes/main.tscn → scripts/main.gd (điều hướng 7 màn)              │
│  app_state.gd (autoload: user:// formations/history/settings)       │
│  ui/ : main_menu, card_collection, team_formation, battle_screen,   │
│        battle_results, battle_history, settings_screen, ui_kit       │
│  battle_replay.gd / battle_unit.gd                                   │
├──────────────────────────────────────────────────────────────────────┤
│  GDScript ENGINE (research/phase03-c81/godot/scripts/engine)         │
│  engine_root, battle_sim, skill_engine, skill_database,              │
│  card_database, stat_calculator, status_effect_manager,              │
│  target_resolver, trigger_manager, description_resolver, rng, log    │
├──────────────────────────────────────────────────────────────────────┤
│  JS REFERENCE ENGINE (research/phase03-c81/engine, ESM, Node 24)     │
│  battle_sim, skill_engine, database, stats, bonds, buffs, targeting, │
│  triggers, description, rng, index                                   │
├──────────────────────────────────────────────────────────────────────┤
│  DỮ LIỆU                                                              │
│  godot/data: SKILL_DATABASE_C81.json (498 direct),                  │
│  SKILL_PARAMETER_MAPPING.json, BOND_DATA.json                       │
│  fixtures: scenarios.json, coverage.json                            │
│  data gốc giải mã: skill-effect-recovery-02/data/decoded_{EN,VN,ID}│
├──────────────────────────────────────────────────────────────────────┤
│  NGHIÊN CỨU / BẰNG CHỨNG (archived, reference)                       │
│  phase01→04, skill-effect-recovery-01/02, live-server*, collection, │
│  gameplay-reference/runtime, android-client-check, decompiled/*.c   │
├──────────────────────────────────────────────────────────────────────┤
│  LEGACY REMAKE (03-godot, tools/)                                    │
│  main/village/bag/squad/battle/ui_kit/egret_atlas.gd                 │
│  tools/extract_assets.py, tools/gen_layout.py                       │
└──────────────────────────────────────────────────────────────────────┘
```

## 3. Luồng chiến đấu hiện tại

1. `card_collection.gd` / `team_formation.gd` đọc card từ `card_database.gd` + `skill_database.gd`.
2. `app_state.gd::scenario_from_formation()` tạo scenario JSON (allies/enemies, heroId, level, skills, statuses).
3. `engine_root.gd` nạp `BattleSimulator` (GDScript). Chế độ mặc định **STRICT**: từ chối mọi kỹ năng không có trong direct collection; **EXPERIMENTAL** cho phép mô phỏng 498 kỹ năng trực tiếp theo chính sách mô phỏng.
4. `battle_sim.gd` chạy vòng: validate → khởi tạo unit (instanceId duy nhất) → validate schedule → round start → skill/target/status/trigger/RNG → ghi `battle_event_log`.
5. `battle_replay.gd` dựng frame trình chiếu từ event log (không đổi kết quả trận); UI `battle_screen.gd` phát lại; `battle_results.gd`, `battle_history.gd` lưu/đọc `user://history.json`.
6. Engine JS trong `research/phase03-c81/engine` là bản tham chiếu cho differential test; GDScript được port 1:1 và so khớp 1.200 fixture (hiện PASS).

## 4. Nguyên tắc đã áp dụng

- **STRICT mặc định**: không bịa cơ chế; mọi luật mô phỏng là `EXPERIMENTAL_ONLY`.
- **0 công thức gốc được xác minh**: toàn bộ hành vi kỹ năng chiến đấu là INFERRED từ mô tả; tài liệu ghi rõ độ tin cậy.
- **Tất định**: RNG có seed và ghi log; test seed cố định.
- **Offline hoàn toàn**: runtime chỉ đọc/ghi `user://`, không có network call.
- **Bất biến dữ liệu gốc**: không sửa APK/save; chỉ đọc.
- **Tái lập**: mỗi phase có manifest, test, script đóng gói riêng.

## 5. Module chính và trạng thái

| Module | Thư mục | Trạng thái | Runtime hiện tại |
|---|---|---|---|
| Godot BattleLab UI + GDScript engine | `research/phase03-c81/godot/` | ACTIVE | Có |
| JS reference engine + tests | `research/phase03-c81/engine/`, `tests/` | ACTIVE | Reference |
| Dữ liệu C 8.1 đã chuẩn hoá | `research/phase03-c81/godot/data/`, `*.json` | ACTIVE | Có |
| Engine JS Recovery 02.2 | `research/skill-effect-recovery-02/engine/` | ARCHIVED (tiền thân) | Không |
| Nghiên cứu Phase 01–04 | `research/phase01..04` | ARCHIVED | Không |
| Remake v1.0.6 (03-godot) | `03-godot/`, `tools/` | LEGACY | Không |
| Nghiên cứu server/packet, gameplay, collection | `research/live-server*`, `gameplay-*`, `collection` | ARCHIVED | Không |

## 6. Số liệu kiến trúc

- Tổng file dự án: **15690** (4.4 GB)
- File mã nguồn dự án (project-owned): **283**, **31182** dòng
- Test source: **45** file, **5688** dòng
