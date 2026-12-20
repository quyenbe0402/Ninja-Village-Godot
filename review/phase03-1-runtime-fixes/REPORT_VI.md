# BÁO CÁO PHASE 03.1 — GODOT RUNTIME INTEGRATION REWORK

Ngày hoàn thành: 2026-12-20
Runtime: `research/phase03-c81/godot/` (Godot 4.8)
Engine tham chiếu: `research/phase03-c81/engine/` (JavaScript ESM)

## 0. Ghi chú đầu vào

Không tìm thấy `NinjaVillage-Runtime-Audit.zip`, `CODEX_NEXT.md`, `tests/probe.gd`, `tests/probe.tscn`, `probe.log` hay `missing.txt` của Phase 03.1 trên máy (đã tìm trong `$HOME/Bản tải về`, `$HOME/Dự án/Ninja-Village-Godot`, toàn bộ `$HOME` và toàn ổ `/` cùng tên `Runtime-Audit`/`probe.tscn`/`probe.log`). Báo cáo này dựa trên 8 phát hiện đã ghi trong `docs/KNOWN_BUGS.md` (G1–G8) và danh sách ưu tiên của yêu cầu Phase 03.1. Mọi phát hiện đều được tự tái hiện độc lập bằng probe mới `research/phase03-c81/godot/tests/runtime_probe.{gd,tscn}` và test hồi quy.

Không sửa dữ liệu gốc: `SKILL_DATABASE_C81.json`, `SKILL_PARAMETER_MAPPING.json`, `BOND_DATA.json` giữ nguyên byte. Bổ sung mới `data/EQUIPMENT_DATA.json` là bản sao nguyên trạng của bảng trang bị gốc `03-godot/data/EquipmentInfo_En.json` (94 item).

## 1. Kết quả theo từng phát hiện

### G1 — 100/100 trận 3v3 mặc định chạm `max_rounds`

**Tái hiện:** probe chạy đúng lineup mặc định của UI (6 thẻ root đầu tiên: Hashirama 10100, Tobirama 10101, Minato 10102 gặp Tobirama, Minato, Jiraiya 10103), cấp 10, `maxRounds=10`, seed 1..100. Kết quả: `max_rounds: 100`, `deathEvents: 0`.

**Nguyên nhân gốc (không phải crash):**
1. Trong `EXPERIMENTAL`, các skill gây giảm BP dùng `% của BP HIỆN TẠI` (`subPct` basis `target_current`). Giảm theo % hiện tại là tiệm cận, không bao giờ về 0 trong 10 vòng.
2. Skill có roll xác suất `x` (ví dụ type 7 của Hashirama/Jiraiya có `x=30`), nên nhiều vòng bị trượt.
3. Type 13 (`z=0`) theo model B mặc định tạo delta 0; type 22 phụ thuộc `gearPower` mà runtime cũ luôn để 0; type 0/5 chỉ tăng BP bản thân.
4. **Không có cơ chế ordinary/basic attack** trong engine, và dữ liệu/khảo sát hiện có **không có công thức ordinary attack được xác minh**.

**Xử lý:** Không bịa công thức, không ép winner, không hạ `maxRounds`, không thay đổi luật engine. Ghi nhận đây là hệ quả của chính sách EXPERIMENTAL + khoảng trống dữ liệu `UNKNOWN`. Thêm test tái hiện `_test_default_3v3_diagnostic` (100/100) và probe G1 để lưu bằng chứng.

### G2 — Fallback skill bịa cho 5 thẻ không có skill

**Tái hiện:** 5 thẻ `10171` Konoha Genin, `10172` Iwa Genin, `10173` Sand Genin, `10174` Mist Genin, `10175` Cloud Genin có `skill1=0`, `skill2=0`. Code cũ trong `app_state.gd` gán `skills = [direct_skill_ids[0]]` khi rỗng.

**Xử lý:** Xóa hoàn toàn nhánh fallback trong `AppState._unit_from_entry`. Thẻ không có skill giữ `skills: []`. Kiểm chứng bằng probe G2 và UI smoke (`skill-less Genin card has no fabricated fallback skill`).

### G3 — Skill phụ thuộc trang bị thiếu dữ liệu runtime

**Tái hiện:** `AppState._unit_from_entry` luôn đặt `gearPower: 0.0`; runtime không nạp bảng trang bị; skill type 2 và 22 (basis `gear_power`) luôn cho kết quả 0.

**Xử lý:**
- Thêm `godot/data/EQUIPMENT_DATA.json` (nguyên trạng `EquipmentInfo_En.json`, 94 item, trường `eattack`/`edefense` là dữ liệu gốc VERIFIED_DATA).
- `EngineRoot` nạp bảng này vào `equipment`.
- `AppState.equipment_items()` cung cấp danh sách cho UI; `AppState.equipment_power(ids)` tính `gearPower`.
- Formation UI có picker trang bị cho từng slot; entry lưu `equipment: [id]`.
- `_unit_from_entry` tính `gearPower` từ trang bị đã chọn (hoặc dùng `gearPower` tường minh nếu có).
- Policy `gearPower = sum(eattack + edefense)` là **INFERRED / EXPERIMENTAL** vì bảng gốc chỉ cho ATK/DEF từng item; ghi rõ trong comment và báo cáo. Không thay đổi STRICT: STRICT vẫn từ chối toàn bộ mô phỏng.

**Kiểm chứng:** item 60 (Banana Palm Fan) có `eattack=213`, `edefense=0` → `gearPower=213.0`. Probe G3 và UI smoke kiểm tra khớp `equipment_power`.

### G4 — Thiếu giới tính và điều kiện nhân vật

**Tái hiện:** unit trong scenario không có `gender`/`isNaruto`/`isCommemSusanooSasuke`; điều kiện type 37 (`enemy_male`) và type 42 (`naruto_sasuke_dead`) không thể kích hoạt từ UI.

**Xử lý:** `_unit_from_entry` suy ra từ form gốc:
- `gender`: `1 → "M"`, `0 → "F"` (khớp dữ liệu: Tsunade/Sakura/Hinata = 0; Hashirama/Naruto/Sasuke = 1).
- `isNaruto`: tên form chứa "naruto" (không phân biệt hoa thường) **hoặc** form sở hữu skill type 42 (hai form `15343 Father&Son`, `15346 Fire&Wind` là nơi duy nhất tham chiếu type 42).
- `isCommemSusanooSasuke`: form dùng Susanoo `22348` / thuộc chain root `15117` (`15117 → 16117 → 17117`).
- Cho phép entry ghi đè tường minh `gender`, `isNaruto`, `isCommemSusanooSasuke`.
- Suy luận identity là **INFERRED** từ dữ liệu tên/chain/skill gốc, không thêm dữ liệu mới.

**Kiểm chứng:** probe G4: Naruto 15142 → `gender="M"`, `isNaruto=true`; Sasuke 15117 → `isCommemSusanooSasuke=true`; Tsunade 10106 → `gender="F"`. UI smoke kiểm tra tương tự.

### G5 — Replay lệch đồng bộ trạng thái

**Tái hiện:** `BattleReplay.build_frames` khởi tạo `statuses = {}` nên **mất status khởi tạo từ scenario**; frame nào cũng gán `outcome` cuối trận; khi action làm BP về 0, frameaction có thể còn `alive=true` cho tới event death kế tiếp; outcome chưa có trước `battle.end`.

**Xử lý:**
- Seed `statuses` từ `statuses` của scenario ở frame đầu.
- Khi action hạ BP về ≤0 thì `alive=false` ngay trong frame đó.
- `unit.next_turn_debt` chỉ cập nhật power khi `applied=true`, và chuyển `alive=false` khi power ≤0.
- `unit.revive` xử lý cả trường hợp power ≤0.
- `outcome` frame chỉ lấy từ event `battle.end`; frame cuối cùng fallback theo `result.outcome` (kể cả `max_rounds` không có `battle.end`).

**Kiểm chứng:** engine_tests thêm so khớp `power`, `alive`, `statuses` của frame cuối với `finalState`, kiểm tra `outcome`, và kiểm tra replay giữ status `seal` ban đầu. UI smoke kiểm tra end-to-end frame cuối khớp `finalState` của trận tạo từ formation UI thật.

### G6 — Chưa chọn được giai đoạn tiến hóa

**Tái hiện:** `team_formation.gd` chỉ liệt kê `AppState.root_cards()`; không có picker bậc tiến hóa; scenario luôn dùng root heroId.

**Xử lý:**
- `CardDatabase.root_of(id)` (hỗ trợ `pid` dạng chuỗi số) và `root_evolution_chain(id)`.
- Mỗi slot formation có picker thẻ root + picker **bậc tiến hóa** (`evolution_chain`), ví dụ 10100 → 11100.
- Entry lưu `heroId` (form đã chọn), `rootHeroId`, `stageIndex`.
- `scenario_from_formation` dùng đúng form đã chọn (skill/stat theo form đó).

**Kiểm chứng:** probe G6 (`heroId=11100`, `root_of(11100)=10100`); UI smoke chọn stage 11100, lưu, đổi slot, tải lại và xác nhận battle dùng 11100.

### G7 — Chưa tải được formation đã lưu

**Tái hiện:** UI chỉ có nút "Lưu đội hình"; `AppState.load_formations()` chỉ nạp mảng nhưng UI không hiển thị/tải lại; entry lưu thiếu stage/equipment.

**Xử lý:**
- Formation UI thêm `OptionButton` danh sách đội đã lưu + nút "Tải đội hình đã lưu".
- `load_formation(formation)` khôi phục kích thước đội (1v1/3v3/5v5), từng slot: root card, bậc tiến hóa (`heroId`), cấp, trang bị.
- `_save_formation` làm mới danh sách sau khi lưu.
- Entry lưu đủ `heroId`, `rootHeroId`, `stageIndex`, `level`, `equipment`; `AppState` vẫn lưu `user://formations.json` schema cũ tương thích (đọc được formation cũ thiếu trường bằng giá trị mặc định).

**Kiểm chứng:** probe G7 round-trip `formations.json` (hero 11100, stage 1, level 17, equipment 60); UI smoke đổi slot rồi tải lại và kiểm tra root/stage/level/equipment.

### G8 — Archive review cũ thiếu file nguồn

**Xử lý:** Script đóng gói mới `research/phase03-c81/scripts/package_phase03_1_runtime_fixes.py`:
- Gom toàn bộ file nguồn `research/phase03-c81/` (trừ cache `.godot/`), gồm `engine/`, `godot/scripts/`, `godot/tests/`, `godot/tools/`, `godot/data/`, `godot/fixtures/`, `scripts/` (kể cả `scripts/ghidra/`), `tests/`, `reports/`, `logs/`, tài liệu `docs/`, `AGENTS.md`, `README.md`, `review/full-project-audit/`, dữ liệu nguồn `03-godot/data/EquipmentInfo_En.json` và toàn bộ thư mục báo cáo này.
- Đối chiếu danh sách file trong ZIP với danh sách file thực tế của `research/phase03-c81/` (trừ `.godot/`); nếu thiếu file nào thì script báo lỗi và không tạo ZIP.
- Ghi `MANIFEST.sha256` cho mọi file trong ZIP; ghi `SHA256SUMS.txt` và file `.sha256` cạnh ZIP.

## 2. Kiểm thử và đối chiếu

| Bộ kiểm thử | Lệnh | Kết quả sau sửa |
|---|---|---|
| JS reference tests | `cd research/phase03-c81 && node --test tests/*.test.mjs` | 88/88 pass, 0 fail |
| GDScript engine tests | `godot --headless --path research/phase03-c81/godot --script tests/engine_tests.gd` | 200 checks, 0 failures (trước: 192) |
| UI smoke end-to-end | `godot --headless --path research/phase03-c81/godot res://tests/ui_smoke.tscn` | PASSED, 27 bước (trước: 14) |
| Runtime probe G1–G7 | `godot --headless --path research/phase03-c81/godot res://tests/runtime_probe.tscn` | G2–G7 resolved; G1 giải thích, 100/100 |
| Differential JS↔GDScript | `tools/diff_runner.gd` + `scripts/compare_differential.mjs` | 1.200/1.200 khớp, 26/26 type, 498/498 skill, 0 mismatch |
| Archived recovery-02 | `cd research/skill-effect-recovery-02 && node --test tests/*.test.mjs` | 86/86 pass |
| Archived Phase 03.1 | `cd research/phase03.1 && node --test tests/core.mjs tests/app.mjs tests/hardening.mjs` | 319/319 pass (`tests/browser.mjs` cần Chromium, không chạy headless) |

Đã chạy lại differential sau thay đổi; engine chiến đấu GDScript/JS không đổi hành vi (các sửa đổi ở app_state/UI/replay/card_database, không đổi event log battle), nên 1.200 fixture vẫn khớp tuyệt đối 6 trường.

## 3. Test end-to-end bằng formation thật từ UI

`tests/ui_smoke.gd` được mở rộng để không chỉ dùng fixture tổng hợp:
1. Mở màn Formation thật, chọn thẻ root, chọn bậc tiến hóa kế tiếp (11100), đặt cấp 17, chọn trang bị item 60, lưu đội hình.
2. Thay đổi slot, chọn lại đội đã lưu qua dropdown và bấm tải; kiểm tra root card, bậc tiến hóa, cấp, trang bị được khôi phục.
3. Bấm "Bắt đầu trận" với đội vừa tạo; kiểm tra battle dùng đúng hero 11100, có frame replay, frame cuối khớp `finalState` (power/alive/statuses), ghi record, mở Results/History.
4. Kiểm tra runtime integration qua `AppState.scenario_from_formation`: gender, identity Naruto/Sasuke, gearPower khớp bảng trang bị, thẻ Genin không có skill không bị gán fallback.
5. Chuyển STRICT và xác nhận battle vẫn bị từ chối (`UNSUPPORTED`).

## 4. Nguyên tắc được giữ nguyên

- **STRICT tách khỏi EXPERIMENTAL:** STRICT vẫn từ chối toàn bộ mô phỏng, 0 RNG, 0 mutation; các thay đổi runtime chỉ ảnh hưởng dữ liệu đầu vào của scenario EXPERIMENTAL.
- **Không bịa công thức gốc:** không thêm basic/ordinary attack, không đổi công thức sát thương, không ép winner; các policy suy luận (`gearPower`, identity) đều gắn nhãn INFERRED/EXPERIMENTAL trong code và báo cáo.
- **Dữ liệu gốc bất biến:** các file `data/SKILL_DATABASE_C81.json`, `SKILL_PARAMETER_MAPPING.json`, `BOND_DATA.json` không đổi; `EQUIPMENT_DATA.json` là bản sao nguyên trạng từ nguồn đã có.
- **Không sửa test cũ để dễ pass:** chỉ thêm check mới; toàn bộ 88 JS + 192 check GDScript cũ vẫn pass, cộng thêm 8 check mới.

## 5. File thay đổi chính

| File | Thay đổi |
|---|---|
| `research/phase03-c81/godot/scripts/app_state.gd` | Bỏ fallback skill; thêm equipment load/power, gender/identity, `_unit_from_entry` |
| `research/phase03-c81/godot/scripts/engine/card_database.gd` | Thêm `root_of`, `root_evolution_chain` (xử lý `pid`) |
| `research/phase03-c81/godot/scripts/engine/engine_root.gd` | Nạp `EQUIPMENT_DATA.json` |
| `research/phase03-c81/godot/scripts/battle_replay.gd` | Seed status scenario, đồng bộ alive/power/status/outcome theo event |
| `research/phase03-c81/godot/scripts/ui/team_formation.gd` | Picker bậc tiến hóa, trang bị, danh sách + tải formation đã lưu |
| `research/phase03-c81/godot/data/EQUIPMENT_DATA.json` | Bảng trang bị gốc (94 item) cho runtime |
| `research/phase03-c81/godot/tests/engine_tests.gd` | Test replay sync, status ban đầu, diagnostic 3v3 100 seed |
| `research/phase03-c81/godot/tests/ui_smoke.gd` | E2E formation UI thật, stage/equipment/load, gender/identity/no-fallback, replay finalState |
| `research/phase03-c81/godot/tests/runtime_probe.{gd,tscn}` | Probe tái hiện G1–G7, xuất JSON |
| `research/phase03-c81/scripts/package_phase03_1_runtime_fixes.py` | Đóng gói ZIP đầy đủ + kiểm tra completeness + SHA-256 |
| `docs/PROJECT_STATUS.md`, `docs/KNOWN_BUGS.md`, `docs/DEVELOPMENT_HISTORY.md`, `docs/REVIEW_HISTORY.md`, `docs/CHANGELOG.md` | Cập nhật trạng thái, lịch sử review, thay đổi |
| `review/phase03-1-runtime-fixes/*` | Báo cáo tiếng Việt, before/after, logs, probe JSON, differential results |

## 6. Giới hạn còn lại (trung thực)

- **G1 chưa được "sửa" theo nghĩa ép trận kết thúc:** không có công thức basic/ordinary attack được xác minh trong dữ liệu C 8.1; thêm công thức sẽ vi phạm quy tắc không bịa. Đây là hành vi đã biết của mô phỏng EXPERIMENTAL.
- `gearPower = sum(eattack + edefense)` là policy INFERRED cho một trường tổng hợp; game gốc có thể tách ATK/DEF theo công thức khác.
- Mapping `isNaruto`/`isCommemSusanooSasuke` dựa trên tên/skill/chain gốc; các biến thể khác vẫn `UNKNOWN` như tài liệu cũ.
- `tests/browser.mjs` của Phase 03.1 archived cần Chromium; không chạy trong môi trường headless này.
- Không có `.godot/` cache khi giải nén sạch: cần chạy `godot --headless --path research/phase03-c81/godot --import` một lần trước UI smoke/engine tests như tài liệu cũ.
