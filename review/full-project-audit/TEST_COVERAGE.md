# TEST_COVERAGE — Độ phủ và kết quả kiểm thử

## 1. Kết quả chạy lại ngày 2026-12-20

| Bộ test | Lệnh | Kết quả |
|---|---|---:|
| Phase 03 C 8.1 — JS engine | `cd research/phase03-c81 && node --test tests/*.test.mjs` | **88/88 PASS** |
| Phase 03 C 8.1 — GDScript engine | `cd research/phase03-c81/godot && godot --headless --path . --import` (lần đầu sau khi giải nén sạch) rồi `godot --headless --path . --script tests/engine_tests.gd` | **192 checks, 0 failures** |
| Phase 03 C 8.1 — UI smoke | `godot --headless --path . res://tests/ui_smoke.tscn` | **PASSED** (14 bước, 7 màn, lưu formation/history, STRICT refused) |
| Recovery 02.2 (archived) | `cd research/skill-effect-recovery-02 && node --test tests/*.test.mjs` | **86/86 PASS** |
| Phase 03.1 (archived) | `node tests/core.mjs`, `app.mjs`, `hardening.mjs` | **42 + 4 + 273 = 319/319 PASS** |
| Differential JS↔GDScript (báo cáo lưu sẵn) | `DIFFERENTIAL_TEST_RESULTS.json` | **1.200/1.200 fixture khớp**, 498/498 skill, 26/26 type |
| Stress Phase 02.2 (báo cáo lưu sẵn) | `STRESS_TEST_RESULTS.json`, `FAILED_SEEDS.json` | **10.000/10.000 seed**, 0 lỗi; 40.000 scenario sai bị từ chối |
| Stress mở rộng Phase 03 (báo cáo lưu sẵn) | `EXPANDED_STRESS_TEST_RESULTS.json`, `EXPANDED_FAILED_SEEDS.json` | **12.000/12.000 seed**, 0 lỗi |

Tổng test case chạy trực tiếp hôm nay: **88 + 86 + 319 + 192 + 14 (UI smoke)** = **699** (chưa tính 1.200 differential fixture và stress report lưu sẵn).

> Lưu ý tái lập: archive không chứa thư mục cache `.godot/` (theo yêu cầu loại build cache). Khi giải nén sạch, chạy `godot --headless --path research/phase03-c81/godot --import` một lần để Godot sinh `global_script_class_cache` trước khi chạy `--script tests/engine_tests.gd` hoặc `ui_smoke.tscn`; nếu không, GDScript báo parse error ở `var saved := BattleReplay.to_record(...)` do chưa nhận `class_name BattleReplay`. Đã kiểm chứng: sau `--import`, engine tests 192 checks/0 failures và UI smoke PASSED từ bản giải nén sạch.

## 2. Danh sách file test trong dự án (project-owned)

| File | Dòng | Phase | Ghi chú |
|---|---:|---|---|
| `research/gameplay-reference/evidence/tests/profile.mjs` | 31 | Gameplay Reference | Phase 04 adapter. The caller supplies a validated slot policy; no C level table. |
| `research/gameplay-reference/evidence/tests/reference-A.mjs` | 44 | Gameplay Reference | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase01/tests/test_phase01.py` | 105 | Phase 01 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase02/tests/player.js` | 55 | Phase 02 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase02/tests/test_phase02.py` | 115 | Phase 02 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase02/tests/test_sources.py` | 31 | Phase 02 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03-c81/godot/tests/engine_tests.gd` | 288 | Phase 03 — C 8.1 integration (current) | Native GDScript engine tests. Run headless: |
| `research/phase03-c81/godot/tests/ui_smoke.gd` | 76 | Phase 03 — C 8.1 integration (current) | Smoke test for the screen router and all seven screens. Run: |
| `research/phase03-c81/tests/bonds_updated.test.mjs` | 74 | Phase 03 — C 8.1 integration (current) | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03-c81/tests/database.test.mjs` | 48 | Phase 03 — C 8.1 integration (current) | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03-c81/tests/description.test.mjs` | 71 | Phase 03 — C 8.1 integration (current) | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03-c81/tests/phase02_1_regression.test.mjs` | 370 | Phase 03 — C 8.1 integration (current) | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03-c81/tests/phase02_2_hardening.test.mjs` | 296 | Phase 03 — C 8.1 integration (current) | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03-c81/tests/phase02_coverage.test.mjs` | 65 | Phase 03 — C 8.1 integration (current) | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03-c81/tests/phase02_multiturn.test.mjs` | 452 | Phase 03 — C 8.1 integration (current) | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03-c81/tests/phase02_type13.test.mjs` | 67 | Phase 03 — C 8.1 integration (current) | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03-c81/tests/review01.test.mjs` | 91 | Phase 03 — C 8.1 integration (current) | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03-c81/tests/rng_engine.test.mjs` | 164 | Phase 03 — C 8.1 integration (current) | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03-c81/tests/round_start.test.mjs` | 14 | Phase 03 — C 8.1 integration (current) | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03-c81/tests/stats_evolution.test.mjs` | 61 | Phase 03 — C 8.1 integration (current) | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03.1/tests/app.mjs` | 94 | Phase 03.1 | In-process DOM adapter checks. The same scripts ship in the Android archive. |
| `research/phase03.1/tests/browser.mjs` | 63 | Phase 03.1 | Optional real browser check. Set PLAYWRIGHT_MODULE to the directory containing playwright if installed outside |
| `research/phase03.1/tests/core.mjs` | 206 | Phase 03.1 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03.1/tests/hardening.mjs` | 194 | Phase 03.1 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03.1/tests/verify.py` | 54 | Phase 03.1 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03/tests/app.mjs` | 79 | Phase 03 | In-process DOM adapter checks. The same scripts ship in the Android archive. |
| `research/phase03/tests/core.mjs` | 205 | Phase 03 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase03/tests/verify.py` | 54 | Phase 03 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/phase04/tests/reference-A.mjs` | 44 | Phase 04A | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-01/tests/bonds_updated.test.mjs` | 74 | Skill Effect Recovery 01 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-01/tests/database.test.mjs` | 48 | Skill Effect Recovery 01 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-01/tests/description.test.mjs` | 71 | Skill Effect Recovery 01 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-01/tests/rng_engine.test.mjs` | 164 | Skill Effect Recovery 01 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-01/tests/stats_evolution.test.mjs` | 61 | Skill Effect Recovery 01 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-02/tests/bonds_updated.test.mjs` | 74 | Skill Effect Recovery 02 / 02.1 / 02.2 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-02/tests/database.test.mjs` | 48 | Skill Effect Recovery 02 / 02.1 / 02.2 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-02/tests/description.test.mjs` | 71 | Skill Effect Recovery 02 / 02.1 / 02.2 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-02/tests/phase02_1_regression.test.mjs` | 370 | Skill Effect Recovery 02 / 02.1 / 02.2 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-02/tests/phase02_2_hardening.test.mjs` | 296 | Skill Effect Recovery 02 / 02.1 / 02.2 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-02/tests/phase02_coverage.test.mjs` | 65 | Skill Effect Recovery 02 / 02.1 / 02.2 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-02/tests/phase02_multiturn.test.mjs` | 452 | Skill Effect Recovery 02 / 02.1 / 02.2 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-02/tests/phase02_type13.test.mjs` | 67 | Skill Effect Recovery 02 / 02.1 / 02.2 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-02/tests/review01.test.mjs` | 91 | Skill Effect Recovery 02 / 02.1 / 02.2 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-02/tests/rng_engine.test.mjs` | 164 | Skill Effect Recovery 02 / 02.1 / 02.2 | (không có mô tả đầu file — xem tên file và hàm chính) |
| `research/skill-effect-recovery-02/tests/stats_evolution.test.mjs` | 61 | Skill Effect Recovery 02 / 02.1 / 02.2 | (không có mô tả đầu file — xem tên file và hàm chính) |

## 3. Phạm vi từng bộ

- **phase03-c81 JS (12 file, 88 test)**: database, description, stats evolution, bonds, rng, review01, phase02.1 regression, phase02.2 hardening, phase02 coverage/multiturn/type13, round-start patch.
- **phase03-c81 GDScript (192 check)**: parities cơ bản của engine port, validate input/schedule, instanceId, RNG, description, database.
- **UI smoke**: main_menu → collection → detail → formation → save → battle → frames → results → history → detail → settings → STRICT refused.
- **Recovery 02.2 (86 test)**: kế thừa 80 test 02.1 + 6 test hardening 02.2.
- **Phase 03.1 (319 test)**: core 42, app 4, hardening 273 (edge cases + effect groups).

## 4. Điểm chưa được test / không thể kiểm chứng

- Không có công thức chiến đấu gốc để so sánh tuyệt đối; mọi kết quả mô phỏng chỉ là nhất quán nội bộ của giả thuyết.
- Không chạy lại phân tích khung hình video/bằng chứng gameplay trong lần audit này.
- Chưa có test integration trên Android thật cho BattleLab hiện tại (APK legacy 1.0.6 là nhánh khác).
- Không test network (runtime offline, không có network code).
- Chưa test hiệu năng tải dữ liệu lớn/trận 32v32 trên thiết bị yếu.
- Một số test cũ (phase01/02/03) không được chạy lại trong lần audit này vì phụ thuộc công cụ/bằng chứng ngoài (ffmpeg, APK, adb); xem báo cáo từng phase.
