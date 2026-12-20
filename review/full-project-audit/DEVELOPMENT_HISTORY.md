# DEVELOPMENT_HISTORY — Lịch sử phát triển

Mốc thời gian lấy từ tên phase, báo cáo trong repo và thời điểm sửa file (múi giờ địa phương). Dự án không dùng Git nên không có commit history; lịch sử được dựng lại từ tài liệu/nhật ký từng phase.

| Giai đoạn | Thời gian (theo file/báo cáo) | Nội dung | Sản phẩm chính |
|---|---|---|---|
| Phase 00 | trước 16/12 | Bóc APK Ninja Coming 1.0.6, đổi tên 1.009 asset, định nghĩa nguồn bất biến | `00-nguon`, `01-boc-tach`, `02-du-lieu`, `research/Phase-00-review.zip` |
| Phase 01 | 16/12 | Tái tạo replay trận mẫu, kiểm chứng công thức va chạm, registry kỹ năng, phân tích video | `research/phase01/` (10 file nguồn) |
| Phase 02 | 16–17/12 | So sánh engine, sandbox chiến đấu, prototype Godot, animation pipeline | `research/phase02/` |
| Phase 03 | 17/12 | Engine chiến đấu TypeScript (core/rules/stats), app HTML, Android BattleLab | `research/phase03/` |
| Phase 03.1 | 17/12 | Hardening edge cases, nhóm hiệu ứng kỹ năng, sửa unlock skill, browser test | `research/phase03.1/` (319 test) |
| Phase 03 Android / live-server / gameplay / collection / Android client check | 17–18/12 | Nghiên cứu bổ sung: runtime Android, server/config, dữ liệu gameplay, bộ sưu tập thẻ, kiểm tra client | các thư mục `research/*` tương ứng |
| Phase 04A (prototype) | 18/12 | Profile/offline persistence prototype | `research/phase04/` (2 file) |
| Skill Effect Recovery 01 | 18–19/12 | Phục hồi 498 kỹ năng trực tiếp từ APK C 8.1, giải mã bảng `.enc`, 26 loại kỹ năng, engine JS đầu tiên | `research/skill-effect-recovery-01/` |
| Skill Effect Recovery 02 | 19/12 | Nâng coverage lên 6.477 ID STRICT / 498 direct, audit, multi-turn, type 13 A/B, localization VN | `research/skill-effect-recovery-02/` |
| Recovery 02.1 | 19/12 | Sửa findings review độc lập: instanceId, consumed state, coverage trung thực, stress 10.000 seed | `PHASE_02_1_REWORK_REPORT.md` |
| Recovery 02.2 | 19/12 | Gia cố P0/P1: global instanceId, validate schedule, input validation, stress 10.000 + 40.000 invalid | `PHASE_02_2_REPORT.md`, 86 test |
| Phase 03 — C 8.1 integration | 19/12 | Port engine JS sang GDScript, xây BattleLab Godot 7 màn, 1.200 fixture differential, UI smoke | `research/phase03-c81/` **RUNTIME HIỆN TẠI** |
| Full Project Audit Prep | 20/12 | Tài liệu kiểm toán toàn dự án + gói source review + đánh giá Git readiness | `review/full-project-audit/`, `NinjaVillage-FULL-SOURCE-REVIEW.zip` |

## Ghi chú mức độ hoàn thiện

- **498/498 kỹ năng trực tiếp** có dữ liệu, mô tả, kế hoạch và mô phỏng nhiều lượt; **0/498** hành vi gốc được xác minh độc lập.
- **STRICT** từ chối toàn bộ 6.477 bản ghi (chưa có công thức gốc); **EXPERIMENTAL** mô phỏng 498 kỹ năng trực tiếp.
- Engine hiện tại: **88** test JS (`research/phase03-c81`) + **192** check GDScript + **UI smoke PASSED** (14 bước).
- Các phase trước giữ nguyên làm bằng chứng; không sửa/xoá.
