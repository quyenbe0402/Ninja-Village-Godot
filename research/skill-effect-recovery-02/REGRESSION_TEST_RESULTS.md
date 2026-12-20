# Kết quả kiểm thử và hồi quy

Ngày: 2026-12-19. Node.js v24.22.3. Chạy offline; không gọi server, không sửa APK/save/Godot.

## 1. Tái hiện mốc và tích hợp bản vá

| Bộ kiểm thử | Kết quả | Bằng chứng |
|---|---:|---|
| Test gốc Phase 01 (bản sao Phase 02) | 28/28 PASS | `logs/original_28.txt` |
| 16 test review trước bản vá | 2/16 PASS, 14 FAIL (mốc lỗi chủ ý) | `logs/review01_before.txt` |
| Sau khi áp dụng `skill01.patch` | 44/44 PASS | `logs/review01_after.txt` |
| Bộ hiện tại gồm test gốc + review + Phase 02 | **69/69 PASS, 0 FAIL** | `logs/phase02_all_tests.txt` |

Lệnh: `cd research/skill-effect-recovery-02 && node --test tests/*.test.mjs`.

Các file test: `tests/database.test.mjs`, `tests/description.test.mjs`, `tests/stats_evolution.test.mjs`, `tests/bonds_updated.test.mjs`, `tests/rng_engine.test.mjs`, `tests/review01.test.mjs`, `tests/phase02_multiturn.test.mjs`, `tests/phase02_type13.test.mjs`, `tests/phase02_coverage.test.mjs`.

## 2. Bộ mới Phase 02 (chạy riêng)

| Bộ | Số test | Kết quả | Log |
|---|---:|---:|---|
| Mô phỏng nhiều lượt (`phase02_multiturn.test.mjs`) | 18 | 18/18 PASS | `logs/phase02_multiturn.txt` |
| Loại 13 A/B (`phase02_type13.test.mjs`) | 4 | 4/4 PASS | `logs/phase02_type13.txt` |
| Kiểm tra dữ liệu audit/coverage (`phase02_coverage.test.mjs`) | 3 | 3/3 PASS | nằm trong `logs/phase02_all_tests.txt` |
| Tổng Phase 02 mới | 25 | 25/25 PASS | — |

Phạm vi 18 test nhiều lượt: kích hoạt thành công/thất bại, thiếu actor/mục tiêu, sai pha, nhiều hiệu ứng cùng lúc, hết hạn buff, poison + hồi sinh, silence/seal chặn và hết hạn, miễn nhiễm/counter, chết + hồi sinh + trigger chết, type 42 với Naruto/Tsunade, next-turn debt, BP 0, trigger thắng/sau trận, copy ninjutsu, chống trùng/đệ quy, RNG tất định, log bất biến, cô lập STRICT/EXPERIMENTAL. Test audit kiểm tra số đếm 6.477/5.979/498, 63 type 13, 26 loại, 0 công thức gốc xác minh.

## 3. Hồi quy Phase 03.1 (chạy riêng)

Từ `research/phase03.1`:

```
node tests/core.mjs
node tests/app.mjs
node tests/hardening.mjs
```

| Bộ | Kết quả | Log |
|---|---:|---|
| Core | 42/42 PASS, exit 0 | `logs/phase03_1_core.txt` |
| App | 4/4 PASS, exit 0 | `logs/phase03_1_app.txt` |
| Hardening | 273/273 PASS, exit 0 | `logs/phase03_1_hardening.txt` |
| **Tổng hồi quy** | **319/319 PASS** | — |

Không sửa mã `research/phase03.1`.

## 4. Quét audit thực tế

| Kiểm tra | Kết quả |
|---|---:|
| Tất cả 6.477 ID ở STRICT | 6.477/6.477 `UNSUPPORTED`; 0 mutation; 0 RNG; 0 lỗi |
| 5.979 ID ngoài direct ở EXPERIMENTAL (ID + object giả mạo) | 5.979/5.979 bị từ chối trước RNG/state; 0 lỗi |
| 498 ID trực tiếp: lập kế hoạch và mô phỏng | 498/498 plan; 498/498 effect simulated; 498/498 multi-turn tested |
| Công thức gốc độc lập xác minh | 0/498; 0/26 loại |

Chi tiết: `SKILL_498_AUDIT.json`, `IMPLEMENTATION_COVERAGE.json`, `logs/phase02_audit_summary.json`.

## 5. Điều chưa chạy / không thể xác minh

- Không chạy tích hợp Godot, Android C 8.1 gameplay, UWP, hay server thật: không nằm trong phạm vi/không có phiên chơi C 8.1.
- Không chạy lại phân tích khung hình video; chỉ đọc lại `VIDEO_EVIDENCE.tsv` và báo cáo Phase 01.
- Không có công thức chiến đấu gốc để so sánh tuyệt đối; mọi kết quả mô phỏng chỉ là kiểm tra tính nhất quán nội bộ của giả thuyết EXPERIMENTAL.
- Đã giải nén ZIP vào thư mục tạm sạch và chạy `node --test tests/*.test.mjs`: 69/69 PASS, exit 0 (`logs/clean_extract_tests.txt`). Manifest 142/142 mục OK; SHA-256 của ZIP khớp file checksum.

# PHASE 02.1 — Kiểm thử lại và bổ sung

Ngày: 2026-12-19. Chạy offline; giữ nguyên 69 test cũ, không nới lỏng assertion.

## 6. Bộ kiểm thử Phase 02.1

| Bộ | Số test | Kết quả | Log |
|---|---:|---:|---|
| Bộ đầy đủ (gốc + review + Phase 02 + Phase 02.1) | 80 | **80/80 PASS, 0 FAIL**, exit 0 | `logs/phase02_1_all_tests.txt` |
| Test mới Phase 02.1 (`tests/phase02_1_regression.test.mjs`) | 11 | 11/11 PASS | nằm trong `logs/phase02_1_all_tests.txt` |
| 69 test cũ | 69 | 69/69 PASS (giữ nguyên) | `logs/phase02_1_all_tests.txt` |

Lệnh: `cd research/skill-effect-recovery-02 && node --test tests/*.test.mjs`.

Phạm vi 11 test mới: định danh trùng cùng phe/khác phe/tiến hóa/chết-hồi sinh/passive; từ chối `instanceId` trùng và schedule mơ hồ; `copiedNinjutsu` giữ khi bị seal, roll lỗi, thiếu mục tiêu; 21174 không tiêu thụ `ninjutsuNegated`; sai pha không tiêu thụ trạng thái; lượt hợp lệ bị `ninjutsuNegated` tiêu thụ đúng một lần; audit coverage sửa đúng; đọc kết quả stress 10.000 seed.

## 7. Hồi quy Phase 03.1 (chạy lại Phase 02.1)

| Bộ | Kết quả | Log |
|---|---:|---|
| Core | 42/42 PASS, exit 0 | `logs/phase02_1_phase03_1_core.txt` |
| App | 4/4 PASS, exit 0 | `logs/phase02_1_phase03_1_app.txt` |
| Hardening | 273/273 PASS, exit 0 | `logs/phase02_1_phase03_1_hardening.txt` |
| **Tổng** | **319/319 PASS** | — |

## 8. Stress test tất định

| Hạng mục | Kết quả |
|---|---:|
| Số kịch bản sinh tất định (seed 1..10000) | 10.000 |
| Đạt toàn bộ bất biến | **10.000/10.000** |
| Thất bại | **0** (`FAILED_SEEDS.json` rỗng) |
| Bất biến: NaN/Inf, BP âm, hành động trùng, target sai, tiêu thụ trạng thái/RNG sai, vòng trigger vô hạn, alive/dead lệch, sửa log lịch sử, không tất định | 0 vi phạm |
| Phân loại | 1v1/1v3/3v1/3v3/5v1/1v5/5v3/3v5/5v5; 5.499 có lịch, 4.501 tự động; 1.112 trùng cùng phe, 1.110 trùng khác phe, 1.113 khác giai đoạn tiến hóa; 5.000 model A, 5.000 model B |

Chi tiết: `STRESS_TEST_RESULTS.json`, `FAILED_SEEDS.json`, log `logs/phase02_1_stress_stdout.json`.

## 9. Audit coverage sửa đổi

| Kiểm tra | Kết quả |
|---|---:|
| STRICT toàn bộ 6.477 bản ghi | 6.477/6.477 `UNSUPPORTED`; 0 lỗi; 0 RNG; 0 mutation |
| EXPERIMENTAL 5.979 non-direct (ID + object giả) | 5.979/5.979 bị từ chối; 0 lỗi |
| Single-turn execution tested | 498/498 |
| Multiple rounds completed (≥2) | 498/498 |
| Ba vòng trở lên | 466/498 (32 kỹ năng loại 21/32 kết thúc trận ở vòng 2, có ngoại lệ) |
| Multi-turn tested có `skill.action.result` thật | 498/498 |
| Effect successfully applied | 498/498 |
| Cross-round interaction verified | 99/498 (11 loại có bằng chứng sự kiện rõ ràng) |
| Effect blocked tested / applicable | 408/408 (90 kỹ năng không thuộc `during_battle`, có ngoại lệ) |
| Effect expired tested / applicable | 36/36 (462 kỹ năng không tạo trạng thái hết hạn, có ngoại lệ) |
| Original gameplay independently verified | **0/498; 0/26 loại** |

Chi tiết: `MULTI_TURN_COVERAGE_CORRECTED.json`, `SKILL_498_AUDIT.json`, `IMPLEMENTATION_COVERAGE.json`.

## 10. Điều chưa chạy / không thể xác minh (Phase 02.1)

- Không chạy tích hợp Godot, chơi thật Android/UWP, server thật hay trận C 8.1 mới; không có công thức gốc để so sánh.
- Không chạy lại phân tích video Phase 01; chỉ kế thừa bằng chứng cũ.
- Stress chỉ kiểm tra bất biến nội bộ của mô phỏng `EXPERIMENTAL_ONLY`, không chứng minh hành vi gốc.
- Không đổi APK, save, dữ liệu nguồn, mã Godot hay dữ liệu Phase 01.
- Đã giải nén `SKILL_EFFECT_RECOVERY_02.1-review.zip` vào thư mục tạm sạch: `sha256sum -c MANIFEST.sha256` đạt 166/166 mục, `node --test tests/*.test.mjs` đạt **80/80 PASS, exit 0** (`logs/clean_extract_tests_02_1.txt`); SHA-256 của ZIP khớp `SKILL_EFFECT_RECOVERY_02.1-review.zip.sha256`.

## 11. Phase 02.2 — Gia cố engine cuối

| Bộ | Kết quả | Log |
|---|---:|---|
| Toàn bộ test Phase 02 + 02.1 + 02.2 | **86/86 PASS, exit 0** | `logs/phase02_2_all_tests.txt` |
| Test mới Phase 02.2 (HARD-01..05, HARD-04B) | 6/6 PASS | nt |
| Hồi quy Phase 03.1 (core/app/hardening) | **319/319 PASS** (42 + 4 + 273) | `logs/phase02_2_phase03_1_*.txt` |
| Audit STRICT 6.477 / non-direct 5.979 / direct 498 | exit 0, 0 lỗi | `logs/phase02_2_audit_stdout.log` |
| Reproduce lỗi review 02.2 | exit 0 | `logs/phase02_2_reproduce_stdout.txt` |
| Stress 02.2 seed 1..10000 | **10.000/10.000 đạt, 0 lỗi** | `STRESS_TEST_RESULTS.json` |
| Scenario sai bị từ chối trước log/RNG/state | 40.000/40.000 | nt |

Coverage giữ nguyên số lượng nhưng định nghĩa cross-round đã siết: 99/498 kỹ năng có bằng chứng vòng sau thật; 0/498 công thức gốc được xác minh. Chi tiết: `COVERAGE_CORRECTION_02_2.md`, `PHASE_02_2_REPORT.md`, `REVIEW_FIXES.md`.
- Đã giải nén `SKILL_EFFECT_RECOVERY_02.2-review.zip` vào thư mục tạm sạch: `sha256sum -c MANIFEST.sha256` đạt toàn bộ 185 mục (exit 0), `node --test tests/*.test.mjs` đạt **86/86 PASS, exit 0** (`logs/clean_extract_tests_02_2.txt`); SHA-256 của ZIP khớp `SKILL_EFFECT_RECOVERY_02.2-review.zip.sha256`.
