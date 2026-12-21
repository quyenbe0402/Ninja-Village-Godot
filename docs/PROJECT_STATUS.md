# Trạng thái phục hồi · 21/12/2026

Chỉ mở `restoration/godot/` để kiểm tra hạ tầng. Chưa có gameplay hay bản cài phục hồi. Đã dừng lộ trình 04–10.

> **Tài liệu lịch sử.** Các chỉ dẫn và trạng thái bên dưới thuộc bản cũ. Xem [phạm vi phục hồi hiện hành](../RESTORATION_BASELINE.md).

# PROJECT_STATUS — Trạng thái dự án

## 2026-12-21 — Nhánh phục hồi file lưu

`fix/phase03-save-recovery` phát triển từ `3faf208` trong bản làm việc riêng. Phạm vi gồm AppState, SaveStore, bốn màn hình và kiểm thử. Luật chiến đấu và dữ liệu gốc giữ nguyên. Bảng trạng thái ngày 20/12 phía dưới mô tả bản trước đợt này.

Kết quả trên nhánh với ba file hồ sơ có sẵn gồm 111 test JavaScript, 200 kiểm tra engine, 244 kiểm tra AppState, 171 kiểm tra mô phỏng tuần tự và 9 test Python. Số kiểm tra AppState giảm một cho mỗi file hồ sơ chưa tồn tại.

Chạy `godot --headless --path research/phase03-c81/godot res://tests/app_state_tests.tscn` sau khi import bằng Godot 4.8. Bộ AppState của nhánh này có 244 kiểm tra. Cơ chế sao lưu và các giới hạn được ghi trong `docs/KNOWN_BUGS.md`.

Cập nhật: 2026-12-20 (đã áp dụng Phase 03.1 Runtime Integration Rework, Phase 03.2 Runtime Corrections + Combat Research, Phase 03.3 Stage A–J và Priority 2 Visual Battle trên baseline `v0.3.0-audit-baseline`).

Priority 2 (màn hình trận đấu): sân đấu trực quan với thẻ nhân vật, portrait, thanh BP động, dự bị theo thứ tự, hiệu ứng kỹ năng/va chạm/sát thương/ngã xuống/thay người, màn thắng-thua, tốc độ 1x–2x–4x và nút bỏ qua. Ảnh và MP4 chứng minh hiển thị thực tế nằm trong `docs/visual-battle/` (xem README ở đó). Luật chiến đấu, RNG và kết quả trận không đổi.

## 1. Runtime hiện tại

| Hạng mục | Đường dẫn | Trạng thái |
|---|---|---|
| Godot BattleLab (Godot 4.8, 7 màn hình) | `research/phase03-c81/godot/` | ACTIVE |
| GDScript engine (13 file) | `research/phase03-c81/godot/scripts/engine/` | ACTIVE — có `SequentialBattleSimulator` (`SEQUENTIAL_BP_V1`, EXPERIMENTAL_ONLY) |
| JS reference engine (12 file ESM) | `research/phase03-c81/engine/` | ACTIVE — dùng cho differential, có `SequentialBattleSimulator` |
| Dữ liệu runtime | `research/phase03-c81/godot/data/` | ACTIVE — gồm `EQUIPMENT_DATA.json` (94 item, lấy từ `03-godot/data/EquipmentInfo_En.json`) |
| Fixtures (1.200 scenario) | `research/phase03-c81/godot/fixtures/` | ACTIVE |
| AppState + lưu formations/history/settings | `research/phase03-c81/godot/scripts/app_state.gd` (`user://` khi chạy game; thư mục tạm cô lập khi chạy test) | ACTIVE — storage test cô lập (G9), validate formation (G11) |

Bảy màn hình: main menu, card collection, team formation, battle, results, history, settings.
Chế độ: `STRICT` (mặc định, từ chối 6.477/6.477 bản ghi) và `EXPERIMENTAL` (mô phỏng 498 kỹ năng trực tiếp). Mô hình chiến đấu chọn tường minh: `LEGACY_SKILL_SIM` (mặc định, giữ nguyên) hoặc `SEQUENTIAL_BP_V1` (version `1`, `EXPERIMENTAL_ONLY`, va chạm tuần tự `min(BP,BP)`).

## 2. Phân loại mã nguồn

| Nhóm | Nội dung |
|---|---|
| ACTIVE | `research/phase03-c81/godot/` (UI, state, replay, GDScript engine), `research/phase03-c81/engine/` (JS reference), dữ liệu C 8.1, fixtures, test/tooling của phase03-c81 |
| EXPERIMENTAL | Luật mô phỏng 498 kỹ năng trực tiếp; type 13 model A/B; bond/status mô phỏng; Phase 04A prototype (`research/phase04/`); stress harness mở rộng |
| LEGACY (chạy được) | `03-godot/` (remake giao diện Ninja Coming 1.0.6, M1–M5) + `tools/` (pipeline sinh asset/layout) |
| ARCHIVED | Phase 01, 02, 03, 03.1, 03 Android probe, Recovery 01, Recovery 02/02.1/02.2, live-server 01/02, gameplay-reference/runtime, collection, android-client-check, `research/tools/`, ghidra scripts |
| RESEARCH TOOLS | `research/phase01/../tools/`, `research/tools/`, `research/phase03-c81/scripts/ghidra/`, `research/phase03-c81/scripts/phase02_*` |
| VERIFIED ORIGINAL DATA | Bảng `.enc` đã giải mã (`research/skill-effect-recovery-02/data/decoded_{EN,VN,ID}`), `SKILL_DATABASE_C81.json` (6.477 bản ghi, 498 direct skills, 26 loại) — dữ liệu đọc trực tiếp, không phải công thức |
| EXPERIMENTAL BATTLE MECHANICS | Toàn bộ luật kích hoạt/tính hiệu ứng kỹ năng, trạng thái, trigger, bond, RNG — 0/498 kỹ năng và 0/26 loại có công thức gốc xác minh |

## 3. Kiểm thử (chạy lại 2026-12-20)

| Bộ | Kết quả |
|---|---|
| `research/phase03-c81`: `node --test tests/*.test.mjs` | 108/108 PASS (gồm 20 test `SEQUENTIAL_BP_V1`) |
| `research/phase03-c81/godot`: `--script tests/engine_tests.gd` (sau `--import`) | 200 checks, 0 failures |
| `research/phase03-c81/godot`: `--script tests/sequential_battle_tests.gd` | 171 checks, 0 failures (CASE 1–8, lifecycle, versioned replay V1/V2) |
| `research/phase03-c81/godot`: `res://tests/app_state_tests.tscn` | 208 checks, 0 failures (G9/G10/G11 + chọn/lưu mô hình chiến đấu) |
| `research/phase03-c81/godot`: `res://tests/ui_smoke.tscn` | PASSED (53 check, end-to-end formation UI, sequential replay/history, legacy replay compatibility, storage cô lập) |
| `research/phase03-c81/godot`: `--script tests/battle_presentation_tests.gd` | 96 check, 0 failures (event→cue, thời lượng theo tốc độ, số sát thương, V1/V2, tốc độ không đổi kết quả) |
| `research/phase03-c81/godot`: `res://tests/battle_playback_tests.tscn` | 120 check, 0 failures (vòng phát thật của màn trận ở 1x/2x/4x trên V1/V2, Bỏ qua, chuỗi thay người, định tuyến hiệu ứng theo instanceId, thứ tự dự bị) |
| `research/phase03-c81/godot`: `res://tests/runtime_probe.tscn` | G2–G7, G9–G11 resolved; G1 tái hiện 100/100 `max_rounds` có giải thích |
| `research/phase03-c81/godot`: `--script tests/equipment_effect_validation.gd` | 71/71 skill phản ứng trang bị (48 type 2, 23 type 22) |
| Harness sentinel `scripts/run_runtime_tests.py` | Sentinels + 3 file người chơi thật giữ nguyên byte-for-byte; `storage_abort_test` exit -9 an toàn |
| `research/skill-effect-recovery-02`: 86 test (archived) | 86/86 PASS (Phase 03.1) |
| `research/phase03.1`: core/app/hardening (archived) | 42 + 4 + 273 = 319/319 PASS (Phase 03.1) |
| Differential JS↔GDScript legacy (chạy lại 2026-12-20, Phase 03.3) | 1.200/1.200 fixture khớp 6 trường, 26/26 type, 498/498 skill |
| Differential JS↔GDScript `SEQUENTIAL_BP_V1` | 1.224/1.224 fixture khớp 8 trường (outcome, rounds, finalState, events, rngLog, summary, actionCounters, triggerLog); 498 skill, 26 type |
| Stress `SEQUENTIAL_BP_V1` JS↔GDScript | 10.000 seed (900000–909999): 10.000/10.000 khớp tuyệt đối, 0 mismatch (sau khi sửa lỗi kiểu `enemy_male` ở Godot) |
| Collision regression | 84/84 cặp video + 14/14 va chạm mẫu APK A (JS và Godot); cấu trúc 14/14 vòng một va chạm; carry-over 13/13; không tuyên bố phát lại toàn bộ trận |
| So sánh 3v3 mặc định seed 1–100 | Legacy 100/100 `max_rounds`; sequential 98 `allies_win`, 2 `enemies_win`, trung bình 4,71 vòng |
| Stress legacy (báo cáo lưu sẵn) | 10.000 seed (02.2), 12.000 seed mở rộng (Phase 03): 0 lỗi |

Tổng test runtime chạy trực tiếp Phase 03.3 + Priority 2 (chưa kể harness/differential/stress/collision): 108 + 200 + 208 + 171 + 53 + 71 + 96 + 120 = **1.027**, cộng archived 86 + 319 (đã chạy Phase 03.1).

Ghi chú Phase 03.1: đã sửa G2–G7, bổ sung `data/EQUIPMENT_DATA.json` (94 item gốc), chọn bậc tiến hóa/trang bị/tải formation trong UI, đồng bộ replay. Ghi chú Phase 03.2: sửa G9 (storage test cô lập + sentinel), G10 (override true/false, bỏ suy diễn Naruto từ type 42), G11 (validate formation lỗi có cấu trúc, không tạo unit giả, không đụng RNG/log); kiểm chứng 71 skill trang bị; điều tra combat gốc (14/14 log + 84/84 video cặp khớp `min`) và giữ nguyên engine G1. Ghi chú Phase 03.3: sửa G12 (nguồn trận mẫu là APK A, không phải C 8.1), G13 (abort test bắt buộc exit -9 + checkpoint), sửa lỗi kiểu `enemy_male` ở Godot (G14); thêm `SEQUENTIAL_BP_V1` thử nghiệm ở JS/GDScript, tích hợp BattleLab (selector, replay sự kiện mới, lưu `combatModel`/`combatModelVersion`, tương thích record cũ), 1224 differential + 10.000 stress + collision regression + so sánh 3v3 mặc định. Ghi chú Priority 2: màn hình trận được dựng lại thành sân đấu quan sát được (`battle_arena.gd`, `combat_card.gd`, `ninja_portrait.gd`, `battle_presentation.gd`); chỉ đọc frame replay nên tốc độ và bỏ qua không đổi kết quả; thêm 96 check presentation, tool ghi hình và 6 ảnh + 1 MP4 trong `docs/visual-battle/`. Chưa có art gốc nên portrait/nền/hiệu ứng là placeholder vẽ bằng node Godot (danh sách art cần nằm trong `docs/visual-battle/README.md`). Vòng sửa 1: thẻ giữ đúng người vào thay đến khi có sự kiện thật đổi cặp, hiệu ứng đi theo instanceId, dự bị đánh số từ 1, chữ và thẻ lớn hơn cho màn 360 px, 7 ảnh PNG 720x1280 + 1 MP4 480x854 đã commit, thêm 120 check playback.

Xem `docs/REVIEW_HISTORY.md`, `SEQUENTIAL_BP_COMBAT_SPEC.md`, `COMBAT_EVIDENCE_PROVENANCE.md`, `UNKNOWN_COMBAT_MECHANICS.md`, `REPLAY_COMPATIBILITY_REPORT.md` và các JSON kết quả ở thư mục gốc.

## 4. Giới hạn đã biết (tóm tắt)

- 0/498 kỹ năng có công thức gốc xác minh; STRICT từ chối toàn bộ.
- Chưa có save/load trận đang chạy; history chỉ lưu tóm tắt/frames.
- `LEGACY_SKILL_SIM` vẫn không có va chạm cơ bản/ordinary attack; mặc định 3v3 10 vòng vẫn chạm `max_rounds` (G1). `SEQUENTIAL_BP_V1` (EXPERIMENTAL_ONLY) thêm va chạm `min(BP,BP)` và vòng đời tuần tự; quy tắc va chạm là `INFERRED_VALIDATED` từ mẫu APK A 14 vòng + 84 cặp video liên phiên bản, **không có bằng chứng trận C 8.1 trực tiếp**; revival/tie/replacement/safety limit là chính sách thử nghiệm. Xem `UNKNOWN_COMBAT_MECHANICS.md`.
- Quyền sở hữu trang bị cho type 2/22 (attacker hay defender) chưa xác minh; runtime hiện dùng attacker gearPower (`INFERRED`).
- Eligibility nhân vật Naruto/Sasuke commem chưa xác minh hoàn toàn; các form type 42 15343/15346/16343/16346 `UNRESOLVED`.
- Chưa có tích hợp Android hoàn chỉnh cho BattleLab hiện tại.
- Các lỗi do GPT review độc lập phát hiện: xem `docs/KNOWN_BUGS.md` mục 2.
- Không có art gốc cho trận đấu: portrait, nền sân, hiệu ứng kỹ năng/va chạm và khung thẻ là placeholder vẽ bằng node Godot; danh sách art cần ở `docs/visual-battle/README.md`.
- Ảnh/MP4 chứng minh hiển thị phải chạy Godot có cửa sổ (không chạy `--headless`), nên chưa tự động hóa vào CI.
- Engine không báo `crit` hay `type advantage`, nên số sát thương chỉ khác kích thước/màu khi đòn làm BP về 0 (do event báo), không bịa thêm loại đòn.
- Không có quản lý phụ thuộc (package.json/requirements); chưa có CI.

Tài liệu chi tiết: `review/full-project-audit/CURRENT_IMPLEMENTATION_STATUS.md`.
