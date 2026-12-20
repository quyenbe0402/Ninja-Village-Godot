# SKILL_ENGINE_INDEX — Chỉ mục hệ thống kỹ năng

## 1. Phạm vi dữ liệu

| Hạng mục | Số lượng | Nguồn |
|---|---:|---|
| Tổng bản ghi kỹ năng | 6.477 | `SKILL_DATABASE_C81.json` (bảng `.enc` giải mã + `libgame.so`) |
| Kỹ năng trực tiếp (direct) | 498 | Có đủ dữ liệu + mô tả trong phạm vi phục hồi |
| Kỹ năng ngoài direct | 5.979 | Bị từ chối ở mọi chế độ trước RNG/state |
| Loại kỹ năng trực tiếp | 26 | `SKILL_TYPE_26_MATRIX.json`: 0,1,2,3,4,5,7,10,13,14,15,16,19,20,21,22,30,31,32,33,34,35,37,38,41,42 |
| Skill desc template | 161 (10 base) | `SKILL_PARAMETER_MAPPING.json` |
| Card form | 873 (436 root, 437 tiến hoá) | `SKILL_DATABASE_C81.json` |
| Bond entry | 3.415 | `BOND_DATA.json` |
| Ngôn ngữ mô tả | EN, VN, ID | `research/skill-effect-recovery-02/data/decoded_*` |

## 2. Mức độ phủ (theo `IMPLEMENTATION_COVERAGE.json`, cập nhật 2026-12-19)

| Mức | Định nghĩa | Kết quả |
|---:|---|---:|
| 1 | Có dữ liệu | 498/498 (100%) |
| 2 | Mô tả đã resolve | 498/498 (100%) |
| 3 | Có kế hoạch thực thi | 498/498 (100%) |
| 4 | Hiệu ứng mô phỏng thành công | 498/498 (100%) |
| 5 | Kiểm thử nhiều lượt (kết quả thật, ≥2 vòng) | 498/498 (100%); 466 đạt ≥3 vòng; 99 có tương tác xuyên vòng |
| 6 | Hành vi gốc xác minh độc lập | **0/498 (0%)** |

- `STRICT`: 6.477/6.477 `UNSUPPORTED`, 0 mutation, 0 RNG.
- `EXPERIMENTAL`: 498/498 direct có plan + effect simulated; 5.979/5.979 ngoài direct bị từ chối trước RNG/state (kể cả object giả mạo).
- `verifiedBattleEffectFormulas: 0`; `inferredBattleEffectFormulas: 26`.

## 3. Thành phần code

| Thành phần | File | Vai trò |
|---|---|---|
| Skill engine JS | `research/phase03-c81/engine/skill_engine.mjs` (395 dòng) | Lập kế hoạch + thực thi hiệu ứng theo loại; kiểm tra phase/trạng thái/mục tiêu/điều kiện; RNG; log |
| Skill engine GDScript | `research/phase03-c81/godot/scripts/engine/skill_engine.gd` (529 dòng) | Port 1:1 của JS, dùng trong runtime Godot |
| Database | `engine/database.mjs`, `godot/scripts/engine/skill_database.gd`, `card_database.gd` | Nạp `SKILL_DATABASE_C81.json`, form/card, kỹ năng |
| Description | `engine/description.mjs`, `godot/scripts/engine/description_resolver.gd` | Resolve mô tả kỹ năng theo ngôn ngữ + tham số |
| Stats | `engine/stats.mjs`, `godot/scripts/engine/stat_calculator.gd` | Công thức chỉ số từ `NJStatic::getHeroStaticAttackAndDefenseByLevel` (VERIFIED_CODE cho công thức level/rebirth; hệ số vẫn INFERRED) |
| Bonds | `engine/bonds.mjs` | Resolver duyên 3.415 entry; chỉ condition type 0,1,2,9 là INFERRED hỗ trợ; strict không áp dụng |
| Buffs/status | `engine/buffs.mjs`, `godot/scripts/engine/status_effect_manager.gd` | Quản lý trạng thái (poison, seal, silence, ninjutsuDisabled/Negated, berserk, immuneNinjutsu, copiedNinjutsu, …) |
| Targeting | `engine/targeting.mjs`, `godot/scripts/engine/target_resolver.gd` | 9 target key (self, current_enemy, all_enemies, enemy_team, enemy, all_dead_allies, one_dead_ally, allies+enemies, ally_naruto) |
| Triggers | `engine/triggers.mjs`, `godot/scripts/engine/trigger_manager.gd` | 26 loại → 6 phase trigger (reaction, during_battle, passive, on_death, on_victory, after_battle); thứ tự là policy EXPERIMENTAL |
| RNG | `engine/rng.mjs`, `godot/scripts/engine/rng.gd` | RNG tất định có seed + log |
| Audit/data scripts | `scripts/phase02_audit.mjs`, `expanded.mjs`, `export_data.py`, `gen_differential_fixtures.mjs` | Sinh audit, coverage, fixture, báo cáo |
| Type 13 A/B | `engine/skill_engine.mjs`, `battle_sim.mjs` | 63 ID loại 13; model A dùng `y`, model B (mặc định) dùng `z`; cả hai EXPERIMENTAL_ONLY |

## 4. Quy tắc xử lý kỹ năng (thứ tự hiện tại)

`actor → canonical skill lookup → eligibility → phase → trạng thái actor (seal/silence/ninjutsuDisabled/ninjutsuNegated) → trạng thái chặn → mục tiêu bắt buộc → điều kiện → RNG → commit → log`.

- Thiếu mục tiêu bắt buộc (`one_dead_ally`, `all_dead_allies`, `ally_naruto`, target địch) → bỏ qua trước điều kiện/RNG, không tiêu thụ `copiedNinjutsu`.
- `copiedNinjutsu` chỉ bị tiêu thụ khi kỹ năng copy thực sự thực thi (`triggered === true`).
- `ninjutsuNegated` không bị tiêu thụ bởi skill không hỗ trợ.

## 5. Giới hạn / điều chưa biết

- Không có công thức gốc nào được xác minh; duration, cooldown, stack, priority, rounding, RNG gốc, immunity/counter/negate đều UNKNOWN.
- Chi tiết đầy đủ: `research/skill-effect-recovery-02/UNKNOWN_MECHANICS.md` và `UNKNOWN_MECHANICS.md` trong gói này.
- Tài liệu nghiên cứu gốc: `skill-effect-recovery-02/SKILL_EFFECT_RECOVERY_REPORT.md`, `UPDATED_SKILLS_REPORT.md`, `VIETNAMESE_LOCALIZATION_REPORT.md`, `BOND_SYSTEM_REPORT.md`, `BATTLE_FORMULA_RECOVERY.md`, `SKILL_EXECUTION_ORDER.md`.
