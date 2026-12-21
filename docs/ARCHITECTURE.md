> **Tài liệu lịch sử.** Các chỉ dẫn và trạng thái bên dưới thuộc bản cũ. Xem [phạm vi phục hồi hiện hành](../RESTORATION_BASELINE.md).

# ARCHITECTURE — Kiến trúc dự án

## 1. Tầng chính

```
Runtime hiện tại: research/phase03-c81/godot/ (Godot 4.8, 720x1280)
  scenes/main.tscn -> scripts/main.gd (điều hướng 7 màn)
  app_state.gd (autoload: user://formations.json, history.json, settings.json)
  scripts/ui/ : main_menu, card_collection, team_formation, battle_screen,
                battle_results, battle_history, settings_screen, ui_kit
  battle_replay.gd / battle_unit.gd

GDScript engine: research/phase03-c81/godot/scripts/engine/
  engine_root, battle_sim, skill_engine, skill_database, card_database,
  stat_calculator, status_effect_manager, target_resolver, trigger_manager,
  description_resolver, rng, battle_event_log

JS reference engine: research/phase03-c81/engine/ (ESM, Node)
  battle_sim, skill_engine, database, stats, bonds, buffs, targeting,
  triggers, description, rng, index

Dữ liệu: research/phase03-c81/godot/data/
  SKILL_DATABASE_C81.json (6.477 bản ghi, 498 direct skills, 26 loại)
  SKILL_PARAMETER_MAPPING.json, BOND_DATA.json
  fixtures/scenarios.json, coverage.json (1.200 scenario)
  Dữ liệu gốc giải mã: research/skill-effect-recovery-02/data/decoded_{EN,VN,ID}

Legacy remake: 03-godot/ (M1–M5, Ninja Coming 1.0.6) + tools/
Nghiên cứu lưu trữ: research/phase01..04, skill-effect-recovery-01/02,
  live-server*, gameplay-*, collection, android-client-check
```

## 2. Luồng chiến đấu

1. `card_collection.gd` / `team_formation.gd` đọc thẻ từ `card_database.gd` + `skill_database.gd`.
2. `app_state.gd::scenario_from_formation()` tạo scenario JSON (allies/enemies, heroId, level, skills, statuses).
3. `engine_root.gd` nạp `BattleSimulator` (GDScript). Mặc định `STRICT`: từ chối kỹ năng không có trong direct collection; `EXPERIMENTAL` mô phỏng 498 kỹ năng trực tiếp.
4. `battle_sim.gd`: validate → khởi tạo unit (instanceId duy nhất) → validate schedule → round start → skill/target/status/trigger/RNG → ghi `battle_event_log`.
5. `battle_replay.gd` dựng frame từ event log; UI `battle_screen.gd` phát lại; `battle_results.gd`, `battle_history.gd` lưu/đọc `user://history.json`.
6. Engine JS trong `research/phase03-c81/engine` là bản tham chiếu; GDScript port 1:1, đối chiếu bằng 1.200 fixture.

## 3. Nguyên tắc

- **STRICT mặc định**: không bịa cơ chế; luật mô phỏng là `EXPERIMENTAL_ONLY`.
- **0 công thức gốc được xác minh**: mọi hành vi kỹ năng là `INFERRED` từ mô tả.
- **Tất định**: RNG có seed và ghi log.
- **Offline hoàn toàn**: runtime chỉ đọc/ghi `user://`, không gọi mạng.
- **Bất biến dữ liệu gốc**: chỉ đọc APK/dữ liệu giải mã.
- **Tái lập**: mỗi phase có manifest, test, script đóng gói riêng.

## 4. Phân loại module

Xem bảng chi tiết trong `docs/PROJECT_STATUS.md` và `review/full-project-audit/PROJECT_ARCHITECTURE.md`,
`MODULE_DEPENDENCIES.md`, `BATTLE_ENGINE_INDEX.md`, `SKILL_ENGINE_INDEX.md`, `DATABASE_INDEX.md`.

## 5. Số liệu

- File dự án thô: ~15.690 file, ~4,5 GB (không đưa hết vào Git).
- File mã nguồn dự án: 283 file chỉ mục (31.182 dòng) + 4 script bổ sung trong `research/collection/recovery02/scripts/`.
- Test source: 45 file, 5.688 dòng.
