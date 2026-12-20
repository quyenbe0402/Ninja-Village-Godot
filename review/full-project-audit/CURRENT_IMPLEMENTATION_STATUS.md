# CURRENT_IMPLEMENTATION_STATUS — Trạng thái triển khai hiện tại

Cập nhật: 2026-12-20. Môi trường kiểm tra: Node.js v24.22.3, Python 3.14.4, Godot 4.8 (headless).

## 1. Runtime hiện tại

| Hạng mục | Đường dẫn | Trạng thái |
|---|---|---|
| Godot project | `research/phase03-c81/godot/` | ACTIVE — chạy headless OK |
| Main scene | `scenes/main.tscn` (autoload `AppState`) | 7 màn: main menu, collection, formation, battle, results, history, settings |
| GDScript engine | `scripts/engine/` (12 file) | ACTIVE — port 1:1 từ JS reference |
| JS reference engine | `research/phase03-c81/engine/` (11 file) | ACTIVE — dùng cho differential |
| Dữ liệu runtime | `godot/data/SKILL_DATABASE_C81.json`, `SKILL_PARAMETER_MAPPING.json`, `BOND_DATA.json` | ACTIVE |
| Fixtures | `godot/fixtures/scenarios.json`, `coverage.json` | 1.200 fixture, phủ 498 kỹ năng / 26 loại |

## 2. Kết quả kiểm thử vừa chạy (2026-12-20)

| Bộ kiểm thử | Kết quả | Ghi chú |
|---|---:|---|
| `research/phase03-c81`: `node --test tests/*.test.mjs` | **88/88 PASS** | 12 file test |
| `research/phase03-c81/godot`: `--import` (nếu giải nén sạch) rồi `--script tests/engine_tests.gd` | **192 checks, 0 failures** | GDScript engine tests; bản giải nén sạch cần `--import` một lần do archive không chứa cache `.godot/` |
| `research/phase03-c81/godot`: `res://tests/ui_smoke.tscn` | **PASSED** (14 bước) | Điều hướng đủ 7 màn + lưu formation/history + STRICT refused |
| `research/skill-effect-recovery-02`: `node --test tests/*.test.mjs` | **86/86 PASS** | Engine tiền thân (archived) |
| `research/phase03.1`: core/app/hardening | **42 + 4 + 273 = 319/319 PASS** | Engine TypeScript cũ (archived) |
| Differential JS↔GDScript (báo cáo lưu sẵn `DIFFERENTIAL_TEST_RESULTS.json`) | **1.200/1.200 fixture khớp** | 6 trường so sánh: outcome, rounds, finalState, events, rngLog, summary |
| Stress (báo cáo lưu sẵn) | 10.000/10.000 seed (02.2), 12.000/12.000 seed mở rộng (Phase 03) | 0 failed seed |

## 3. Chức năng đã có

- **Card Collection**: duyệt thẻ theo form gốc, xem chi tiết, kỹ năng, bond, mô tả đã resolve tiếng Việt/Anh.
- **Team Formation**: 1v1 / 3v3 / 5v5, chọn level, nhiều bản thể trùng hero, lưu formation vào `user://formations.json`.
- **Battle**: chạy scenario offline, STRICT mặc định từ chối; EXPERIMENTAL chạy 498 kỹ năng trực tiếp; RNG seed tất định; event log bất biến.
- **Replay**: dựng frame từ event log, hiển thị HP/power, damage popup, log; không làm thay đổi kết quả trận.
- **Results / History**: lưu tối đa 50 trận vào `user://history.json`, xem chi tiết, xoá lịch sử.
- **Settings**: chuyển STRICT/EXPERIMENTAL, model type 13 A/B, tốc độ phát lại; lưu `user://settings.json`.

## 4. Chưa có / giới hạn đã biết

- Chưa có **công thức chiến đấu gốc nào được xác minh** (0/498 kỹ năng, 0/26 loại) → mọi kết quả EXPERIMENTAL chỉ là mô phỏng theo chính sách.
- **STRICT** từ chối toàn bộ 6.477 bản ghi (mặc định an toàn).
- Chưa ghép BattleLab hiện tại vào APK Android hoàn chỉnh; APK legacy 1.0.6 trong `03-godot/build/` là nhánh remake khác.
- Chưa có save/load trận đang chạy; chưa có âm thanh/hiệu ứng hoạt ảnh đầy đủ.
- Không có Git repo; chưa từng commit/push.

## 5. Mô đun theo trạng thái

| Loại | Số mô đun (nhóm chức năng) | Ghi chú |
|---|---:|---|
| Đã triển khai (ACTIVE) | 9 | Godot runtime (UI, state, replay, GDScript engine 5 nhóm, dữ liệu, test/tooling, JS reference) |
| Thử nghiệm (EXPERIMENTAL) | 5 | Luật 498 skill, type 13 A/B, bond/status mô phỏng, Phase 04A prototype, stress harness |
| Lưu trữ (ARCHIVED) | 12 | Phase 01–03.1, Android probe, live-server 01/02, gameplay ref/runtime, collection, recovery 01/02, Android client check |
