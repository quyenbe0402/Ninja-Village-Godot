# CHANGELOG — SKILL_EFFECT_RECOVERY_02

Ngày: 2026-12-19.

## Nền tảng giữ nguyên từ Phase 01
- Giữ nguyên `research/skill-effect-recovery-01/` và mọi kết quả Phase 01.
- Không sửa APK, save, dữ liệu nguồn, mã Godot; không gọi server; không trộn dữ liệu A/B/C.
- Baseline: 436 root cards, 873 forms, 437 evolution steps, 6.477 skill records, 498 direct skills, 26 direct types, 2.378 updated skill IDs, 161 display mappings, 0/26 verified battle formulas.

## Tích hợp bản vá review (`skill01.patch`)
- Chặn ID ngoài direct collection trước RNG/state trong EXPERIMENTAL, kể cả đầu vào object; STRICT từ chối toàn bộ 6.477 ID.
- Chỉ chấp nhận `isNaruto === true`; Tsunade 10106/15106 không còn bị dùng làm Naruto thay thế.
- Chụp snapshot log bằng `structuredClone`; poison stack và buff duration không sửa log cũ.
- Sửa xử lý replay đầu vào; kiểm tra phase rõ ràng; sửa hiển thị VN type 38 giữ hai dấu `%`; ghi log ID thiếu; kiểm tra tham chiếu kỹ năng; chặn giới hạn RNG > 2^32.
- Thêm `tests/review01.test.mjs` (16 test), đưa tổng từ 28 lên 44 test đạt.

## Mô phỏng nhiều lượt (EXPERIMENTAL)
- Thêm `engine/battle_sim.mjs` (`BattleSimulator`), xuất trong `engine/index.mjs`.
- Thêm vòng đời trạng thái: seal/silence/ninjutsuDisabled/ninjutsuNegated/berserk/immuneNinjutsu/copiedNinjutsu/poison/counter/nextTurnDebtPct/revivedAfterVictory; duration tick, hết hạn, tiêu thụ, stack poison, chặn hồi sinh.
- Đồng bộ BP/alive/death/revive; thu và xử lý death trigger, on_victory, after_battle; next-turn debt; copy skill; miễn nhiễm/counter; chống trigger trùng/đệ quy; giới hạn độ sâu/hàng đợi.
- Phân biệt attempted/triggered/applied/blocked/skipped/unsupported; thêm `didApply` cho kết quả engine; giữ tương thích mảng `applied` của test cũ.
- Thêm chính sách mô phỏng seed tất định, log bất biến, STRICT từ chối không mutation/RNG.

## Loại 13 và loại 42
- Thêm tham số `type13Model: 'A'|'B'` (mặc định `B` giữ `z`, MODEL A dùng `y`); cả hai là EXPERIMENTAL_ONLY, STRICT vẫn UNSUPPORTED.
- Kiểm tra 63 ID loại 13: tất cả `y>0`, `z=0`; so sánh A/B có mô phỏng 21004.
- Giữ type 42 chỉ cho Naruto được đánh dấu, kích hoạt khi Sasuke commem chết.

## Audit, báo cáo, kiểm thử
- Thêm `scripts/phase02_audit.mjs`: quét 6.477 STRICT, 5.979 non-direct EXPERIMENTAL, 498 direct execution + multi-turn; cập nhật `SKILL_498_AUDIT.json`, `IMPLEMENTATION_COVERAGE.json`, `SKILL_TYPE_26_MATRIX.json`, `STATUS_EFFECT_INTERACTION_MATRIX.json`.
- Thêm `scripts/phase02_type13.mjs`, `scripts/phase02_examples.mjs`; sinh `reports/`.
- Thêm `tests/phase02_multiturn.test.mjs` (18), `tests/phase02_type13.test.mjs` (4), `tests/phase02_coverage.test.mjs` (3); tổng 69/69 PASS.
- Chạy lại hồi quy Phase 03.1: 319/319 PASS.
- Thêm báo cáo Phase 02 tiếng Việt, log, manifest và gói review ZIP kèm SHA-256.

## Phase 02.1 — Sửa lỗi review độc lập (2026-12-19)
- Sửa ba nhóm lỗi review: coverage nhiều lượt gộp `trigger.start` với áp dụng; trùng `id` đơn vị làm đồng minh hành động hai lần; `copiedNinjutsu`/`ninjutsuNegated` bị tiêu thụ trước kiểm tra chặn/eligibility.
- Thêm `heroId`/`instanceId`/`side`/`rootId`; `instanceId` duy nhất; xác thực mục tiêu bắt buộc trước RNG cho hồi sinh/Naruto.
- Tách định nghĩa coverage: `multiTurnTested` yêu cầu ≥2 vòng và `skill.action.result` thật; `applied` yêu cầu outcome `applied`; xuất `MULTI_TURN_COVERAGE_CORRECTED.json`.
- Thêm stress test tất định 10.000 seed (`scripts/phase02_1_stress.mjs`), `STRESS_TEST_RESULTS.json`, `FAILED_SEEDS.json`.
- Thêm `tests/phase02_1_regression.test.mjs` (11 test); tổng 80/80 PASS; hồi quy Phase 03.1 319/319 PASS.
- Cập nhật báo cáo Phase 02.1, coverage, audit và đóng gói `SKILL_EFFECT_RECOVERY_02.1-review.zip` kèm SHA-256; giữ nguyên gói 02 cũ làm mốc.

## Phase 02.2 — Gia cố engine cuối (2026-12-19)
- Sửa P0 trùng `instanceId`: đặt trước toàn bộ ID tường minh của hai phe trước khi sinh ID ngầm; đảm bảo uniqueness toàn cục, giữ `heroId`/`side`/`rootId`.
- Sửa P0 lịch trùng: xác thực toàn bộ lịch trước khi chạy; từ chối side/round/unitId/skillId sai và mục trùng; hành động thêm phải khai báo `extraAction: true` + lý do, tối đa 4 mục/đơn vị/vòng.
- Sửa P1 xác thực đầu vào: chặn power âm/không hữu hạn, đơn vị chết còn power dương, `maxRounds` 0/thập phân/>100, định danh sai, state/kiểu sai; từ chối trước log/RNG/state. Thêm giới hạn 100 vòng, 32 đơn vị/phe, 2.000 mục lịch, độ sâu trigger 16.
- Sửa P1 audit xuyên vòng: yêu cầu đúng nguồn/mục tiêu, thứ tự sự kiện, vòng hệ quả lớn hơn vòng áp dụng và khẳng định trạng thái cuối; thêm nguồn `sourceSkillId`/`sourceRound` vào log next-turn debt và copied-skill use.
- Thêm stress 02.2: 10.000 seed hợp lệ + 40.000 scenario sai, ID trộn/trùng khác phe, lịch trùng, đội hình tới 12v12, chạy lại cùng engine; 10.000/10.000 đạt, 0 lỗi.
- Thêm 6 test Phase 02.2; tổng 86/86 PASS; hồi quy Phase 03.1 319/319 PASS; audit và reproduce exit 0.
- Sinh `PHASE_02_2_REPORT.md`, `REVIEW_FIXES.md`, `COVERAGE_CORRECTION_02_2.md`, reproductions; đóng gói `SKILL_EFFECT_RECOVERY_02.2-review.zip` kèm SHA-256; giữ gói 02 và 02.1 làm mốc.
