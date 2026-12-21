## Giới hạn hiện tại

Chưa xác minh đầy đủ luật chiến đấu, kinh tế hay tiến trình. Không có cảnh chơi để kiểm thử.

> **Tài liệu lịch sử.** Các chỉ dẫn và trạng thái bên dưới thuộc bản cũ. Xem [phạm vi phục hồi hiện hành](../RESTORATION_BASELINE.md).

# KNOWN_BUGS — Lỗi đã biết

## 2026-12-21 — Lỗi đọc và ghi hồ sơ cục bộ

Đã tái hiện trên `3faf208` và sửa ở nhánh `fix/phase03-save-recovery`. Giá trị `null` trong danh sách đội hình hoặc số trong danh sách trận từng làm giao diện bỏ qua các mục tiếp theo. `playbackSpeed` kiểu object từng gây lỗi ép kiểu. Khi ghi thất bại, giao diện từng có thể báo thành công hoặc hiển thị dữ liệu chưa lưu.

Đã sửa báo động giả khi chạy song song. Godot tạo rồi gỡ `.recovery_mode_lock` giữa hai lần chụp thư mục. SHA-256 của ba file JSON trước và sau trùng nhau. Kiểm tra mới vẫn theo dõi mọi file khác ở thư mục gốc, kể cả `.pending` và `.corrupt`, cùng toàn bộ cây thư mục hồ sơ đối chứng.

Giới hạn còn lại của cơ chế phục hồi

- JSON bị cắt ngang được giữ để kiểm tra khi lưu lại. Ứng dụng không tự suy đoán các phần bị thiếu. Lỗi có thể phục hồi theo từng mục chỉ khi JSON còn phân tích được.
- Bản sao `.corrupt*` nằm cục bộ, có thể chứa lịch sử cũ và chưa có giao diện quản lý. Xóa lịch sử hiện hành không xóa bản sao đã tồn tại. Không đưa file lưu hoặc bản sao vào Git.
- Thử nghiệm đã chặn đường dẫn tạm và kiểm tra file cũ theo byte. Chưa kiểm chứng tình huống mất điện hoặc nhiều tiến trình ghi cùng hồ sơ trên Android.

Cập nhật: 2026-12-20 (Phase 03.3 Stage B–J). Baseline này **không sửa gameplay gốc**; các lỗi dưới đây được ghi lại để review.

## 1. Lỗi lịch sử đã sửa (theo hồ sơ review)

Chi tiết đầy đủ 18 mục (P0-1, P0-2, P1-1, P1-2, R-1…R-12) trong
`review/full-project-audit/KNOWN_BUGS.md`. Tóm tắt: trùng instanceId, trùng lịch hành động,
input không hợp lệ, coverage gộp sai, tiêu thụ trạng thái sai thời điểm, ID ngoài direct lọt nhánh thử nghiệm,
log bị mutate, RNG > 2^32, thiếu phân biệt blocked/applied/triggered — tất cả đã sửa và có test hồi quy.

## 2. Lỗi/giới hạn do GPT review độc lập phát hiện

Các mục dưới đây do reviewer GPT độc lập báo cáo. Trạng thái cập nhật đến Phase 03.2 (2026-12-20).

| # | Lỗi | Mô tả | Trạng thái |
|---|---|---|---|
| G1 | Tất cả 100 trận 3v3 mặc định đều chạm `max_rounds` | Trận 3v3 mặc định (cả hai bên thẻ mặc định) không kết thúc theo HP mà hết số vòng tối đa | INVESTIGATED (Phase 03.1/03.2/03.3) — legacy vẫn tái hiện 100/100 `max_rounds`, 0 death. Đã thêm mô hình tuần tự `SEQUENTIAL_BP_V1` (`EXPERIMENTAL_ONLY`): trên cùng lineup 3v3 mặc định seed 1–100, sequential kết thúc 98 `allies_win` + 2 `enemies_win`, trung bình 4,71 vòng (xem `DEFAULT_3V3_COMPARISON.md`). Không ép winner, không sửa công thức legacy; log mẫu 14 vòng là APK A, không phải C 8.1. Xem `ORIGINAL_COMBAT_INVESTIGATION.md`, `COMBAT_HYPOTHESES.json`, `VIDEO_BATTLE_OBSERVATIONS.json`, `COMBAT_EVIDENCE_PROVENANCE.md` |
| G2 | Năm thẻ không có kỹ năng nhận fallback skill ngoài ý muốn | 5 thẻ không có skill trong dữ liệu vẫn được gán một kỹ năng dự phòng khi dựng trận | RESOLVED — bỏ fallback; 10171–10175 giữ `skills: []` |
| G3 | Kỹ năng phụ thuộc trang bị thiếu dữ liệu trang bị runtime | Engine không có dữ liệu equipment lúc chạy nên các skill cần trang bị không tính đúng | RESOLVED — nạp `EQUIPMENT_DATA.json`, chọn trang bị, tính `gearPower` (INFERRED policy) |
| G4 | Thiếu tích hợp giới tính và điều kiện nhân vật | Chưa lọc áp dụng skill/bond theo gender và eligibility của nhân vật | RESOLVED (Phase 03.2 bổ sung G10) — gender/isNaruto/isCommemSusanooSasuke từ form (INFERRED); override `true` và `false` được ưu tiên; bỏ suy diễn Naruto từ skill type 42; form 15343/15346/16343/16346 `UNRESOLVED`. Xem `CHARACTER_VALIDATION_REPORT.md` |
| G5 | Replay lệch đồng bộ trạng thái | Frame replay không đồng bộ đúng trạng thái (HP/status/power) với event log ở một số thời điểm | RESOLVED — seed status scenario, đồng bộ power/alive/status/outcome theo event |
| G6 | Hạn chế chọn giai đoạn tiến hoá (evolution stage) | Formation/chọn thẻ chưa hỗ trợ đầy đủ các stage tiến hoá | RESOLVED — picker bậc tiến hóa trong formation UI |
| G7 | Hạn chế tải formation đã lưu | Load formation đã lưu không khôi phục đầy đủ thông tin (hero/skill/stage/level) | RESOLVED — danh sách + nút tải; khôi phục root/stage/level/trang bị |
| G8 | Archive review cũ thiếu test dependency của phase archived | ZIP review trước thiếu 11 file nguồn chỉ mục (work/evidence/ghidra scripts) | RESOLVED — gói mới kiểm completeness toàn bộ `research/phase03-c81/` + `MANIFEST.sha256` |
| G9 | Test tự động phá dữ liệu người chơi | `ui_smoke.gd`/`runtime_probe.gd` ghi/xoá `user://formations.json`, `history.json`, `settings.json`; hồ sơ 1 formation/1 history/EXPERIMENTAL bị đổi thành 0/0/STRICT dù test PASSED | RESOLVED (Phase 03.2) — test tự động dùng storage tạm cô lập; không backup/restore; harness sentinel kiểm tra byte-for-byte file thật + test kill bất thường. Xem `SAVE_DATA_ISOLATION_REPORT.md` |
| G10 | Override boolean `false` bị bỏ qua | Hero 10142 `isNaruto=false` vẫn trả `true`; 15117 `isCommemSusanooSasuke=false` vẫn trả `true`; type 42 bị dùng làm bằng chứng Naruto | RESOLVED (Phase 03.2) — override `true`/`false` được ưu tiên; bỏ suy diễn Naruto từ type 42; ghi rõ eligibility chưa giải quyết. Xem `CHARACTER_VALIDATION_REPORT.md` |
| G12 | Báo cáo ghi sai nguồn trận mẫu 14 vòng là C 8.1 | Log trận mẫu 14 vòng trong báo cáo Phase 03.2 bị ghi là của C 8.1, trong khi nguồn gốc là APK A Ninja Coming 1.0.6 | RESOLVED (Phase 03.3 Stage A) — sửa mọi báo cáo; tách APK A / B / C 8.1 / video liên phiên bản; thêm `COMBAT_EVIDENCE_PROVENANCE.md`. Video không phải xác minh trực tiếp C 8.1 |
| G13 | Abort test coi mọi exit khác 0 là đạt | `run_runtime_tests.py` dùng `if expect_zero else True`, nên clean exit, crash biên dịch hay sai signal đều PASS | RESOLVED (Phase 03.3 Stage A) — Linux bắt buộc exit `-9` (SIGKILL) và checkpoint `STORAGE_ABORT_CHECKPOINT_REACHED`; thêm `test_abort_validation.py` 7 test hồi quy âm |
| G14 | Godot `_check_condition` lỗi kiểu `enemy_male` khi enemy là nữ/không rõ gender | Stress 10.000 seed phát hiện GDScript so sánh String `gender` với int `1` gây lỗi `Invalid operands 'String' and 'int'`, làm thiếu sự kiện skip / lệch với JS | FIXED (Phase 03.3 Stage H) — so sánh theo kiểu dữ liệu (`TYPE_INT`/`TYPE_FLOAT`); legacy differential 1200/1200 và sequential stress 10.000/10.000 khớp lại |
| G11 | Hero không hợp lệ vẫn tạo unit | `heroId=999999` tạo unit playable với power 100; không kiểm tra level/trang bị/tiến hoá/formation hỏng | RESOLVED (Phase 03.2) — `validate_formation`/`validate_scenario` trả lỗi có cấu trúc; `run_battle` từ chối trước khi đụng RNG/log; không tạo unit/BP giả. Xem `CHARACTER_VALIDATION_REPORT.md` |

## 3. Giới hạn cốt lõi (không phải regression)

- **0/498 kỹ năng, 0/26 loại có công thức gốc xác minh** — mọi luật hiệu ứng là mô phỏng `EXPERIMENTAL_ONLY`.
- **STRICT** từ chối toàn bộ 6.477 bản ghi.
- Type 13 A/B: 63 ID có `y>0, z=0`; chưa xác định công thức đúng.
- Type 42: runtime không còn coi việc có skill type 42 là bằng chứng Naruto; form 15343/15346/16343/16346 (Father&Son/Fire&Wind) `UNRESOLVED`; Sasuke commem vẫn suy diễn từ skill 22348/chuỗi 15117 (INFERRED).
- Type 2/22 gear ownership: runtime hiện dùng `gearPower` của attacker cho cả 71 skill (đo 71/71 attackerOnly); quyền sở hữu/công thức gốc chưa xác minh (`INFERRED`). Xem `EQUIPMENT_EFFECT_VALIDATION.md`.
- Original combat: chưa rõ công thức sinh trận server/client, giới hạn vòng gốc, xử lý hòa gốc. `LEGACY_SKILL_SIM` vẫn không có va chạm cơ bản; `SEQUENTIAL_BP_V1` (EXPERIMENTAL_ONLY, version 1) có va chạm `min(BP,BP)` với bằng chứng APK A 14/14 + video liên phiên bản 84/84, **không có bằng chứng trận C 8.1 trực tiếp**; không tuyên bố phát lại toàn bộ trận mẫu do opcode chưa map.
- Thứ tự trigger/death/simultaneous elimination chưa xác minh; hòa hai bên cùng chết là quy ước `draw` thử nghiệm. Quy tắc revival, thứ tự active pair/pre-contact/deferred/replacement và safety limit `maxConfrontations` của sequential đều là chính sách `EXPERIMENTAL_ONLY`, không nâng lên `VERIFIED`. Xem `UNKNOWN_COMBAT_MECHANICS.md`.
- Differential test chỉ so JS reference với GDScript port (cùng logic), không chứng minh đúng game gốc.
- Chưa có Android integration test cho BattleLab hiện tại; UI smoke chạy headless trên PC.
- Chưa có save/load trận đang chạy; history chỉ lưu tóm tắt/frames.
- Không có package.json/requirements/version pin; không có CI.

## 4. Ghi chú tái lập

- Giải nén/clone sạch chưa có `.godot/` → chạy `godot --headless --path research/phase03-c81/godot --import` một lần trước khi chạy test GDScript/UI smoke.
- `research/phase03-c81/FAILED_SEEDS.json` failedCount = 0 (10.000 seed); `EXPANDED_FAILED_SEEDS.json` failedCount = 0 (12.000 seed).
