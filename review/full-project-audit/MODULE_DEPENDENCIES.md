# MODULE_DEPENDENCIES — Phụ thuộc giữa các module

Trích xuất tự động từ `import/require/from`, `load/preload/extends` (GDScript), lệnh gọi trong shell.

## 1. Phụ thuộc nội bộ của runtime hiện tại (GDScript)

- `research/phase03-c81/godot/scripts/app_state.gd` → `Node`
- `research/phase03-c81/godot/scripts/battle_replay.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/battle_unit.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/engine/battle_event_log.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/engine/battle_sim.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/engine/card_database.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/engine/description_resolver.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/engine/engine_root.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/engine/rng.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/engine/skill_database.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/engine/skill_engine.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/engine/stat_calculator.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/engine/status_effect_manager.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/engine/target_resolver.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/engine/trigger_manager.gd` → `RefCounted`
- `research/phase03-c81/godot/scripts/main.gd` → `res://scripts/ui/main_menu.gd`, `res://scripts/ui/card_collection.gd`, `res://scripts/ui/team_formation.gd`, `res://scripts/ui/battle_screen.gd`, `res://scripts/ui/battle_results.gd`, `res://scripts/ui/battle_history.gd`, `res://scripts/ui/settings_screen.gd`, `Control`
- `research/phase03-c81/godot/scripts/ui/battle_history.gd` → `Control`
- `research/phase03-c81/godot/scripts/ui/battle_results.gd` → `Control`
- `research/phase03-c81/godot/scripts/ui/battle_screen.gd` → `Control`
- `research/phase03-c81/godot/scripts/ui/card_collection.gd` → `Control`
- `research/phase03-c81/godot/scripts/ui/main_menu.gd` → `Control`
- `research/phase03-c81/godot/scripts/ui/settings_screen.gd` → `Control`
- `research/phase03-c81/godot/scripts/ui/team_formation.gd` → `Control`
- `research/phase03-c81/godot/scripts/ui/ui_kit.gd` → `RefCounted`
- `research/phase03-c81/godot/tests/engine_tests.gd` → `SceneTree`
- `research/phase03-c81/godot/tests/ui_smoke.gd` → `res://scenes/main.tscn`, `Node`
- `research/phase03-c81/godot/tools/diff_runner.gd` → `SceneTree`

## 2. Phụ thuộc engine JS tham chiếu

- `research/phase03-c81/engine/battle_sim.mjs` → _(không import)_
- `research/phase03-c81/engine/bonds.mjs` → _(không import)_
- `research/phase03-c81/engine/buffs.mjs` → _(không import)_
- `research/phase03-c81/engine/database.mjs` → `node:fs`, `node:path`, `node:url`
- `research/phase03-c81/engine/description.mjs` → _(không import)_
- `research/phase03-c81/engine/index.mjs` → `./database.mjs`, `./description.mjs`, `./stats.mjs`, `./bonds.mjs`, `./rng.mjs`, `./triggers.mjs`, `./buffs.mjs`, `./targeting.mjs`, `./skill_engine.mjs`, `./battle_sim.mjs`
- `research/phase03-c81/engine/rng.mjs` → _(không import)_
- `research/phase03-c81/engine/skill_engine.mjs` → `./database.mjs`, `./description.mjs`, `./bonds.mjs`, `./rng.mjs`, `./triggers.mjs`, `./buffs.mjs`, `./targeting.mjs`
- `research/phase03-c81/engine/stats.mjs` → _(không import)_
- `research/phase03-c81/engine/targeting.mjs` → _(không import)_
- `research/phase03-c81/engine/triggers.mjs` → _(không import)_

## 3. Phụ thuộc nhóm nghiên cứu khác (tóm tắt import nội bộ)

- `03-godot/scripts/bag.gd` → `res://egret/scene/bg.jpg`
- `03-godot/scripts/battle.gd` → `res://egret/battle/battle_bg.jpg`
- `03-godot/scripts/squad.gd` → `res://egret/scene/bg.jpg`, `res://egret/scene/zhujiemian_bg1.png`
- `03-godot/scripts/village.gd` → `res://egret/scene/night.jpg`, `res://egret/scene/night-1.png`
- `research/gameplay-reference/evidence/tests/profile.mjs` → `../phase03.1/src/stats.ts`
- `research/gameplay-reference/evidence/tests/reference-A.mjs` → `node:assert/strict`, `../../phase03.1/src/stats.ts`, `../profile.mjs`
- `research/phase02/prototypes/main.gd` → `res://assets/hit.mp3`
- `research/phase02/tests/player.js` → `assert/strict`
- `research/phase03.1/tests/app.mjs` → `node:assert/strict`
- `research/phase03.1/tests/browser.mjs` → `node:assert/strict`, `../src/core.ts`, `../src/catalog.json`, `../example.json`
- `research/phase03.1/tests/core.mjs` → `node:assert/strict`, `../src/catalog.json`, `../src/stats.ts`, `../src/rules.ts`, `../src/core.ts`
- `research/phase03.1/tests/hardening.mjs` → `node:assert/strict`, `../src/catalog.json`, `../src/core.ts`, `../src/stats.ts`, `../src/rules.ts`
- `research/phase03.1/tools/audit.mjs` → `../src/core.ts`, `../src/stats.ts`, `../src/catalog.json`, `../example.json`
- `research/phase03.1/tools/build.mjs` → `./compile-skills.mjs`
- `research/phase03.1/tools/compile-skills.mjs` → `node:assert/strict`, `../src/stats.ts`, `./rules.ts`
- `research/phase03.1/tools/run.mjs` → `../src/catalog.json`, `../src/core.ts`
- `research/phase03/tests/app.mjs` → `node:assert/strict`
- `research/phase03/tests/core.mjs` → `node:assert/strict`, `../src/catalog.json`, `../src/stats.ts`, `../src/rules.ts`, `../src/core.ts`
- `research/phase03/tools/build.mjs` → `../src/rules.ts`
- `research/phase03/tools/run.mjs` → `../src/catalog.json`, `../src/core.ts`
- `research/phase04/profile.mjs` → `../phase03.1/src/stats.ts`
- `research/phase04/tests/reference-A.mjs` → `node:assert/strict`, `../../phase03.1/src/stats.ts`, `../profile.mjs`
- `research/skill-effect-recovery-01/engine/index.mjs` → `./database.mjs`, `./description.mjs`, `./stats.mjs`, `./bonds.mjs`, `./rng.mjs`, `./triggers.mjs`, `./buffs.mjs`, `./targeting.mjs`, `./skill_engine.mjs`
- `research/skill-effect-recovery-01/engine/skill_engine.mjs` → `./database.mjs`, `./description.mjs`, `./bonds.mjs`, `./rng.mjs`, `./triggers.mjs`, `./buffs.mjs`, `./targeting.mjs`
- `research/skill-effect-recovery-01/tests/bonds_updated.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-01/tests/database.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-01/tests/description.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-01/tests/rng_engine.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-01/tests/stats_evolution.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-02/engine/index.mjs` → `./database.mjs`, `./description.mjs`, `./stats.mjs`, `./bonds.mjs`, `./rng.mjs`, `./triggers.mjs`, `./buffs.mjs`, `./targeting.mjs`, `./skill_engine.mjs`, `./battle_sim.mjs`
- `research/skill-effect-recovery-02/engine/skill_engine.mjs` → `./database.mjs`, `./description.mjs`, `./bonds.mjs`, `./rng.mjs`, `./triggers.mjs`, `./buffs.mjs`, `./targeting.mjs`
- `research/skill-effect-recovery-02/scripts/phase02_1_reproduce.mjs` → `../engine/index.mjs`
- `research/skill-effect-recovery-02/scripts/phase02_1_scenarios.mjs` → `../engine/index.mjs`
- `research/skill-effect-recovery-02/scripts/phase02_1_stress.mjs` → `../engine/index.mjs`
- `research/skill-effect-recovery-02/scripts/phase02_2_reproduce.mjs` → `../engine/index.mjs`, `./phase02_1_scenarios.mjs`
- `research/skill-effect-recovery-02/scripts/phase02_2_stress.mjs` → `../engine/index.mjs`
- `research/skill-effect-recovery-02/scripts/phase02_audit.mjs` → `../engine/index.mjs`, `./phase02_1_scenarios.mjs`
- `research/skill-effect-recovery-02/scripts/phase02_examples.mjs` → `../engine/index.mjs`
- `research/skill-effect-recovery-02/scripts/phase02_type13.mjs` → `../engine/index.mjs`
- `research/skill-effect-recovery-02/tests/bonds_updated.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-02/tests/database.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-02/tests/description.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-02/tests/phase02_1_regression.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-02/tests/phase02_2_hardening.test.mjs` → `node:assert/strict`, `../engine/index.mjs`, `../scripts/phase02_1_scenarios.mjs`
- `research/skill-effect-recovery-02/tests/phase02_coverage.test.mjs` → `node:assert/strict`
- `research/skill-effect-recovery-02/tests/phase02_multiturn.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-02/tests/phase02_type13.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-02/tests/review01.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-02/tests/rng_engine.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/skill-effect-recovery-02/tests/stats_evolution.test.mjs` → `node:assert/strict`, `../engine/index.mjs`
- `research/tools/js.cjs` → `internal/deps/acorn/acorn/dist/acorn`

## 4. Chuỗi phụ thuộc chính

```
tools/gen_layout.py ──> 03-godot/data/layout_*.json ──> 03-godot/scripts/main.gd → village/bag/squad/battle
research/phase03-c81/engine/*.mjs  ←(đối chiếu sai phân 1.200 fixture)→  research/phase03-c81/godot/scripts/engine/*.gd
research/phase03-c81/godot/data/*.json  →  card_database.gd / skill_database.gd  →  app_state.gd  →  UI screens
research/skill-effect-recovery-02/data/decoded_{EN,VN,ID}  →  export_data.py  →  SKILL_DATABASE_C81.json / BOND_DATA.json
research/collection → research/skill-effect-recovery-01 → research/skill-effect-recovery-02 → research/phase03-c81
```

## 5. Phụ thuộc bên ngoài (không có package.json cho runtime)

- **Godot 4.8** (nhị phân `/home/hieu/tools/Godot_v4.8-stable_linux.x86_64`), platform Android SDK cho export APK legacy.
- **Node.js v24.22.3** cho engine JS và test harness.
- **Python 3.14.4** cho script nghiên cứu (một số script dùng Pillow, jsonschema, ffmpeg/ffprobe, adb).
- Runtime Godot hiện tại **không phụ thuộc thư viện ngoài**; không network.
- Không tìm thấy `package.json`, `requirements.txt`, `pyproject.toml` — đây là nợ kỹ thuật được ghi trong `TECHNICAL_DEBT.md`.
