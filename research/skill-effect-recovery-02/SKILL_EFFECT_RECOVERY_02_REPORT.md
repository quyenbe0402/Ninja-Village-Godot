# SKILL_EFFECT_RECOVERY_02 — Báo cáo tổng hợp

Ngày: 2026-12-19. Thư mục làm việc: `research/skill-effect-recovery-02/` (giữ nguyên Phase 01). Mọi hoạt động offline; không gọi server, không sửa APK, save, dữ liệu nguồn hay mã Godot; không trộn dữ liệu phiên bản.

## 1. Hoàn thành

- Đọc và tích hợp `Ninja-C81-Skill-01-review.zip` (`REVIEW.md`, `CODEX_NEXT.md`, `skill01.patch`, 16 test review), giữ nguyên dữ liệu/báo cáo Phase 01.
- Tái hiện mốc: 28/28 test gốc đạt; 16 test review trước vá 2/16 đạt; sau vá 44/44 đạt.
- Sửa và kiểm chứng các lỗi review: chặn ID ngoài direct, nhận diện Naruto, object input, log bất biến, poison/buff, replay đầu vào, sai phase, hiển thị VN type 38, thiếu kỹ năng, giới hạn RNG.
- Xây dựng mô phỏng chiến đấu nhiều lượt tất định (`engine/battle_sim.mjs`) trong `EXPERIMENTAL`, giữ `STRICT` mặc định.
- Hoàn tất điều tra 63 ID loại 13 với hai mô hình A/B tách biệt, gồm 21004; giữ mặc định B (`z`).
- Audit thực tế 6.477 bản ghi `STRICT`, 5.979 ID ngoài direct `EXPERIMENTAL`, 498 ID trực tiếp (execution + multi-turn); xuất đủ JSON coverage/audit/matrix.
- Đối chiếu bằng chứng gameplay cục bộ, lập ma trận tương tác trạng thái, báo cáo trigger, điều chưa rõ, hồi quy, changelog, log trận mẫu và so sánh trước/sau.
- Đóng gói `SKILL_EFFECT_RECOVERY_02-review.zip` kèm SHA-256; đã kiểm tra giải nén sạch và chạy lại test.

## 2. Lỗi đã sửa

| Lỗi / yêu cầu | Trạng thái sau sửa | Test |
|---|---|---|
| 1.737 ID ngoài direct vào nhánh thử nghiệm | Chặn theo registry, từ chối trước RNG/state | R01–R03, R14, audit 5.979 |
| Tsunade 10106/15106 bị nhận nhầm là Naruto | Chỉ nhận `isNaruto === true` | R04, R05, SIM-10 |
| Object đầu vào ghi đè dữ liệu chuẩn | Luôn tra canonical ID | R03, audit object |
| Log lịch sử bị sửa khi poison/buff đổi | `structuredClone` snapshot | R06, R07, SIM-13 |
| Replay/phase/thiếu kỹ năng/hiển thị VN 38 | Kiểm tra đầu vào, chặn sai phase, giữ 2 dấu `%`, log ID thiếu | R08–R12 |
| Tham chiếu kỹ năng / RNG > 2^32 | Kiểm tra hai chiều; chặn giới hạn an toàn | R15, R16 |
| Thiếu phân biệt blocked/applied/triggered | Thêm outcome, bộ đếm, `didApply`; giữ mảng `applied` tương thích | SIM-03..18 |
| Chưa có mô phỏng nhiều lượt | Thêm vòng đời trạng thái, debt, death/revive, trigger | 18 test SIM |

## 3. Kết quả kiểm thử

| Bộ | Kết quả | Log |
|---|---:|---|
| Bộ hiện tại (gốc + review + Phase 02) | **69/69 PASS, 0 FAIL** | `logs/phase02_all_tests.txt` |
| Mô phỏng nhiều lượt mới | 18/18 PASS | `logs/phase02_multiturn.txt` |
| Loại 13 A/B mới | 4/4 PASS | `logs/phase02_type13.txt` |
| Audit/coverage mới | 3/3 PASS | `logs/phase02_all_tests.txt` |
| Hồi quy Phase 03.1 core/app/hardening | **319/319 PASS** (42 + 4 + 273) | `logs/phase03_1_*.txt` |
| Mốc 28 gốc / 2-16 trước vá / 44 sau vá | Đạt mốc | `logs/original_28.txt`, `logs/review01_before.txt`, `logs/review01_after.txt` |

Không chạy: tích hợp Godot, chơi thật Android/UWP, server thật, phân tích lại khung hình video; lý do trong `REGRESSION_TEST_RESULTS.md`.

## 4. Độ phủ kỹ năng (498 direct, 26 loại)

| Mức | Số lượng | Tỷ lệ |
|---|---:|---:|
| 1. Có dữ liệu | 498/498 | 100% |
| 2. Mô tả đã resolve | 498/498 | 100% |
| 3. Có kế hoạch thực thi | 498/498 | 100% |
| 4. Hiệu ứng mô phỏng thành công | 498/498 | 100% |
| 5. Kiểm thử tương tác nhiều lượt | 498/498 | 100% |
| 6. Hành vi gốc xác minh độc lập | **0/498** | 0% |

Lưu ý: kế hoạch thực thi và mô phỏng tự thân không chứng minh hành vi gốc. Chi tiết từng ID: `SKILL_498_AUDIT.json`. Tổng hợp loại: `IMPLEMENTATION_COVERAGE.json`, `SKILL_TYPE_26_MATRIX.json`.

Giới hạn audit:
- STRICT: 6.477/6.477 `UNSUPPORTED`, 0 mutation, 0 RNG, 0 lỗi.
- EXPERIMENTAL non-direct: 5.979/5.979 bị từ chối trước RNG/state, kể cả object giả mạo `inDirectCollection: true`.
- 498 direct: 498 lập được kế hoạch, 498 có tác động trong mô phỏng kiểm soát, 498 được chạy qua kịch bản nhiều lượt; 0 kết quả gốc xác minh.

## 5. Cơ chế gốc đã xác minh và còn thử nghiệm

**Đã xác minh từ Phase 01 (giữ nguyên):** công thức ATK/DEF theo cấp, toughness, hệ số rebirth, bond chia 100, cắt thập phân khi hiển thị (`VERIFIED_CODE`/`VERIFIED_DATA`), 161 ánh xạ hiển thị. **Không có công thức hiệu ứng chiến đấu gốc nào được xác minh: 0/26 loại.**

**Còn EXPERIMENTAL_ONLY:** toàn bộ 26 loại kỹ năng trong engine (trigger, target, công thức mô tả), vòng đời nhiều lượt (seal/silence 2 tick, ninjutsuDisabled/ninjutsuNegated, berserk/immuneNinjutsu, copiedNinjutsu, poison cộng dồn/chặn hồi sinh, counter, nextTurnDebtPct, death/revive/victory/after-battle), MODEL A/B loại 13, RNG LCG bản remake.

**Còn UNKNOWN (chính):** thời hạn/stack/priority gốc, sát thương poison theo lượt, quy tắc copy/negate/counter/immunity gốc, thứ tự trigger/mục tiêu gốc, RNG và làm tròn chiến đấu, công thức loại 13 (y hay z), danh sách biến thể Naruto/Sasuke hợp lệ ngoài dấu hiệu hiện có, schema server/replay đầy đủ. Xem `UNKNOWN_MECHANICS.md`, `STATUS_EFFECT_INTERACTION_MATRIX.json`, `TRIGGER_PRIORITY_REPORT.md`.

## 6. Bằng chứng gameplay

Đã đối chiếu cục bộ, tách phiên bản: replay APK A (14 vòng/39 hành động), 105 quan sát video V1–V8 (84 cặp contact khớp trừ đối xứng, 21 biến đổi khác chưa test), runtime APK C chỉ tới Login v8.1(81041) chưa chơi. Không dùng để nâng bất kỳ công thức nào lên `VERIFIED_GAMEPLAY`. Chi tiết: `GAMEPLAY_EVIDENCE_REPORT.md`.

## 7. Đề xuất giai đoạn kế tiếp

1. **Phase 03: Replay/Gameplay C 8.1 thực tế** — thu thập trận C 8.1 (hoặc log server/replay hợp lệ) có ít nhất một trong các loại 13, 15, 16, 30, 31, 34, 38, 41, 42 để phân biệt mô hình và xác minh thời hạn/trigger; tách hẳn khỏi dữ liệu A.
2. Chỉ khi có bằng chứng trận C 8.1 mới thăng cấp từng luật sang `VERIFIED_GAMEPLAY`/`VERIFIED_CODE`; chưa tích hợp vào Godot chính khi còn 0 công thức gốc xác minh.
3. Bổ sung parser replay C 8.1 nếu lấy được mẫu hợp lệ, đối chiếu từng bước với `BattleSimulator` hiện có.

## 8. Tái lập

Từ thư mục gốc dự án:

```sh
cd "$HOME/Dự án/Ninja-Village-Godot/research/skill-effect-recovery-02"
node --test tests/*.test.mjs
node scripts/phase02_audit.mjs
node scripts/phase02_type13.mjs
node scripts/phase02_examples.mjs
```

Chạy hồi quy Phase 03.1 từ `research/phase03.1`:

```sh
node tests/core.mjs
node tests/app.mjs
node tests/hardening.mjs
```

Gói giải nén sạch không cần cài thêm gói npm; chỉ cần Node.js (đã thử v24.22.3). Dữ liệu cần thiết nằm trong `data/`, `SKILL_DATABASE_C81.json`, `SKILL_PARAMETER_MAPPING.json`.

## 9. Danh sách tệp bàn giao chính

- Báo cáo: `SKILL_EFFECT_RECOVERY_02_REPORT.md`, `MULTI_TURN_BATTLE_REPORT.md`, `TYPE_13_INVESTIGATION.md`, `GAMEPLAY_EVIDENCE_REPORT.md`, `TRIGGER_PRIORITY_REPORT.md`, `UNKNOWN_MECHANICS.md`, `REGRESSION_TEST_RESULTS.md`, `CHANGELOG.md`.
- Dữ liệu: `SKILL_498_AUDIT.json`, `IMPLEMENTATION_COVERAGE.json`, `SKILL_TYPE_26_MATRIX.json`, `STATUS_EFFECT_INTERACTION_MATRIX.json`, `MANIFEST.sha256`.
- Mã/test: `engine/` (gồm `battle_sim.mjs`), `tests/` (9 file, 69 test), `scripts/phase02_*.mjs`.
- Log/mẫu: `logs/`, `reports/sample_battle_logs.json`, `reports/before_after_comparisons.json`, `reports/TYPE_13_MODEL_COMPARISON.json`.
- Gói: `SKILL_EFFECT_RECOVERY_02-review.zip` và checksum riêng `SKILL_EFFECT_RECOVERY_02-review.zip.sha256`.
