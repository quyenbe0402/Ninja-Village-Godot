# DATABASE_INDEX — Chỉ mục dữ liệu và schema

Dự án không dùng cơ sở dữ liệu SQL; "database" là các bảng JSON đã giải mã và chuẩn hoá từ APK C 8.1 (cache `staticEnc`) và mã giả `libgame.so`.

## 1. Dữ liệu runtime hiện tại (`research/phase03-c81/godot/data/`)

| File | Kích thước | Dòng/khoá chính | Mục đích | Nguồn/trạng thái |
|---|---:|---|---|---|
| `SKILL_DATABASE_C81.json` | 2.79 MB | 11 khoá gốc: schema, source, counts, forms, skills, skill_desc, base_skill_desc, randomskill_desc, config, evolutionSteps, updatedSkillsTuples | Database chính: 6.477 bản ghi kỹ năng, 873 card form, 437 bước tiến hoá, 498 direct skills | Copy từ `research/phase03-c81/SKILL_DATABASE_C81.json`; ACTIVE |
| `SKILL_PARAMETER_MAPPING.json` | 184 KB | `source`, `client_display_behavior`, `types` (161 template), `direct_decimal_skill_ids` (77), `direct_decimal_fields` | Ánh xạ tham số mô tả → hiệu ứng, quy tắc hiển thị số thập phân | ACTIVE |
| `BOND_DATA.json` | 273 KB | `report`, `entries` (3.415) | Dữ liệu bond (duyên) cho 873 form | ACTIVE |
| `fixtures/scenarios.json` | 1.21 MB | list 1.200 fixture: id, seed, type13Model, coverage, scenario | Kịch bản kiểm thử sai phân JS↔GDScript | ACTIVE |
| `fixtures/coverage.json` | 267 B | fixtures=1200, directSkills=498, coveredSkills=498, types=26 | Tóm tắt độ phủ fixture | ACTIVE |

### Số liệu chính trong `SKILL_DATABASE_C81.json`

| Trường | Giá trị |
|---|---:|
| `counts.hero_total_raw` | 948 |
| `counts.card_forms_isColl_1` | 873 |
| `counts.root_cards_pid_0` | 436 |
| `counts.evolved_forms` | 437 |
| `counts.direct_skill_ids` | 498 |
| `counts.skill_records_total` | 6.477 |
| `counts.skill_desc_templates` | 161 |
| `counts.base_skill_desc_templates` | 10 |
| `counts.updatedSkills_tuples` | 17.456 |
| `counts.updatedSkills_unique_ids` | 2.378 |
| `counts.direct_types` | 26 |
| `counts.direct_decimal_skill_ids` | 77 |
| `counts.bond_entries` | 3.415 |

## 2. Dữ liệu nghiên cứu / bằng chứng (archived)

| File / thư mục | Kích thước | Nội dung |
|---|---:|---|
| `research/phase03-c81/SKILL_DATABASE_C81.json` | 2.79 MB | Bản gốc của dữ liệu runtime (giống bản copy trong `godot/data/`) |
| `research/phase03-c81/SKILL_PARAMETER_MAPPING.json` | 184 KB | Bản gốc mapping tham số |
| `research/phase03-c81/BOND_DATA.json` | 273 KB | Bản gốc bond |
| `research/phase03-c81/SKILL_498_AUDIT.json` | 2.35 MB | Audit từng ID trực tiếp: dữ liệu, mô tả, kế hoạch, mô phỏng, multi-turn |
| `research/phase03-c81/IMPLEMENTATION_COVERAGE.json` | 30 KB | 6 mức coverage; summary 498 direct / 6.477 total / 0 verified formula |
| `research/phase03-c81/SKILL_TYPE_26_MATRIX.json` | 165 KB | Ma trận 26 loại kỹ năng trực tiếp |
| `research/phase03-c81/MULTI_TURN_COVERAGE_CORRECTED.json` | 509 KB | Coverage nhiều lượt đã sửa (498 tested, 99 cross-round, 408 blocked, 36 expired) |
| `research/phase03-c81/STATUS_EFFECT_INTERACTION_MATRIX.json` | 8 KB | Ma trận tương tác trạng thái (11 bước xử lý) |
| `research/phase03-c81/RESOURCE_INVENTORY.json` | 27 KB | Kiểm kê nguồn dữ liệu/kỹ năng |
| `research/phase03-c81/STRESS_TEST_RESULTS.json` | 2.7 KB | Stress 10.000 seed Phase 02.2 |
| `research/phase03-c81/EXPANDED_STRESS_TEST_RESULTS.json` | 2.5 KB | Stress mở rộng 12.000 seed Phase 03 |
| `research/skill-effect-recovery-02/data/decoded_EN/*.json` | ~ | 14 bảng gốc tiếng Anh: base_skill_desc, bodyskill, config, exp, hero, item, pet, randomskill_desc, skill_desc, skill, tip, user |
| `research/skill-effect-recovery-02/data/decoded_VN/*.json` | ~ | 6 bảng tiếng Việt: base_skill_desc, config, hero, randomskill_desc, skill_desc, skill |
| `research/skill-effect-recovery-02/data/decoded_ID/*.json` | ~ | 6 bảng tiếng Indonesia |
| `research/skill-effect-recovery-02/data/analysis_stats.json` | 1.4 KB | Thống kê tổng hợp 14 trường (forms, roots, evolved, edges, direct, used_types, …) |
| `research/skill-effect-recovery-02/data/decimal_params.json` | 16 KB | Tham số thập phân |
| `research/skill-effect-recovery-02/data/evolution_steps_437.json` | ~ | 437 bước tiến hoá |
| `research/skill-effect-recovery-02/data/hero_forms_873.json` | ~ | 873 form hero |
| `research/skill-effect-recovery-02/data/skill_types_26_summary.json` | ~ | Tóm tắt 26 loại |
| `research/skill-effect-recovery-02/data/updated_skills_summary.json` | ~ | Tóm tắt updated skills |
| `research/skill-effect-recovery-01/data/*.json` | ~ | Bản đầu tiên của các bảng trên |
| `research/phase03/src/catalog.json`, `research/phase03.1/src/catalog.json` | 1.15 MB mỗi file | Catalog skill cho engine TypeScript cũ (2 bản giống nhau) |
| `03-godot/data/*.json` | 1.3 MB | Layout + dữ liệu remake 1.0.6: EquipmentInfo_En, NinjiaInfo_En, StringResources_En, Tools_En, layout_home, layout_village, village_buttons |
| `02-du-lieu/resource/**`, `01-boc-tach/**` | 143 MB | Asset APK 1.0.6 đã bóc; không phải schema dự án |
| `research/work/**` | 628 MB | Bản sao APK A/B đã giải nén, Ghidra DB; third-party reference, không đưa vào archive |
| `research/decompiled/*.c` | 2.7 MB | 144 file pseudo-C từ Ghidra làm bằng chứng |

## 3. Schema tiêu biểu

- **Scenario** (`research/phase03-c81/engine/battle_sim.mjs`): `{allies:[{heroId|id, instanceId?, level, rebirth?, power?, skills?, statuses?}], enemies:[...], maxRounds?, maxTriggerDepth?, schedule?:[{round, side, unitId, skillId, extraAction?, extraActionReason?}], type13Model?}`.
- **Battle result**: `{outcome, rounds, finalState, events, rngLog, summary}` — 6 trường được so sánh sai phân.
- **Event**: `{seq, kind, round, ...}` ghi bởi `battle_event_log.gd` / `battle_sim.mjs`.
- **Formation lưu local** (`user://formations.json`): danh sách đội hình do người dùng lưu.
- **History lưu local** (`user://history.json`): tối đa 50 bản ghi trận (`BattleReplay.to_record`).
- **Settings** (`user://settings.json`): `mode` (STRICT/EXPERIMENTAL), `type13Model` (A/B), tốc độ phát lại.

## 4. Ghi chú toàn vẹn

- `research/phase03-c81/godot/data/*.json` là bản copy của 3 file gốc cùng tên ở `research/phase03-c81/`; nội dung trùng khớp (đã kiểm tra kích thước).
- `research/phase03-c81/baseline.sha256` và `MANIFEST.sha256` ở nhiều phase lưu checksum bằng chứng gốc.
- Không có file `.sqlite`/`.db` runtime trong dự án; `research/work/ghidra/*` là DB công cụ dịch ngược, không phải dữ liệu game.
