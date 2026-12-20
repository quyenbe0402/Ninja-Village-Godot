# PROJECT_STATUS — Trạng thái dự án

Cập nhật: 2026-12-20 (đã áp dụng Phase 03.1 Runtime Integration Rework và Phase 03.2 Runtime Corrections + Combat Research trên baseline `v0.3.0-audit-baseline`).

## 1. Runtime hiện tại

| Hạng mục | Đường dẫn | Trạng thái |
|---|---|---|
| Godot BattleLab (Godot 4.8, 7 màn hình) | `research/phase03-c81/godot/` | ACTIVE |
| GDScript engine (12 file) | `research/phase03-c81/godot/scripts/engine/` | ACTIVE |
| JS reference engine (11 file ESM) | `research/phase03-c81/engine/` | ACTIVE — dùng cho differential |
| Dữ liệu runtime | `research/phase03-c81/godot/data/` | ACTIVE — gồm `EQUIPMENT_DATA.json` (94 item, lấy từ `03-godot/data/EquipmentInfo_En.json`) |
| Fixtures (1.200 scenario) | `research/phase03-c81/godot/fixtures/` | ACTIVE |
| AppState + lưu formations/history/settings | `research/phase03-c81/godot/scripts/app_state.gd` (`user://` khi chạy game; thư mục tạm cô lập khi chạy test) | ACTIVE — storage test cô lập (G9), validate formation (G11) |

Bảy màn hình: main menu, card collection, team formation, battle, results, history, settings.
Chế độ: `STRICT` (mặc định, từ chối 6.477/6.477 bản ghi) và `EXPERIMENTAL` (mô phỏng 498 kỹ năng trực tiếp).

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
| `research/phase03-c81`: `node --test tests/*.test.mjs` | 88/88 PASS |
| `research/phase03-c81/godot`: `--script tests/engine_tests.gd` (sau `--import`) | 200 checks, 0 failures |
| `research/phase03-c81/godot`: `res://tests/app_state_tests.tscn` | 194 checks, 0 failures (G9/G10/G11) |
| `research/phase03-c81/godot`: `res://tests/ui_smoke.tscn` | PASSED (30 check, end-to-end formation UI, storage cô lập) |
| `research/phase03-c81/godot`: `res://tests/runtime_probe.tscn` | G2–G7, G9–G11 resolved; G1 tái hiện 100/100 `max_rounds` có giải thích |
| `research/phase03-c81/godot`: `--script tests/equipment_effect_validation.gd` | 71/71 skill phản ứng trang bị (48 type 2, 23 type 22) |
| Harness sentinel `scripts/run_runtime_tests.py` | Sentinels + 3 file người chơi thật giữ nguyên byte-for-byte; `storage_abort_test` exit -9 an toàn |
| `research/skill-effect-recovery-02`: 86 test (archived) | 86/86 PASS (Phase 03.1) |
| `research/phase03.1`: core/app/hardening (archived) | 42 + 4 + 273 = 319/319 PASS (Phase 03.1) |
| Differential JS↔GDScript (chạy lại 2026-12-20, Phase 03.2) | 1.200/1.200 fixture khớp 6 trường, 26/26 type, 498/498 skill |
| Stress (báo cáo lưu sẵn) | 10.000 seed (02.2), 12.000 seed mở rộng (Phase 03): 0 lỗi |

Tổng test runtime chạy trực tiếp Phase 03.2: 88 + 200 + 194 + 30 + 71 = **583**, cộng archived 86 + 319 (đã chạy Phase 03.1).

Ghi chú Phase 03.1: đã sửa G2–G7, bổ sung `data/EQUIPMENT_DATA.json` (94 item gốc), chọn bậc tiến hóa/trang bị/tải formation trong UI, đồng bộ replay. Ghi chú Phase 03.2: sửa G9 (storage test cô lập + sentinel), G10 (override true/false, bỏ suy diễn Naruto từ type 42), G11 (validate formation lỗi có cấu trúc, không tạo unit giả, không đụng RNG/log); kiểm chứng 71 skill trang bị; điều tra combat gốc (14/14 log + 84/84 video cặp khớp `min`) và giữ nguyên engine G1. Xem `docs/REVIEW_HISTORY.md`, `review/phase03-2-runtime-corrections/` và các báo cáo ở thư mục gốc.

## 4. Giới hạn đã biết (tóm tắt)

- 0/498 kỹ năng có công thức gốc xác minh; STRICT từ chối toàn bộ.
- Chưa có save/load trận đang chạy; history chỉ lưu tóm tắt/frames.
- Chưa tích hợp va chạm cơ bản/ordinary attack vào engine `EXPERIMENTAL`; quy tắc `min(BP,BP)` là `INFERRED_VALIDATED` từ log mẫu 14 vòng + 84 cặp video nhưng chưa được xác minh tuyệt đối; mặc định 3v3 10 vòng vẫn chạm `max_rounds` (G1).
- Quyền sở hữu trang bị cho type 2/22 (attacker hay defender) chưa xác minh; runtime hiện dùng attacker gearPower (`INFERRED`).
- Eligibility nhân vật Naruto/Sasuke commem chưa xác minh hoàn toàn; các form type 42 15343/15346/16343/16346 `UNRESOLVED`.
- Chưa có tích hợp Android hoàn chỉnh cho BattleLab hiện tại.
- Các lỗi do GPT review độc lập phát hiện: xem `docs/KNOWN_BUGS.md` mục 2.
- Không có quản lý phụ thuộc (package.json/requirements); chưa có CI.

Tài liệu chi tiết: `review/full-project-audit/CURRENT_IMPLEMENTATION_STATUS.md`.
