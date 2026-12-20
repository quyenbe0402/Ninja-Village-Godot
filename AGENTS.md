# AGENTS.md — Quy ước làm việc cho mọi agent / reviewer

Repository: `quyenbe0402/Ninja-Village-Godot` (PRIVATE).
Runtime hiện tại: `research/phase03-c81/godot/`. Reference engine: `research/phase03-c81/engine/`.

## 1. Quy tắc bắt buộc

- **Preserve verified original data.** Không sửa dữ liệu gốc đã giải mã (`research/skill-effect-recovery-02/data/decoded_*`, `SKILL_DATABASE_C81.json`, …).
- **Never fabricate original mechanics.** Không thêm công thức/trạng thái chưa có bằng chứng; mọi suy luận ghi nhãn `INFERRED` / `EXPERIMENTAL_ONLY`.
- **Maintain STRICT and EXPERIMENTAL separation.** `STRICT` không được mô phỏng luật chưa xác minh. `EXPERIMENTAL` phải ghi rõ là mô phỏng.
- **Run relevant regression tests after every change.** Tối thiểu: JS tests `research/phase03-c81` và GDScript engine tests; sửa dữ liệu/port thì thêm differential + UI smoke.
- **Update project status after completing a phase.** Cập nhật `docs/PROJECT_STATUS.md` và `docs/CHANGELOG.md`.
- **Record GPT review findings and their resolution.** Ghi vào `docs/REVIEW_HISTORY.md` (bằng chứng, mức độ, trạng thái).
- **Keep commits focused and descriptive.** Một commit = một mục đích; message nêu lý do.
- **Do not commit secrets or private captures.** Không commit `.env`, token, key, keystore, `inspection.private.json`, network capture, log thiết bị cá nhân.
- **Preserve existing user work.** Không xoá/sửa implementation cũ; không reset/rewrite history; không force push.
- **Distinguish experimental behavior from verified behavior.** Nhãn bằng chứng: `VERIFIED_DATA`, `VERIFIED_CODE`, `VERIFIED_GAMEPLAY`, `INFERRED`, `UNKNOWN`.

## 2. Cấm sửa ngoài phạm vi

- Không sửa gameplay/engine trong lúc chỉ làm tài liệu, kiểm toán hoặc hạ tầng repo.
- Không tạo repo public, không push lên remote khác khi chưa được chủ dự án yêu cầu.
- Không commit APK/asset bên thứ ba, video nặng, cache build (`.godot/`, `__pycache__/`, `node_modules/`).

## 3. Nhánh Git

| Nhánh | Mục đích |
|---|---|
| `main` | Baseline đã review, ổn định |
| `develop` | Phát triển/tích hợp hằng ngày |
| `feature/*` | Tính năng mới |
| `fix/*` | Sửa lỗi |
| `research/*` | Thử nghiệm nghiên cứu |

Quy trình: tạo nhánh từ `develop` → commit nhỏ → PR vào `develop` (mẫu: `.github/PULL_REQUEST_TEMPLATE.md`) → review → merge. Không bật auto-merge.
Tag baseline đầu tiên: `v0.3.0-audit-baseline`.

## 4. Kiểm tra nhanh trước khi commit

```bash
cd research/phase03-c81 && node --test tests/*.test.mjs
GODOT=/home/hieu/tools/Godot_v4.8-stable_linux.x86_64
$GODOT --headless --path research/phase03-c81/godot --import
$GODOT --headless --path research/phase03-c81/godot --script tests/engine_tests.gd
$GODOT --headless --path research/phase03-c81/godot res://tests/ui_smoke.tscn
```

Xem `docs/TESTING.md` cho các bộ test archived và `docs/BUILD.md` cho yêu cầu môi trường.

## 5. Tài liệu tham chiếu

- `docs/PROJECT_STATUS.md` — trạng thái và giới hạn đã biết.
- `docs/ARCHITECTURE.md` — kiến trúc runtime/engine/dữ liệu.
- `docs/KNOWN_BUGS.md` — lỗi đã biết, gồm phát hiện của GPT review độc lập.
- `docs/REVIEW_HISTORY.md` — lịch sử review và kết quả xử lý.
- `review/full-project-audit/` — 17 tài liệu kiểm toán toàn dự án (nguồn tham chiếu chi tiết).
