> **Tài liệu lịch sử.** Các chỉ dẫn và trạng thái bên dưới thuộc bản cũ. Xem [phạm vi phục hồi hiện hành](../RESTORATION_BASELINE.md).

# DEVELOPMENT_HISTORY — Lịch sử phát triển

Dự án chưa có Git history trước baseline này; lịch sử dựng lại từ báo cáo/nhật ký từng phase (16–20/12/2026).

| Giai đoạn | Thời gian | Nội dung | Sản phẩm chính |
|---|---|---|---|
| Phase 00 — Remake pipeline | trước 16/12 | Bóc APK Ninja Coming 1.0.6, đổi tên 1.009 asset, pipeline sinh layout | `00-nguon/`, `01-boc-tach/`, `02-du-lieu/`, `tools/` (không commit lên Git) |
| Phase 01 | 16/12 | Replay trận mẫu, registry kỹ năng 1.825 bản ghi, phân tích video | `research/phase01/` |
| Phase 02 | 16–17/12 | So sánh engine, sandbox combat, prototype Godot | `research/phase02/` |
| Phase 03 | 17/12 | Engine TypeScript (core/rules/stats), app HTML, Android BattleLab | `research/phase03/` |
| Phase 03.1 | 17/12 | Hardening edge cases, nhóm hiệu ứng, browser test (319 test) | `research/phase03.1/` |
| Phase 03 Android / live-server / gameplay / collection / Android client check | 17–18/12 | Nghiên cứu runtime Android, server/config, gameplay, bộ sưu tập, client | `research/*` tương ứng |
| Phase 04A | 18/12 | Prototype profile/offline persistence (dừng) | `research/phase04/` |
| Skill Effect Recovery 01 | 18–19/12 | Giải mã bảng `.enc`, 498 kỹ năng trực tiếp, 26 loại, engine JS đầu tiên | `research/skill-effect-recovery-01/` |
| Skill Effect Recovery 02 | 19/12 | Audit 6.477 ID, multi-turn, type 13 A/B, localization VN | `research/skill-effect-recovery-02/` |
| Recovery 02.1 | 19/12 | Sửa findings review: instanceId, consumed state, coverage trung thực, stress 10k | `PHASE_02_1_REWORK_REPORT.md` |
| Recovery 02.2 | 19/12 | Hardening P0/P1, validate schedule/input, stress 10k + 40k invalid | `PHASE_02_2_REPORT.md`, 86 test |
| Phase 03 — C 8.1 integration | 19/12 | Port engine JS sang GDScript, BattleLab Godot 7 màn, 1.200 fixture differential, UI smoke | `research/phase03-c81/` (**runtime hiện tại**) |
| Full Project Audit Prep | 20/12 | 17 tài liệu kiểm toán + archive source review + Git readiness | `review/full-project-audit/` |
| Git baseline | 20/12 | Khởi tạo repo private, `.gitignore`, docs, commit baseline, nhánh `main`/`develop`, tag `v0.3.0-audit-baseline` | Repo `quyenbe0402/Ninja-Village-Godot` |
| Phase 03.1 — Runtime Integration Rework | 20/12 | Sửa G2–G7 (fallback skill, equipment runtime, gender/identity, replay sync, evolution stage, load formation), probe G1–G7, E2E UI test, đóng gói đầy đủ | `review/phase03-1-runtime-fixes/`, `NinjaVillage-C81-Runtime-Fixes-review.zip` |

| Phase 03.2 — Runtime Corrections & Combat Research | 20/12 | Sửa G9 (storage test cô lập + sentinel), G10 (override true/false), G11 (validate formation); kiểm chứng 71 skill trang bị; điều tra combat gốc (log mẫu + 84 cặp video) | `review/phase03-2-runtime-corrections/`, `SAVE_DATA_ISOLATION_REPORT.md`, `CHARACTER_VALIDATION_REPORT.md`, `EQUIPMENT_EFFECT_VALIDATION.md`, `ORIGINAL_COMBAT_INVESTIGATION.md`, `COMBAT_HYPOTHESES.json`, `VIDEO_BATTLE_OBSERVATIONS.json` |

Chi tiết theo phase: `review/full-project-audit/DEVELOPMENT_HISTORY.md`, `PHASE_HISTORY.md`.
