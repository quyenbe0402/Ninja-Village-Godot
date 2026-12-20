# BATTLE_ENGINE_INDEX — Chỉ mục engine chiến đấu

Có **3 thế hệ engine** trong lịch sử; chỉ thế hệ thứ 3 (GDScript + JS reference) là hiện hành.

| Thế hệ | Ngôn ngữ | Thư mục | Trạng thái |
|---|---|---|---|
| Phase 03 / 03.1 | TypeScript + JS bundle | `research/phase03/src`, `phase03.1/src`, `phase03.1/app` | ARCHIVED |
| Recovery 01 / 02 / 02.1 / 02.2 | JavaScript ESM | `research/skill-effect-recovery-01/engine`, `skill-effect-recovery-02/engine` | ARCHIVED (tiền thân) |
| Phase 03 — C 8.1 (hiện tại) | JavaScript reference + GDScript port | `research/phase03-c81/engine` + `godot/scripts/engine` | ACTIVE |

## 1. Engine hiện tại — JavaScript reference (`research/phase03-c81/engine/`)

| File | Dòng | Vai trò | Hàm/class chính | Phụ thuộc |
|---|---:|---|---|---|
| `research/phase03-c81/engine/battle_sim.mjs` | 628 | Deterministic multi-turn battle simulator for EXPERIMENTAL mode only. | isPlainObject, validateIdentifier, validateNumberField, validateUnitRaw, reserveExplicitIds, makeUniqueInstanceId, prepareUnits, validateSchedule, cloneStateUnits, isAlive, unitRef, BattleSimulator, recordResult, hostileBlocked | — |
| `research/phase03-c81/engine/skill_engine.mjs` | 395 | Description-derived experimental rules. None of these are verified battle formulas in the C 8.1 APK client. | unitRef, isAliveUnit, BattleEventLog, SkillEngine, a | ./database.mjs, ./description.mjs, ./bonds.mjs, ./rng.mjs, ./triggers.mjs, ./buffs.mjs, ./targeting.mjs |
| `research/phase03-c81/engine/database.mjs` | 72 | (không có mô tả đầu file — xem tên file và hàm chính) | loadDatabase, SkillRegistry | node:fs, node:path, node:url |
| `research/phase03-c81/engine/stats.mjs` | 21 | Stat formulas verified from APK C 8.1 libgame.so ARM64: | computeStats | — |
| `research/phase03-c81/engine/bonds.mjs` | 76 | Bond resolver. skill0 structure, switch dispatch and /100.0 bonus addition are verified from | BondResolver | — |
| `research/phase03-c81/engine/buffs.mjs` | 46 | Buff/debuff status manager for experimental plans. Status names, durations and stacking rules | BuffManager | — |
| `research/phase03-c81/engine/targeting.mjs` | 22 | Target resolver. Target semantics are description-derived (INFERRED), not recovered from client combat code. | resolveTargets, enemyHasDuplicate, ids | — |
| `research/phase03-c81/engine/triggers.mjs` | 18 | Trigger phases for direct skill types. These are inferred from skill_desc text, not from client combat code. | TriggerSystem | — |
| `research/phase03-c81/engine/description.mjs` | 36 | Description resolver. The display argument mapping is verified from ScreenSkillIntroduce::getSkill | DescriptionResolver, template | — |
| `research/phase03-c81/engine/rng.mjs` | 36 | Deterministic RNG for offline experimentation. This is a remake policy, not a recovered C 8.1 RNG. | DeterministicRNG | — |
| `research/phase03-c81/engine/index.mjs` | 24 | (không có mô tả đầu file — xem tên file và hàm chính) | createEngine | ./database.mjs, ./description.mjs, ./stats.mjs, ./bonds.mjs, ./rng.mjs, ./triggers.mjs, ./buffs.mjs, ./targeting.mjs |

## 2. Engine hiện tại — GDScript port (`research/phase03-c81/godot/scripts/engine/`)

| File | Dòng | Vai trò | Hàm/class chính | Tương ứng JS |
|---|---:|---|---|---|
| `research/phase03-c81/godot/scripts/engine/engine_root.gd` | 58 | EngineRoot - loads the C 8.1 research data and builds the battle engine. | load_json, create, make_simulator, reset, set_type13_model, counts | index.mjs + điều phối |
| `research/phase03-c81/godot/scripts/engine/battle_sim.gd` | 813 | BattleSimulator + BattleState - deterministic multi-turn simulation (EXPERIMENTAL only). | _init, _valid_int, _is_plain_object, _is_alive, _unit_ref, _validate_identifier, _validate_number, _validate_unit_raw, _reserve_explicit_ids, _make_unique_instance_id, _prepare_units, _validate_schedule, _has_effect, _plan_needs_enemy, _skill_ids_of, run | battle_sim.mjs |
| `research/phase03-c81/godot/scripts/engine/skill_engine.gd` | 529 | BattleEngine - planning and application of one skill activation. | _init, set_mode, experimental_eligibility, _unsupported, _is_alive_unit, _unit_ref, execute_skill, _check_condition, _sum_alive, _missing_required_target, _action, _build_plan, _basis_value, _apply_action | skill_engine.mjs |
| `research/phase03-c81/godot/scripts/engine/skill_database.gd` | 52 | SkillDatabase - canonical skill records and the direct-collection index. | _init, skill, all_direct_skills, skills_of_type, description_template | database.mjs (skills) |
| `research/phase03-c81/godot/scripts/engine/card_database.gd` | 74 | CardDatabase - card forms, evolution chains and root cards from SKILL_DATABASE_C81.json. | _init, _key, form, all_forms, root_forms, evolution_chain, evolution_steps, upgrade_candidates, bond_entries, counts, summary | database.mjs (forms/cards) |
| `research/phase03-c81/godot/scripts/engine/stat_calculator.gd` | 27 | Stat formulas verified from the APK C 8.1 libgame.so ARM64 paths used by the research layer. | compute_stats | stats.mjs |
| `research/phase03-c81/godot/scripts/engine/status_effect_manager.gd` | 93 | StatusEffectManager (buffs). Status names, durations and stacking are an EXPERIMENTAL | _init, apply, remove, has, get_status, tick, _unit_ref, _record | buffs.mjs |
| `research/phase03-c81/godot/scripts/engine/target_resolver.gd` | 43 | TargetResolver - description-derived target semantics (INFERRED), not recovered combat code. | _alive, _dead, resolve_targets, enemy_has_duplicate | targeting.mjs |
| `research/phase03-c81/godot/scripts/engine/trigger_manager.gd` | 23 | TriggerManager - phase mapping for direct skill types. Inferred from skill_desc text. | trigger_of, types_for_phase | triggers.mjs |
| `research/phase03-c81/godot/scripts/engine/description_resolver.gd` | 56 | DescriptionResolver - display text for a skill. Display mapping is verified from the client | _init, resolve | description.mjs |
| `research/phase03-c81/godot/scripts/engine/rng.gd` | 52 | DeterministicRNG - offline remake policy. | _init, next_uint32, draw, chance | rng.mjs |
| `research/phase03-c81/godot/scripts/engine/battle_event_log.gd` | 23 | BattleEventLog - immutable, ordered battle events. Each record stores a deep copy. | _init, record, size, slice, to_array | log nội bộ trong battle_sim.mjs |

## 3. Vòng chạy trận (GDScript `battle_sim.gd`)

1. `_validate_scenario` / `_validate_unit_raw`: kiểm tra kiểu, số hữu hạn, giới hạn (100 vòng, 32 unit/phe, 2.000 mục lịch, 16 tầng trigger, power ≤ 1e15).
2. `_reserve_explicit_ids` → `_prepare_units`: đặt trước toàn bộ `instanceId` tường minh hai phe rồi mới sinh ID ngầm, bảo đảm duy nhất toàn cục; gắn `heroId`, `side`, `rootId`.
3. `_validate_schedule`: kiểm tra toàn bộ lịch trước khi chạy; từ chối trùng `round+side+unitId`; hành động thêm phải có `extraAction:true` + lý do, tối đa 4/unit/vòng.
4. Lặp round: `battle.round.start` → chọn hành động theo lịch/auto → `skill_engine` lập kế hoạch (actor→skill→eligibility→phase→trạng thái chặn→mục tiêu→điều kiện→RNG→commit→log) → xử lý chết/trigger (`_drain_deaths`, `_enqueue_trigger`) → hết vòng tick trạng thái.
5. Trả kết quả `{outcome, rounds, finalState, events, rngLog, summary}`; `battle_replay.gd` dựng frame từ event log.

## 4. Chế độ và bảo đảm

| Chế độ | Hành vi |
|---|---|
| `STRICT` (mặc định) | Từ chối mọi kỹ năng/ghi chú ngoài direct collection; 6.477/6.477 `UNSUPPORTED`; 0 mutation, 0 RNG |
| `EXPERIMENTAL` | Chỉ 498 kỹ năng trực tiếp được lập kế hoạch + mô phỏng; 5.979 ID ngoài direct bị từ chối trước RNG/state |

## 5. Engine cũ (tham khảo)

- `research/skill-effect-recovery-02/engine/battle_sim.mjs` (628 dòng) — bản 02.2, tương đương logic với `phase03-c81/engine/battle_sim.mjs` sau patch `round-start-local.patch`.
- `research/phase03.1/src/*.ts` — engine TypeScript cũ (core, rules, stats, definitions), 319 test.
- `03-godot/scripts/battle.gd` — UI trận của nhánh remake 1.0.6, không nối với engine BattleLab.

## 6. Kiểm chứng

- Differential: 1.200 fixture, 498/498 skill, 26/26 type, khớp 6 trường (báo cáo `research/phase03-c81/DIFFERENTIAL_TEST_RESULTS.json`).
- Stress: 10.000 seed (0 lỗi) + 12.000 seed mở rộng (0 lỗi), 40.000 scenario đầu vào sai bị từ chối đúng.
- **0 công thức chiến đấu gốc được xác minh** — toàn bộ luật là `EXPERIMENTAL_ONLY`.
