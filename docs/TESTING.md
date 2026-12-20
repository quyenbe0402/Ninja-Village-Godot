# TESTING — Hướng dẫn kiểm thử

## 1. Bộ test runtime hiện tại (bắt buộc sau mỗi thay đổi engine/dữ liệu/UI)

```bash
# 1) JS reference engine — 88 test
cd research/phase03-c81
node --test tests/*.test.mjs                              # kỳ vọng: 88/88 PASS

# 2) GDScript engine — 192 check (chạy --import một lần nếu cache .godot/ chưa có)
GODOT=/home/hieu/tools/Godot_v4.8-stable_linux.x86_64
$GODOT --headless --path research/phase03-c81/godot --import
$GODOT --headless --path research/phase03-c81/godot --script tests/engine_tests.gd
                                                          # kỳ vọng: 192 checks, 0 failures

# 3) UI smoke — 14 bước, 7 màn
$GODOT --headless --path research/phase03-c81/godot res://tests/ui_smoke.tscn
                                                          # kỳ vọng: PASSED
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
| GDScript engine | 192 check | 0 failures |
| UI smoke | 14 bước | PASSED |
| Recovery 02.2 | 86 | PASS |
| Phase 03.1 | 319 | PASS |
| **Tổng chạy trực tiếp** | **699** | **PASS** |

## 5. Giới hạn

- Không có test Android thật cho BattleLab; UI smoke chạy headless trên PC.
- Test phase01/02/03 cũ cần ffmpeg/adb/APK nên không chạy lại tự động.
- Không test network (runtime offline, không có network code).
- Differential chỉ chứng minh GDScript khớp JS reference, không chứng minh đúng game gốc.

Xem thêm `review/full-project-audit/TEST_COVERAGE.md`.
