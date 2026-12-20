# BEFORE / AFTER — Phase 03.1 Runtime Integration Rework

Ngày: 2026-12-20. Mọi số liệu dưới đây lấy từ log thật trong `logs/` (trừ ghi chú baseline UI lấy từ `docs/PROJECT_STATUS.md`).

## 1. Trước thay đổi (baseline `v0.3.0-audit-baseline`)

| Hạng mục | Kết quả |
|---|---|
| JS tests `research/phase03-c81` | 88 tests, 88 pass, 0 fail (`logs/before_js_tests.txt`) |
| GDScript engine tests | 192 checks, 0 failures (`logs/before_gd_engine_tests.txt`) |
| UI smoke | PASSED, 14 bước (theo `docs/PROJECT_STATUS.md`; log baseline không lưu sẵn) |
| Differential JS↔GDScript | 1.200/1.200 fixture khớp 6 trường, 26/26 type, 498/498 skill (theo baseline docs) |
| Recovery 02 archived | 86/86 pass |
| Phase 03.1 archived | 319/319 pass (không gồm `tests/browser.mjs` cần trình duyệt) |

Lỗi tái hiện được trước khi sửa:

| # | Kết quả tái hiện |
|---|---|
| G1 | 100/100 trận 3v3 mặc định kết thúc `max_rounds`, 0 death event |
| G2 | 5 thẻ không có skill (10171–10175) bị gán fallback skill đầu tiên trong `direct_skill_ids` |
| G3 | `gearPower` runtime luôn `0.0`; không nạp bảng trang bị; skill type 2/22 vô hiệu |
| G4 | Unit runtime không có `gender`, `isNaruto`, `isCommemSusanooSasuke` |
| G5 | Replay mất status khởi tạo từ scenario; frame outcome lấy sẵn outcome cuối cho mọi frame |
| G6 | Formation UI chỉ chọn `root_forms()`, không có chọn bậc tiến hóa |
| G7 | Formation UI chỉ lưu, không có nút tải lại; entry lưu thiếu stage/equipment |
| G8 | Archive review cũ thiếu 11 file nguồn theo hồ sơ; gói mới kiểm đủ file |

## 2. Sau thay đổi

| Hạng mục | Kết quả |
|---|---|
| JS tests `research/phase03-c81` | 88 tests, 88 pass, 0 fail (`logs/after_js_tests.txt`) |
| GDScript engine tests | 200 checks, 0 failures (`logs/after_gd_engine_tests.txt`) |
| UI smoke end-to-end | PASSED, 27 bước, gồm formation thật từ UI (`logs/after_ui_smoke.txt`) |
| Runtime probe G1–G7 | `RUNTIME_PROBE_RESULT.json`: G2–G7 `resolved: true`; G1 giữ 100/100 `max_rounds` có giải thích, không ép kết quả |
| Differential JS↔GDScript | 1.200/1.200 fixture khớp, 26/26 type, 498/498 skill (`DIFFERENTIAL_TEST_RESULTS.after.json`) |
| Recovery 02 archived | 86/86 pass (`logs/after_recovery02_tests.txt`) |
| Phase 03.1 archived | 319/319 pass (`logs/after_phase03_1_tests.txt`) |

## 3. Thay đổi hành vi có chủ đích

- **G1 & basic/ordinary attack:** Không bịa công thức đánh thường/basic attack. Nguyên nhân được ghi rõ trong probe và báo cáo: luật EXPERIMENTAL dùng % BP hiện tại + roll xác suất, 10 vòng mặc định, và dữ liệu gốc chưa có công thức ordinary attack xác minh. Không ép winner, không giảm `maxRounds`.
- **G2:** Bỏ hoàn toàn fallback skill; 5 thẻ Genin không có skill giữ `skills: []`.
- **G3:** Nạp `EQUIPMENT_DATA.json` (94 item gốc từ `03-godot/data/EquipmentInfo_En.json`); formation chọn trang bị; `gearPower = sum(eattack + edefense)` (policy EXPERIMENTAL có nhãn INFERRED).
- **G4:** `gender` lấy từ form (1→`M`, 0→`F`); `isNaruto` và `isCommemSusanooSasuke` suy ra từ dữ liệu form (INFERRED, có thể ghi đè tường minh).
- **G5:** Replay seed status từ scenario, đồng bộ status/power/alive theo event, outcome chỉ xuất hiện ở frame `battle.end` (frame cuối vẫn khớp outcome kết quả).
- **G6:** Formation UI có chọn bậc tiến hóa (evolution chain); battle dùng form đã chọn.
- **G7:** Formation UI có danh sách đội đã lưu + nút tải; khôi phục root card, bậc tiến hóa, cấp, trang bị.
- **G8:** Script đóng gói kiểm tra đủ mọi file nguồn trong `research/phase03-c81/` (trừ cache `.godot/`) và ghi `MANIFEST.sha256`; không bỏ sót script/ghidra/work liên quan.
