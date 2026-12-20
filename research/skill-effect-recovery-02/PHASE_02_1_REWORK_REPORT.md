# PHASE_02_1_REWORK_REPORT — Independent Review Rework and Battle Engine Hardening

Ngày: 2026-12-19. Thư mục: `research/skill-effect-recovery-02/`. Hoạt động offline; không sửa APK, save, dữ liệu nguồn hay mã Godot; không gọi server. Giữ nguyên Phase 01 và gói `SKILL_EFFECT_RECOVERY_02-review.zip` làm mốc độc lập.

## 1. Hoàn thành

- Đọc review độc lập (verdict REWORK REQUIRED) và tái hiện đủ 3 nhóm lỗi trước khi sửa:
  - Coverage nhiều lượt báo sai 498/498 (453 kỹ năng 1 vòng, 45 kỹ năng 2 vòng; `trigger.start` bị tính như áp dụng).
  - Trùng `id` đơn vị làm đồng minh đầu hành động hai lần (2560/1000 thay vì 1600/1600).
  - `copiedNinjutsu` bị tiêu thụ trước kiểm tra `seal`; ID 21174 tiêu thụ `ninjutsuNegated` trước xác thực eligibility.
- Sửa cả ba nhóm lỗi, thêm xác thực mục tiêu bắt buộc cho hồi sinh/Naruto (lỗi do stress phát hiện), cập nhật engine và audit.
- Viết lại coverage nhiều lượt trung thực; tạo kịch bản nhiều vòng cho toàn bộ 498 kỹ năng trực tiếp; ghi rõ ngoại lệ cho loại kết thúc trận và trạng thái không áp dụng.
- Thêm stress test tất định 10.000 kịch bản/seed và bộ bất biến; lưu kết quả và seed lỗi.
- Giữ nguyên 69 test cũ, thêm 11 test hồi quy Phase 02.1; chạy lại hồi quy Phase 03.1.
- Sinh đủ báo cáo, JSON, log, kịch bản tái hiện, log trận mẫu; đóng gói ZIP mới kèm checksum và kiểm tra giải nén sạch.

## 2. Lỗi đã sửa

| Lỗi | Sửa | Test |
|---|---|---|
| Coverage gộp `trigger.start` với áp dụng hiệu ứng | `multiTurnTested` yêu cầu ≥2 vòng và `skill.action.result` thật; `applied` yêu cầu outcome `applied` + action chưa skip; tách 7 chỉ số coverage; thêm ngoại lệ rõ ràng | COVER-01, audit |
| Actor/target trùng `id` | Thêm `heroId`/`instanceId`/`side`/`rootId`; `instanceId` duy nhất; từ chối trùng/không mơ hồ; dùng `instanceId` toàn bộ đường actor/target/death/trigger/log | ID-01..04 |
| `copiedNinjutsu` bị xóa trước chặn | Chọn kỹ năng không mutate; chỉ tiêu thụ khi kỹ năng copy thực thi (`triggered === true`); giữ khi bị chặn/bỏ qua/không hỗ trợ | STATUS-01, STATUS-04 |
| 21174 tiêu thụ `ninjutsuNegated` | Kiểm tra eligibility/phase/actor trước trạng thái chặn; skill không hỗ trợ không đổi trạng thái/RNG/state | STATUS-02, STATUS-03 |
| Thiếu mục tiêu hồi sinh/Naruto vẫn chạy RNG và có thể tiêu thụ copy | Thêm `_missingRequiredTarget` trước điều kiện/RNG | STATUS-04, stress |
| Thiếu stress kiểm tra bất biến | Thêm `scripts/phase02_1_stress.mjs` 10.000 seed | STRESS-01 |

## 3. Kết quả kiểm thử

| Bộ | Kết quả | Log |
|---|---:|---|
| Toàn bộ test Phase 02 + 02.1 | **80/80 PASS, 0 FAIL** | `logs/phase02_1_all_tests.txt` |
| 69 test cũ (gốc + review + Phase 02) | 69/69 PASS (không nới assertion) | `logs/phase02_1_all_tests.txt` |
| 11 test mới Phase 02.1 | 11/11 PASS | `logs/phase02_1_all_tests.txt` |
| Hồi quy Phase 03.1 (core/app/hardening) | **319/319 PASS** (42 + 4 + 273) | `logs/phase02_1_phase03_1_*.txt` |
| Stress tất định seed 1..10000 | **10.000/10.000 đạt, 0 lỗi** | `STRESS_TEST_RESULTS.json`, `FAILED_SEEDS.json` |

Không chạy: tích hợp Godot, chơi thật Android/UWP, server thật, trận C 8.1 mới, phân tích lại video Phase 01. Không có công thức gốc để đối chiếu.

## 4. Coverage kỹ năng (498 direct, 26 loại)

| Chỉ số | Số lượng |
|---|---:|
| Single-turn execution tested | 498/498 |
| Multiple rounds completed (≥2 vòng) | 498/498 |
| Ba vòng trở lên | 466/498 |
| Multi-turn tested (có `skill.action.result` thật) | 498/498 |
| Effect successfully applied | 498/498 |
| Cross-round interaction verified | 99/498 (11 loại có bằng chứng sự kiện) |
| Effect blocked tested / applicable | 408/408 (90 kỹ năng không thuộc `during_battle`, có ngoại lệ) |
| Effect expired tested / applicable | 36/36 (462 kỹ năng không tạo trạng thái hết hạn, có ngoại lệ) |
| Original gameplay independently verified | **0/498; 0/26 loại** |

Ngoại lệ tường minh: 31 kỹ năng loại 21 và 1 kỹ năng loại 32 kết thúc trận ở vòng 2 (`battle_ending_trigger`); loại 10/30 chạy 3 vòng với đồng minh giả sống sót (`owner_death_trigger`). Không tính `trigger.start` là áp dụng hiệu ứng.

## 5. Cơ chế đã xác minh và còn thử nghiệm/không rõ

- **Đã xác minh (giữ từ Phase 01):** công thức ATK/DEF theo cấp, toughness, hệ số rebirth, bond chia 100, cắt thập phân hiển thị, 161 ánh xạ hiển thị (`VERIFIED_DATA`/`VERIFIED_CODE`).
- **Công thức chiến đấu gốc độc lập xác minh:** **0/26 loại, 0/498 kỹ năng**. Không có gì được thăng cấp trong Phase 02.1.
- **Còn `EXPERIMENTAL_ONLY`:** toàn bộ 26 loại kỹ năng, mô phỏng nhiều lượt, định danh đơn vị, thứ tự tiêu thụ trạng thái, type 13 model A/B, RNG LCG remake.
- **Còn `UNKNOWN`:** thời hạn/stack/priority gốc, sát thương poison theo lượt, quy tắc copy/negate/counter/immunity gốc, thứ tự trigger/mục tiêu gốc, RNG/làm tròn chiến đấu, công thức loại 13 (y hay z), định danh đơn vị phía server, schema replay/server. Xem `UNKNOWN_MECHANICS.md`.

## 6. Hạn chế còn lại

- Stress chỉ chứng minh tính nhất quán nội bộ của mô phỏng thử nghiệm, không chứng minh luật gốc.
- Chưa có trận C 8.1 thật để xác minh duration, trigger order, stack, copy/negate và RNG.
- Chưa tích hợp vào Godot chính; STRICT vẫn mặc định và từ chối toàn bộ 6.477 bản ghi.

## 7. Giai đoạn kế tiếp

1. Thu thập trận/log replay C 8.1 hợp lệ (ưu tiên loại 13, 15, 16, 30, 31, 34, 38, 41, 42) để đối chiếu các chính sách đang thử nghiệm.
2. Chỉ thăng cấp từng luật khi có bằng chứng độc lập; bổ sung parser replay nếu có mẫu hợp lệ.
3. Tiếp tục giữ Phase 02 làm mốc; không sửa APK/dữ liệu nguồn/Godot khi chưa có bằng chứng.

## 8. Tái lập

```sh
cd "$HOME/Dự án/Ninja-Village-Godot/research/skill-effect-recovery-02"
node --test tests/*.test.mjs
node scripts/phase02_audit.mjs
node scripts/phase02_1_reproduce.mjs
node scripts/phase02_1_stress.mjs 10000 1
python3 scripts/package_phase02_1.py
sha256sum -c MANIFEST.sha256
sha256sum -c SKILL_EFFECT_RECOVERY_02.1-review.zip.sha256
```

Hồi quy Phase 03.1 (từ `research/phase03.1`): `node tests/core.mjs`, `node tests/app.mjs`, `node tests/hardening.mjs`.

## 9. Bàn giao chính

- Báo cáo: `PHASE_02_1_REWORK_REPORT.md`, `INDEPENDENT_REVIEW_FINDINGS.md`, `UNIT_IDENTITY_REPORT.md`, `STATUS_CONSUMPTION_REPORT.md`, `REGRESSION_TEST_RESULTS.md`, `UNKNOWN_MECHANICS.md`, `CHANGELOG.md`.
- JSON: `MULTI_TURN_COVERAGE_CORRECTED.json`, `SKILL_498_AUDIT.json`, `STRESS_TEST_RESULTS.json`, `FAILED_SEEDS.json`, `IMPLEMENTATION_COVERAGE.json`, `STATUS_EFFECT_INTERACTION_MATRIX.json`, `SKILL_TYPE_26_MATRIX.json`.
- Mã/test: `engine/` (đã sửa `battle_sim.mjs`, `skill_engine.mjs`, `buffs.mjs`), `tests/phase02_1_regression.test.mjs`, `scripts/phase02_1_*.mjs`, `scripts/phase02_audit.mjs`.
- Tái hiện/log mẫu: `reports/PHASE_02_1_REPRODUCTIONS.json`, `reports/phase02_1_representative_battle_logs.json`, `logs/`.
- Gói: `SKILL_EFFECT_RECOVERY_02.1-review.zip`, checksum riêng `SKILL_EFFECT_RECOVERY_02.1-review.zip.sha256`, `MANIFEST.sha256`.
