> **Tài liệu lịch sử.** Các chỉ dẫn và trạng thái bên dưới thuộc bản cũ. Xem [phạm vi phục hồi hiện hành](../RESTORATION_BASELINE.md).

# GPT_REVIEW_CONTEXT — Ngữ cảnh cho review độc lập

## 1. Phạm vi repo

Repo private `quyenbe0402/Ninja-Village-Godot` chứa **mã nguồn dự án, dữ liệu C 8.1 cần thiết, fixtures, test, tài liệu/báo cáo mọi phase và tài liệu kiểm toán**. Không chứa APK/asset bên thứ ba, build output, video/evidence nặng, Ghidra DB, cache hoặc network capture riêng tư (xem `.gitignore`).

## 2. Bản đồ đọc

1. `README.md` → `docs/PROJECT_STATUS.md` → `docs/ARCHITECTURE.md`.
2. `research/phase03-c81/godot/` — runtime hiện tại (đọc kỹ nhất): `scripts/engine/`, `scripts/ui/`, `scripts/app_state.gd`, `data/`, `fixtures/`, `tests/`.
3. `research/phase03-c81/engine/` — JS reference engine.
4. `docs/KNOWN_BUGS.md` — lỗi đã biết + 7 giới hạn GPT review trước báo cáo.
5. `docs/TESTING.md`, `docs/BUILD.md`, `docs/REVIEW_HISTORY.md`, `docs/CHANGELOG.md`, `docs/DEVELOPMENT_HISTORY.md`.
6. `review/full-project-audit/` — 17 tài liệu kiểm toán chi tiết toàn dự án (source index 283 file, module deps, DB index, battle/skill engine index, test coverage, unknown mechanics, duplicate/unused code, technical debt).

## 3. Trạng thái cần lưu ý

- **Runtime**: `research/phase03-c81/godot/` (Godot 4.8, 7 màn, GDScript engine port 1:1 từ JS reference).
- **Reference**: `research/phase03-c81/engine/` (ESM); differential 1.200 fixture khớp 6 trường.
- **Tiền thân archived**: `skill-effect-recovery-01/02` (86 test), `phase03.1/` (319 test), `phase03/`, `phase02/`, `phase01/`.
- **Legacy khác**: `03-godot/` (remake UI Ninja Coming 1.0.6 M1–M5).
- **0/498 skill, 0/26 loại có công thức gốc xác minh**; STRICT từ chối 6.477/6.477; EXPERIMENTAL mô phỏng 498 direct.
- 283 file nguồn chỉ mục (31.182 dòng) + 4 script bổ sung trong `research/collection/recovery02/scripts/`.

## 4. Kiểm tra nhanh

```bash
cd research/phase03-c81 && node --test tests/*.test.mjs
GODOT=/home/hieu/tools/Godot_v4.8-stable_linux.x86_64
$GODOT --headless --path research/phase03-c81/godot --import
$GODOT --headless --path research/phase03-c81/godot --script tests/engine_tests.gd
$GODOT --headless --path research/phase03-c81/godot res://tests/ui_smoke.tscn
```

## 5. Câu hỏi trọng tâm

1. GDScript engine có khớp JS reference về edge case, hay differential bỏ sót nhánh?
2. Validate input/schedule/instanceId có kín lỗ?
3. Thứ tự xử lý trạng thái/trigger/death/revive có nhất quán với `UNKNOWN_MECHANICS`?
4. Các lỗi G1–G7 trong `docs/KNOWN_BUGS.md` — tái hiện và xác định nguyên nhân.
5. Dữ liệu/fixtures runtime có đủ để chạy offline từ clone sạch?
6. Rủi ro bảo mật/riêng tư còn lại (đường dẫn `/home/hieu`, IP LAN/công khai trong báo cáo cũ).
