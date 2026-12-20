# PHASE_HISTORY — Lịch sử theo phase

| Phase | Thư mục | Nội dung | Kết quả/bằng chứng | Trạng thái |
|---|---|---|---|---|
| Phase 00 — Remake pipeline | `00-nguon/`, `01-boc-tach/`, `02-du-lieu/`, `tools/` | Bóc asset APK 1.0.6, pipeline sinh layout | Hoàn tất; nguồn bất biến | Không phải runtime hiện tại |
| Phase 01 | `research/phase01/` | Replay/video evidence, skill registry 1.825 bản ghi, animation feasibility | Có báo cáo + MANIFEST + ZIP; 10 file nguồn | ARCHIVED |
| Phase 02 | `research/phase02/` | So sánh engine, sandbox combat, prototype Godot, animation pipeline | Có báo cáo + ZIP; 22 file nguồn | ARCHIVED |
| Phase 03 | `research/phase03/` | Engine TypeScript core/rules/stats, app HTML, Android BattleLab | Có báo cáo + ZIP; 22 file nguồn | ARCHIVED |
| Phase 03.1 | `research/phase03.1/` | Hardening edge cases, effect groups, unlock fix | 319 test (42+4+273) PASS; 31 file nguồn | ARCHIVED |
| Phase 03 Android probe | `research/phase03-android/` | Kiểm tra runtime Android/BattleLab | Có kết quả/APK riêng; 9 file nguồn | ARCHIVED |
| Phase 04A | `research/phase04/` | Prototype offline persistence/profile | 2 file nguồn, thử nghiệm | EXPERIMENTAL — dừng |
| Skill Effect Recovery 01 | `research/skill-effect-recovery-01/` | Giải mã bảng `.enc`, phục hồi 498 kỹ năng trực tiếp, engine JS | Báo cáo + ZIP; 22 file nguồn | ARCHIVED |
| Skill Effect Recovery 02 / 02.1 / 02.2 | `research/skill-effect-recovery-02/` | Audit 6.477 ID, multi-turn, type 13, hardening P0/P1, stress 10k/40k | 86 test PASS; 40 file nguồn | ARCHIVED — tiền thân engine hiện tại |
| Live-Server Research 01/02 | `research/live-server*` | Phân tích config/server/packet offline | 5 file nguồn/nhánh (02 verified) | ARCHIVED |
| Gameplay Reference / Runtime / Collection / Android Client Check | `research/gameplay-*`, `collection/`, `android-client-check/` | Bằng chứng gameplay, bộ sưu tập thẻ, kiểm tra client Android | Báo cáo + evidence; không phải runtime | ARCHIVED |
| Phase 03 — C 8.1 integration (CURRENT) | `research/phase03-c81/` | GDScript engine + Godot BattleLab + differential tests | Runtime hiện tại; 73 file nguồn; 88 JS test + 192 check + UI smoke PASS | ACTIVE |

## Ghi chú phân loại

- **ACTIVE**: `research/phase03-c81/godot/` (runtime) và `research/phase03-c81/engine/` (reference).
- **LEGACY**: `03-godot/` + `tools/` — bản dựng lại giao diện v1.0.6, chạy được nhưng không còn là runtime của BattleLab.
- **ARCHIVED**: các phase 01–04, recovery 01/02, live-server, gameplay, collection, android checks — giữ nguyên làm bằng chứng lịch sử, không bị xoá.
- **EXPERIMENTAL**: Phase 04A prototype; mọi luật chiến đấu trong engine hiện tại cũng gắn nhãn `EXPERIMENTAL_ONLY`.

## Kiểm tra chéo tài liệu

- `README.md` mô tả nhánh remake 03-godot (M1–M5) — không phải BattleLab hiện tại.
- Trạng thái mới nhất nằm trong `research/phase03-c81/DIFFERENTIAL_TEST_RESULTS.json`, báo cáo `research/skill-effect-recovery-02/PHASE_02_2_REPORT.md` và gói audit này.
