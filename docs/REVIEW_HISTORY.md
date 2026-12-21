## 21/12/2026 · Chủ dự án bác bỏ lộ trình tự dựng

Đã kiểm tra dữ liệu và khôi phục bản sao. Nhánh phục hồi chưa được đánh giá độc lập hay hợp nhất.

> **Tài liệu lịch sử.** Các chỉ dẫn và trạng thái bên dưới thuộc bản cũ. Xem [phạm vi phục hồi hiện hành](../RESTORATION_BASELINE.md).

# REVIEW_HISTORY — Lịch sử review và xử lý

## 2026-12-21 — Kiểm tra cục bộ hồ sơ bị hỏng

Tự kiểm tra trên `3faf208`. Đang chờ GPT review độc lập.

| Trường hợp | Kết quả cần giữ | Kiểm tra |
|---|---|---|
| Mục hỏng nằm giữa hai mục hợp lệ | Cả hai vẫn truy cập được và có cảnh báo | `_test_recovery` mở màn hình Đội hình, Lịch sử và chi tiết trận |
| File lỗi được ghi lại | Giữ bản đầu, không ghi đè bản sao cũ, không thay đổi khi chỉ đọc | `_test_corrupted_saved_formation` và `_test_recovery` |
| Chặn đường dẫn `.pending` | Không mất dữ liệu đang có, không báo lưu thành công | So sánh ba file trước và sau khi gây lỗi, sau đó bỏ chặn và thử xóa lại |

Kiểm tra bổ sung trong `scripts/test_abort_validation.py` tái hiện khóa tạm, phát hiện thay đổi file thật trong hồ sơ thử và từ chối log có lỗi GDScript dù mã thoát là 0 hoặc đã tới điểm kiểm tra trước khi dừng.

Đề nghị reviewer xem thêm khả năng đọc bản ghi cũ, việc giữ bản sao sau khi xóa lịch sử và lỗi ghi bộ nhớ trên thiết bị thật. Chưa duyệt merge.

## Phase 03.1 — Godot Runtime Integration Rework (2026-12-20)

Nguồn phát hiện: `docs/KNOWN_BUGS.md` mục 2 (G1–G8) và yêu cầu Phase 03.1. Lưu ý: file `NinjaVillage-Runtime-Audit.zip` không có trên máy tại thời điểm thực hiện; đã tái hiện độc lập bằng `research/phase03-c81/godot/tests/runtime_probe.tscn`.

| # | Phát hiện | Mức độ | Bằng chứng tái hiện | Trạng thái |
|---|---|---|---|---|
| G1 | 100/100 trận 3v3 mặc định chạm `max_rounds` | P1 | `RUNTIME_PROBE_RESULT.json`, engine_tests `_test_default_3v3_diagnostic` | INVESTIGATED — nguyên nhân là policy % BP hiện tại + roll xác suất + không có ordinary attack xác minh; không bịa công thức, không ép winner |
| G2 | 5 thẻ không có skill nhận fallback bịa | P0 | probe G2 (IDs 10171–10175), UI smoke | RESOLVED |
| G3 | Skill phụ thuộc trang bị thiếu dữ liệu runtime | P1 | probe G3 (`gearPower=213` cho item 60), UI smoke | RESOLVED (policy `sum(eattack+edefense)` là INFERRED) |
| G4 | Thiếu gender và điều kiện nhân vật | P1 | probe G4, UI smoke | RESOLVED (identity INFERRED từ dữ liệu form) |
| G5 | Replay lệch đồng bộ trạng thái | P1 | engine_tests replay sync, probe G5, UI smoke | RESOLVED |
| G6 | Chưa chọn được bậc tiến hóa | P1 | probe G6, UI smoke (11100) | RESOLVED |
| G7 | Chưa tải được formation đã lưu | P1 | probe G7 round-trip, UI smoke | RESOLVED |
| G8 | Archive review cũ thiếu file nguồn | P2 | script đóng gói kiểm completeness, `MANIFEST.sha256` | RESOLVED trong repo (11 file nguồn + 18 fixture đã commit); gói `NinjaVillage-C81-Runtime-Fixes-review.zip` tạo local, không commit (theo workflow không bắt buộc ZIP) |

Chi tiết: `review/phase03-1-runtime-fixes/REPORT_VI.md`.


## Phase 03.2 — Runtime Corrections and Combat Research (2026-12-20)

Nguồn phát hiện: review độc lập của GPT trên commit `b689c917c650d5df7bf7320e3a583f921bd873cf` (G9–G11 + kiểm chứng trang bị + điều tra G1). Chưa merge vào `main`/`develop`.

| # | Phát hiện | Mức độ | Bằng chứng tái hiện/kiểm tra | Trạng thái |
|---|---|---|---|---|
| G9 | Test phá dữ liệu người chơi thật | P0 | `SAVE_DATA_ISOLATION_CHECK.json` (sentinel 1 formation/1 history/EXPERIMENTAL giữ nguyên SHA-256; 3 file người chơi thật giữ nguyên; `storage_abort_test` exit -9 vẫn an toàn), `app_state_tests` 194 check | RESOLVED — test dùng storage tạm cô lập, không backup/restore |
| G10 | Override `false` bị bỏ qua; type 42 bị coi là Naruto | P1 | probe G10 (`10142` false→false, `15117` false→false, `15343` type42→false), `app_state_tests` | RESOLVED — override true/false được ưu tiên; eligibility chưa giải quyết được ghi rõ |
| G11 | Hero 999999 tạo unit với power 100 | P1 | probe G11 (`unknown_hero_id`, `missing_hero_id`, unitsBuilt=0, RNG/log unchanged), `app_state_tests` 17 ca lỗi | RESOLVED — lỗi có cấu trúc; không tạo unit/BP giả; không đụng RNG/log |
| EQ | 71 skill phụ thuộc trang bị chưa kiểm chứng runtime | P1 | `EQUIPMENT_EFFECT_RESULTS.json`: 48 type 2 + 23 type 22 = 71/71 phản ứng trang bị; attackerOnly 71/71 | VERIFIED (runtime) — ownership/công thức gốc `INFERRED` |
| G1 | 100/100 trận 3v3 mặc định chạm `max_rounds` | P1 | `ORIGINAL_COMBAT_INVESTIGATION.md`, `COMBAT_HYPOTHESES.json`, `VIDEO_BATTLE_OBSERVATIONS.json` (14/14 log contacts + 84/84 video pairs khớp `min`) | INVESTIGATED — giữ nguyên engine; không thêm công thức suy đoán; bằng chứng còn thiếu được liệt kê |

Kiểm thử Phase 03.2: JS 88/88; GDScript engine 200 check; AppState 194 check; UI smoke 30 check PASSED; runtime probe PASS; equipment 71/71; differential 1200/1200 (26/26 type, 498/498 skill); sentinel + file người chơi byte-for-byte preserved. Logs: `review/phase03-2-runtime-corrections/logs/`.

## Phase 03.3 — Stage A: Review Corrections G12–G13 (2026-12-20)

Nguồn phát hiện: review của GPT trên PR #1 (`09b558e`).

| # | Phát hiện | Mức độ | Bằng chứng tái hiện/kiểm tra | Trạng thái |
|---|---|---|---|---|
| G12 | Báo cáo ghi sai trận mẫu 14 vòng là của C 8.1; thực tế là APK A Ninja Coming 1.0.6 | P1 | `research/phase01/evidence/sources.tsv` (A `evidence/A/battleSample.json`), `MASTER_GAME_SPEC.md`, `BATTLE_REPLAY_REPORT.md`; `COMBAT_EVIDENCE_PROVENANCE.md` | RESOLVED — sửa mọi báo cáo; tách A/B/C/video; video chỉ là bằng chứng liên phiên bản, không xác minh trực tiếp C 8.1 |
| G13 | `run_runtime_tests.py` coi mọi exit khác 0 của abort test là đạt (`if expect_zero else True`) | P1 | `test_abort_validation.py` 7 test hồi quy âm; `storage_abort_test.gd` in checkpoint `STORAGE_ABORT_CHECKPOINT_REACHED`; `SAVE_DATA_ISOLATION_CHECK.json` ghi `expectedSignal: 9`, `checkpointReached: true` | RESOLVED — Linux bắt buộc exit `-9` + checkpoint; clean exit/crash/thiếu marker đều FAIL |

Sau Stage A, nhánh `feature/sequential-bp-combat` được tạo từ nhánh sửa lỗi đã cập nhật để làm Stage B–J.

## Phase 03.3 — Stage B–J: SEQUENTIAL_BP_V1 (2026-12-20)

| Hạng mục | Kết quả | Bằng chứng |
|---|---|---|
| Mô hình tuần tự JS + GDScript | Hoàn tất, `EXPERIMENTAL_ONLY`, version `1`; `LEGACY_SKILL_SIM` không đổi; `STRICT` từ chối cả hai | `engine/sequential_combat.mjs`, `godot/scripts/engine/sequential_combat.gd`, `SEQUENTIAL_BP_COMBAT_SPEC.md` |
| Test xác định CASE 1–8 + bất biến/lifecycle | JS 20/20; Godot 72 check 0 failures | `tests/sequential_battle.test.mjs`, `godot/tests/sequential_battle_tests.gd`, `SEQUENTIAL_BATTLE_TEST_RESULTS.json` |
| Differential fixture tuần tự | 1224/1224 khớp (498 skill, 26 type, 1v1/3v3/5v5, bất đối xứng, trùng hero, trang bị, chết/hồi sinh, status) | `SEQUENTIAL_DIFFERENTIAL_RESULTS.json` |
| Stress JS↔Godot | 10.000/10.000 khớp tuyệt đối sau khi sửa 1 mismatch thật ở Godot: `enemy_male` so sánh String với int 1 gây lỗi runtime; đã sửa so sánh theo kiểu | `SEQUENTIAL_STRESS_RESULTS.json`, `scripts/run_sequential_stress.mjs` |
| Collision regression | Video 84/84 cặp + mẫu APK A 14/14 (JS và Godot); cấu trúc 14/14 vòng một va chạm, carry-over 13/13; đầu vào BP trước va chạm được tiêm từ bản ghi, không tuyên bố phát lại toàn bộ trận | `COLLISION_REGRESSION_RESULTS.json`, `COMBAT_EVIDENCE_PROVENANCE.md` |
| BattleLab integration | Selector formation/settings; hiển thị active/reserve/BP/collision/deaths/replacements/winner; replay sự kiện mới; lưu `combatModel`/`combatModelVersion` trong settings + history; record cũ chạy lại legacy | AppState 207 check, UI smoke 53 check PASSED, `REPLAY_COMPATIBILITY_REPORT.md` |
| So sánh 3v3 mặc định seed 1–100 | Legacy 100/100 `max_rounds` (giữ nguyên G1); sequential 98 `allies_win`, 2 `enemies_win`, 4,71 vòng trung bình, 471 va chạm | `DEFAULT_3V3_COMPARISON.md` |
| Hồi quy legacy | Differential legacy 1200/1200 khớp lại sau khi sửa `enemy_male`; engine tests 200 check 0 failures | `research/phase03-c81/DIFFERENTIAL_TEST_RESULTS.json` |

Không có mục nào được nâng lên `VERIFIED` cho C 8.1; va chạm `min(BP,BP)` vẫn chỉ `INFERRED_VALIDATED` trong phạm vi mẫu APK A + video liên phiên bản. Các điểm chưa rõ ghi tại `UNKNOWN_COMBAT_MECHANICS.md`.
