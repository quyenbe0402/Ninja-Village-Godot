# GPT_REVIEW_CONTEXT — Hướng dẫn review độc lập

## 1. Mục tiêu gói này

Cho phép reviewer độc lập (GPT) kiểm tra **toàn bộ** dự án Ninja-Village-Godot: mã nguồn thực, dữ liệu, test, cấu hình, lịch sử phát triển và các báo cáo của mọi phase, không chỉ phase mới nhất.

## 2. Bản đồ đọc đề xuất

1. `PROJECT_TREE.md` + `PROJECT_ARCHITECTURE.md` — bố cục và kiến trúc.
2. `CURRENT_IMPLEMENTATION_STATUS.md` — runtime hiện tại là gì, đã chạy test gì.
3. `SOURCE_CODE_INDEX.md` — tra từng file (ngôn ngữ, dòng, mục đích, hàm, phụ thuộc, trạng thái, phase, runtime).
4. `BATTLE_ENGINE_INDEX.md` + `SKILL_ENGINE_INDEX.md` + `DATABASE_INDEX.md` — engine, skill, dữ liệu.
5. `TEST_COVERAGE.md` + `KNOWN_BUGS.md` + `UNKNOWN_MECHANICS.md` — bằng chứng, lỗi, điều chưa biết.
6. `DEVELOPMENT_HISTORY.md` + `PHASE_HISTORY.md` — lịch sử.
7. `DUPLICATE_CODE_REPORT.md` + `UNUSED_CODE_REPORT.md` + `TECHNICAL_DEBT.md` — trùng lặp, code không dùng, nợ kỹ thuật.
8. `GITHUB_READINESS.md` — trạng thái Git và đề xuất repo.

## 3. Trạng thái thực tế cần lưu ý

- **Runtime hiện tại**: `research/phase03-c81/godot/` (Godot 4.8, 7 màn, GDScript engine). Đây là nơi reviewer nên đọc kỹ nhất.
- **Reference engine**: `research/phase03-c81/engine/` (ESM JavaScript). GDScript port 1:1; differential 1.200 fixture khớp 6 trường.
- **Tiền thân**: `research/skill-effect-recovery-02/` (engine 02.2 + 86 test), `phase03.1/` (TS engine + 319 test), `phase03/`, `phase02/`, `phase01/`.
- **Nhánh remake UI khác**: `03-godot/` (Ninja Coming 1.0.6, M1–M5, APK legacy 68 MB). Không phải BattleLab hiện tại.
- **Không có Git history** (chưa init repo); lịch sử dựng lại từ báo cáo + mtime.
- **Không có công thức chiến đấu gốc nào được xác minh** (0/498 skill, 0/26 loại). STRICT từ chối 6.477 bản ghi; EXPERIMENTAL mô phỏng 498 direct. Đừng hiểu nhầm "498/498 coverage" là đúng game gốc — mức 6 (original verified) là 0%.

## 4. Kiểm tra nhanh (không cần APK/network)

```bash
cd "$HOME/Dự án/Ninja-Village-Godot"

# JS tests (runtime reference)
cd research/phase03-c81 && node --test tests/*.test.mjs        # 88/88 PASS

# Godot engine tests (chạy --import một lần nếu giải nén sạch, vì archive không có cache .godot/)
cd godot && /home/hieu/tools/Godot_v4.8-stable_linux.x86_64   --headless --path . --import   # sinh class cache lần đầu
/home/hieu/tools/Godot_v4.8-stable_linux.x86_64   --headless --path . --script tests/engine_tests.gd            # 192 checks, 0 failures

# Godot UI smoke
timeout 60 /home/hieu/tools/Godot_v4.8-stable_linux.x86_64   --headless --path . res://tests/ui_smoke.tscn                 # PASSED

# Archived regression (optional)
cd ../../skill-effect-recovery-02 && node --test tests/*.test.mjs  # 86/86 PASS
cd ../phase03.1 && node tests/core.mjs && node tests/app.mjs && node tests/hardening.mjs  # 319 PASS
```

## 5. Câu hỏi review trọng tâm

1. Engine GDScript (`godot/scripts/engine/`) có thực sự khớp JS reference về logic/edge case, hay differential fixture bỏ sót nhánh?
2. Validate input/schedule/instanceId có kín lỗ (trùng ID, side/round/unitId sai, power âm/không hữu hạn, maxRounds biên, extraAction)?
3. Trạng thái và thứ tự xử lý skill (blocked/consumed/trigger/death/revive/debt) có nhất quán với tài liệu `UNKNOWN_MECHANICS` (không âm thầm khẳng định điều UNKNOWN)?
4. Mức độ trung thực của coverage/audit: 498/498 tested có thực sự là kết quả hành động thật, 0/498 verified có bị báo cáo nhầm không?
5. Rủi ro bảo mật/riêng tư: file private, đường dẫn tuyệt đối, dữ liệu mạng, license/fan-game.
6. Cấu trúc repo/Git readiness: `.gitignore` đề xuất có thiếu gì không; có nên tách archive bằng chứng nặng ra ngoài không.
7. Chất lượng UI/replay/tests: UI smoke có đủ bao phủ luồng người dùng thực tế không.

## 6. Phạm vi gói archive và giới hạn

- Archive `NinjaVillage-FULL-SOURCE-REVIEW.zip` gồm mã nguồn dự án, dữ liệu cần thiết, test, fixture, cấu hình, tài liệu/báo cáo, manifest; **không** gồm APK gốc/APK build, video lớn, cache build, `node_modules`, `.godot`, Ghidra DB, dữ liệu private.
- Một số bằng chứng nặng (video, ảnh frame, APK, ZIP review cũ, pseudo-C, thư viện trong `work/`) vẫn còn trong dự án gốc theo đúng yêu cầu "không xoá"; nếu cần review chúng, xem tại chỗ hoặc yêu cầu gói bổ sung.
- Mọi số liệu test trong gói này được chạy lại ngày 2026-12-20 (trừ các báo cáo stress/differential ghi rõ là "lưu sẵn").

## 7. Quy ước nhãn trạng thái

- `ACTIVE`: runtime hiện tại / reference engine / tooling hiện tại.
- `LEGACY`: chạy được nhưng không thuộc runtime hiện tại.
- `ARCHIVED`: giữ làm bằng chứng lịch sử.
- `EXPERIMENTAL`: bản thử nghiệm hoặc luật mô phỏng chưa xác minh.
- `DEPRECATED`: được thay thế hoàn toàn (không xoá).
