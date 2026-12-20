# CHANGELOG

## [v0.3.0-audit-baseline] — 2026-12-20

Baseline đầu tiên đưa lên Git (private repo `quyenbe0402/Ninja-Village-Godot`).

### Added
- Khởi tạo Git repo baseline từ trạng thái audit toàn dự án ngày 20/12/2026.
- `.gitignore` loại APK/asset bên thứ ba, build output, video/evidence nặng, Ghidra DB, cache, network capture riêng tư, gói review ZIP; giữ toàn bộ mã nguồn dự án (gồm 11 file nguồn chỉ mục từng bị thiếu trong ZIP review cũ và 4 script `research/collection/recovery02/scripts/`).
- Tài liệu repo: `README.md`, `AGENTS.md`, `docs/PROJECT_STATUS.md`, `docs/ARCHITECTURE.md`, `docs/DEVELOPMENT_HISTORY.md`, `docs/KNOWN_BUGS.md`, `docs/BUILD.md`, `docs/TESTING.md`, `docs/GPT_REVIEW_CONTEXT.md`, `docs/REVIEW_HISTORY.md`, `docs/CHANGELOG.md`.
- Mẫu pull request: `.github/PULL_REQUEST_TEMPLATE.md`.
- Tài liệu kiểm toán toàn dự án trong `review/full-project-audit/` (17 tài liệu + GITHUB_READINESS, SENSITIVE_SCAN_REPORT, gitignore.proposed, SOURCE_MANIFEST.sha256, FINAL_REPORT.md).

### Runtime (có từ trước baseline)
- `research/phase03-c81/godot/`: Godot BattleLab 7 màn + GDScript engine; STRICT (từ chối 6.477 bản ghi) / EXPERIMENTAL (mô phỏng 498 kỹ năng trực tiếp).
- `research/phase03-c81/engine/`: JS reference engine; 88 JS test, 192 GDScript check, UI smoke 14 bước PASS.
- Archived: phase01–04, recovery 01/02 (86 test), phase03.1 (319 test), live-server, gameplay, collection, android checks.
- Legacy: `03-godot/` (remake Ninja Coming 1.0.6 M1–M5) + `tools/`.

### Known issues (không sửa trong baseline)
- G1–G7 do GPT review độc lập báo cáo — xem `docs/KNOWN_BUGS.md`.
