# PROJECT_STATUS — Trạng thái dự án

Cập nhật: 2026-12-20 (đã áp dụng Phase 03.1 Runtime Integration Rework trên baseline `v0.3.0-audit-baseline`).

## 1. Runtime hiện tại

| Hạng mục | Đường dẫn | Trạng thái |
|---|---|---|
| Godot BattleLab (Godot 4.8, 7 màn hình) | `research/phase03-c81/godot/` | ACTIVE |
| GDScript engine (12 file) | `research/phase03-c81/godot/scripts/engine/` | ACTIVE |
| JS reference engine (11 file ESM) | `research/phase03-c81/engine/` | ACTIVE — dùng cho differential |
| Dữ liệu runtime | `research/phase03-c81/godot/data/` | ACTIVE — gồm `EQUIPMENT_DATA.json` (94 item, lấy từ `03-godot/data/EquipmentInfo_En.json`) |
| Fixtures (1.200 scenario) | `research/phase03-c81/godot/fixtures/` | ACTIVE |
| AppState + lưu formations/history/settings | `research/phase03-c81/godot/scripts/app_state.gd` (`user://`) | ACTIVE |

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
| `research/phase03-c81/godot`: `res://tests/ui_smoke.tscn` | PASSED (28 check, end-to-end formation UI) |
| `research/phase03-c81/godot`: `res://tests/runtime_probe.tscn` | G2–G7 resolved; G1 tái hiện 100/100 `max_rounds` có giải thích |
| `research/skill-effect-recovery-02`: 86 test (archived) | 86/86 PASS |
| `research/phase03.1`: core/app/hardening (archived) | 42 + 4 + 273 = 319/319 PASS |
| Differential JS↔GDScript (chạy lại 2026-12-20) | 1.200/1.200 fixture khớp 6 trường, 26/26 type, 498/498 skill |
| Stress (báo cáo lưu sẵn) | 10.000 seed (02.2), 12.000 seed mở rộng (Phase 03): 0 lỗi |

Tổng test chạy trực tiếp: 88 + 200 + 28 + 86 + 319 = **721**.

Ghi chú Phase 03.1: đã sửa G2–G7, bổ sung `data/EQUIPMENT_DATA.json` (94 item gốc), chọn bậc tiến hóa/trang bị/tải formation trong UI, đồng bộ replay. G1 (100/100 trận 3v3 `max_rounds`) là hệ quả của policy EXPERIMENTAL + thiếu công thức ordinary attack xác minh; không bịa công thức và không ép kết quả. Xem `docs/REVIEW_HISTORY.md` và `review/phase03-1-runtime-fixes/`.

## 4. Giới hạn đã biết (tóm tắt)

- 0/498 kỹ năng có công thức gốc xác minh; STRICT từ chối toàn bộ.
- Chưa có save/load trận đang chạy; history chỉ lưu tóm tắt/frames.
- Không có công thức ordinary/basic attack được xác minh; mặc định 3v3 10 vòng chạm `max_rounds`.
- Chưa có tích hợp Android hoàn chỉnh cho BattleLab hiện tại.
- Các lỗi do GPT review độc lập phát hiện: xem `docs/KNOWN_BUGS.md` mục 2.
- Không có quản lý phụ thuộc (package.json/requirements); chưa có CI.

Tài liệu chi tiết: `review/full-project-audit/CURRENT_IMPLEMENTATION_STATUS.md`.
