# CHANGELOG

## 2026-12-20 — Phase 03.3 Stage A: Review Corrections G12–G13

- G12: sửa định danh nguồn trận mẫu 14 vòng thành **APK A — Ninja Coming 1.0.6** (không phải C 8.1); tách riêng bằng chứng APK A / APK B / APK C 8.1 / video liên phiên bản; thêm `COMBAT_EVIDENCE_PROVENANCE.md`; cập nhật `ORIGINAL_COMBAT_INVESTIGATION.md`, `COMBAT_HYPOTHESES.json`, `VIDEO_BATTLE_OBSERVATIONS.json`, `README.md`.
- G13: harness `run_runtime_tests.py` kiểm tra rõ điều kiện kết thúc mong đợi — trên Linux bắt buộc exit `-9` (SIGKILL) **và** marker checkpoint `STORAGE_ABORT_CHECKPOINT_REACHED`; exit thường, crash khác hoặc thiếu marker đều FAIL. `storage_abort_test.gd` xác nhận 3 file đã ghi trước khi tự kill.
- Thêm `scripts/test_abort_validation.py` (7 test hồi quy âm: clean exit, crash exit 1, sai signal, thiếu checkpoint, lỗi parse script).

## 2026-12-20 — Phase 03.2 Runtime Corrections and Combat Research

- G9: cô lập storage test (`/tmp/ninja-village-test-storage/<pid>-<ticks>/`); `AppState` dùng đường dẫn động; sửa `ui_smoke.gd`, `runtime_probe.gd`, `engine_tests.gd`, `diff_runner.gd`; thêm harness sentinel `scripts/run_runtime_tests.py` kiểm tra byte-for-byte file người chơi thật + test kill bất thường.
- G10: tôn trọng override `isNaruto` và `isCommemSusanooSasuke` cả `true` lẫn `false`; bỏ suy diễn Naruto từ skill type 42; ghi rõ form chưa giải quyết.
- G11: thêm `validate_formation`/`validate_scenario` trả lỗi có cấu trúc; chặn hero thiếu/không tồn tại, tiến hoá/trang bị/level/entry/instanceId/maxRounds/formation lưu hỏng; `run_battle` từ chối trước RNG/log; UI chặn trận/không tải formation hỏng.
- Thêm `godot/tests/app_state_tests.gd` (194 check), `storage_abort_test.gd`, `equipment_effect_validation.gd`; mở rộng `runtime_probe.gd` G9–G11; UI smoke 30 check.
- Kiểm chứng hiệu ứng trang bị 71/71 skill (48 type 2, 23 type 22): tất cả phản ứng trang bị; runtime dùng trang bị attacker cho cả type 22 (INFERRED); thêm `EQUIPMENT_EFFECT_VALIDATION.md`.
- Điều tra combat gốc từ log mẫu 14 vòng + 84 cặp video: thêm `ORIGINAL_COMBAT_INVESTIGATION.md`, `COMBAT_HYPOTHESES.json`, `VIDEO_BATTLE_OBSERVATIONS.json`; không thêm công thức suy đoán vào engine.
- Thêm `SAVE_DATA_ISOLATION_REPORT.md`, `CHARACTER_VALIDATION_REPORT.md`; lưu bằng chứng trong `review/phase03-2-runtime-corrections/`.

## 2026-12-20 — Phase 03.1 Runtime Integration Rework

- Bỏ fallback skill bịa trong `AppState`; 5 thẻ Genin giữ `skills: []` (G2).
- Nạp bảng trang bị gốc `EQUIPMENT_DATA.json`; formation chọn trang bị; tính `gearPower` runtime (G3).
- Truyền `gender`, `isNaruto`, `isCommemSusanooSasuke` từ dữ liệu form vào unit scenario (G4).
- Đồng bộ replay với status khởi tạo, power/alive, statusesAfter và outcome theo event (G5).
- Formation UI hỗ trợ chọn bậc tiến hóa và tải formation đã lưu (G6, G7).
- Thêm probe G1–G7 và test hồi quy; mở rộng UI smoke thành end-to-end với formation thật từ UI.
- Đóng gói lại archive đầy đủ kèm kiểm tra completeness và SHA-256 (G8).
- Không đổi dữ liệu gốc, không thay đổi luật engine, không ép kết quả trận.
