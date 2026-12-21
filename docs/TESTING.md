> **Tài liệu lịch sử.** Các chỉ dẫn và trạng thái bên dưới thuộc bản cũ. Xem [phạm vi phục hồi hiện hành](../RESTORATION_BASELINE.md).

# TESTING — Hướng dẫn kiểm thử

## 1. Bộ test runtime hiện tại (bắt buộc sau mỗi thay đổi engine/dữ liệu/UI)

```bash
# 1) JS reference engine — 88 test
cd research/phase03-c81
node --test tests/*.test.mjs                              # kỳ vọng: 88/88 PASS

# 2) Toàn bộ runtime tests + sentinel bảo vệ dữ liệu người chơi (khuyến nghị)
python3 research/phase03-c81/scripts/run_runtime_tests.py  # kỳ vọng: run_runtime_tests: PASSED

# Hoặc chạy lẻ từng bộ Godot (tất cả tự dùng storage tạm cô lập):
GODOT=/home/hieu/tools/Godot_v4.8-stable_linux.x86_64
$GODOT --headless --path research/phase03-c81/godot --import
$GODOT --headless --path research/phase03-c81/godot --script tests/engine_tests.gd
                                                          # kỳ vọng: 200 checks, 0 failures
$GODOT --headless --path research/phase03-c81/godot res://tests/app_state_tests.tscn
                                                          # kỳ vọng: 194 checks, 0 failures
$GODOT --headless --path research/phase03-c81/godot res://tests/ui_smoke.tscn
                                                          # kỳ vọng: PASSED (30 check)
$GODOT --headless --path research/phase03-c81/godot res://tests/runtime_probe.tscn
                                                          # kỳ vọng: PHASE031_PROBE_JSON (G2–G7, G9–G11 resolved)
$GODOT --headless --path research/phase03-c81/godot --script tests/equipment_effect_validation.gd -- --out=/tmp/equip.json
                                                          # kỳ vọng: 71 skills (type2=48, type22=23)
```

## 2. Bộ test archived (không phải runtime, giữ làm hồi quy)

```bash
# Recovery 02.2 (tiền thân JS engine) — 86 test
cd research/skill-effect-recovery-02
node --test tests/*.test.mjs                              # 86/86 PASS

# Phase 03.1 (engine TypeScript cũ) — 319 test
cd research/phase03.1
node tests/core.mjs && node tests/app.mjs && node tests/hardening.mjs   # 42 + 4 + 273 PASS
```

## 3. Báo cáo kiểm thử lưu sẵn (không chạy lại trong baseline)

- Differential JS↔GDScript: `research/phase03-c81/DIFFERENTIAL_TEST_RESULTS.json` — 1.200/1.200 fixture khớp 6 trường.
- Stress Recovery 02.2: `research/skill-effect-recovery-02/STRESS_TEST_RESULTS.json`, `FAILED_SEEDS.json` — 10.000 seed, 0 lỗi.
- Stress mở rộng Phase 03: `research/phase03-c81/EXPANDED_STRESS_TEST_RESULTS.json`, `EXPANDED_FAILED_SEEDS.json` — 12.000 seed, 0 lỗi.

## 4. Kết quả baseline (2026-12-20)

| Bộ | Số test | Kết quả |
|---|---:|---|
| phase03-c81 JS | 88 | PASS |
| GDScript engine | 200 check | 0 failures |
| AppState tests | 194 check | 0 failures |
| UI smoke | 30 check | PASSED |
| Equipment validation | 71 skill | 71/71 phản ứng trang bị |
| Recovery 02.2 (archived) | 86 | PASS |
| Phase 03.1 (archived) | 319 | PASS |
| **Tổng runtime Phase 03.2** | **583** | **PASS** |

## 5. Giới hạn

- Không có test Android thật cho BattleLab; UI smoke chạy headless trên PC.
- Test phase01/02/03 cũ cần ffmpeg/adb/APK nên không chạy lại tự động.
- Không test network (runtime offline, không có network code).
- Differential chỉ chứng minh GDScript khớp JS reference, không chứng minh đúng game gốc.

Xem thêm `review/full-project-audit/TEST_COVERAGE.md`.
