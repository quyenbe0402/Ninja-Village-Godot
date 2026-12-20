# REVIEW_HISTORY — Lịch sử review và xử lý

## Phase 03.1 — Godot Runtime Integration Rework (2026-12-20)

Nguồn phát hiện: `docs/KNOWN_BUGS.md` mục 2 (G1–G8) và yêu cầu Phase 03.1. Lưu ý: file `NinjaVillage-Runtime-Audit.zip` không có trên máy tại thời điểm thực hiện; đã tái hiện độc lập bằng `research/phase03-c81/godot/tests/runtime_probe.tscn`.

| # | Phát hiện | Mức độ | Bằng chứng tái hiện | Trạng thái |
|---|---|---|---|---|
| G1 | 100/100 trận 3v3 mặc định chạm `max_rounds` | P1 | `RUNTIME_PROBE_RESULT.json`, engine_tests `_test_default_3v3_diagnostic` | INVESTIGATED — nguyên nhân là policy % BP hiện tại + roll xác suất + không có ordinary attack xác minh; không bịa công thức, không ép winner |
| G2 | 5 thẻ không có skill nhận fallback bịa | P0 | probe G2 (IDs 10171–10175), UI smoke | RESOLVED |
| G3 | Skill phụ thuộc trang bị thiếu dữ liệu runtime | P1 | probe G3 (`gearPower=213` cho item 60), UI smoke | RESOLVED (policy `sum(eattack+edefense)` là INFERRED) |
| G4 | Thiếu gender và điều kiện nhân vật | P1 | probe G4, UI smoke | RESOLVED (identity INFERRED từ dữ liệu form) |
| G5 | Replay lệch đồng bộ trạng thái | P1 | engine_tests replay sync, probe G5, UI smoke | RESOLVED |
| G6 | Chưa chọn được bậc tiến hóa | P1 | probe G6, UI smoke (11100) | RESOLVED |
| G7 | Chưa tải được formation đã lưu | P1 | probe G7 round-trip, UI smoke | RESOLVED |
| G8 | Archive review cũ thiếu file nguồn | P2 | script đóng gói kiểm completeness, `MANIFEST.sha256` | RESOLVED trong repo (11 file nguồn + 18 fixture đã commit); gói `NinjaVillage-C81-Runtime-Fixes-review.zip` tạo local, không commit (theo workflow không bắt buộc ZIP) |

Chi tiết: `review/phase03-1-runtime-fixes/REPORT_VI.md`.
