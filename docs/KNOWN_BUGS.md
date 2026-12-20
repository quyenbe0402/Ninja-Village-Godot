# KNOWN_BUGS — Lỗi đã biết

Cập nhật: 2026-12-20. Baseline này **không sửa gameplay**; các lỗi dưới đây được ghi lại để review.

## 1. Lỗi lịch sử đã sửa (theo hồ sơ review)

Chi tiết đầy đủ 18 mục (P0-1, P0-2, P1-1, P1-2, R-1…R-12) trong
`review/full-project-audit/KNOWN_BUGS.md`. Tóm tắt: trùng instanceId, trùng lịch hành động,
input không hợp lệ, coverage gộp sai, tiêu thụ trạng thái sai thời điểm, ID ngoài direct lọt nhánh thử nghiệm,
log bị mutate, RNG > 2^32, thiếu phân biệt blocked/applied/triggered — tất cả đã sửa và có test hồi quy.

## 2. Lỗi/giới hạn do GPT review độc lập phát hiện (CHƯA SỬA)

Các mục dưới đây do reviewer GPT độc lập báo cáo. Chưa được sửa trong baseline này; cần tái hiện bằng test trước khi sửa.

| # | Lỗi | Mô tả | Trạng thái |
|---|---|---|---|
| G1 | Tất cả 100 trận 3v3 mặc định đều chạm `max_rounds` | Trận 3v3 mặc định (cả hai bên thẻ mặc định) không kết thúc theo HP mà hết số vòng tối đa | INVESTIGATED (Phase 03.1) — tái hiện 100/100; nguyên nhân: policy giảm % BP hiện tại + roll xác suất + 10 vòng + thiếu ordinary attack xác minh. Không bịa công thức/không ép winner |
| G2 | Năm thẻ không có kỹ năng nhận fallback skill ngoài ý muốn | 5 thẻ không có skill trong dữ liệu vẫn được gán một kỹ năng dự phòng khi dựng trận | RESOLVED — bỏ fallback; 10171–10175 giữ `skills: []` |
| G3 | Kỹ năng phụ thuộc trang bị thiếu dữ liệu trang bị runtime | Engine không có dữ liệu equipment lúc chạy nên các skill cần trang bị không tính đúng | RESOLVED — nạp `EQUIPMENT_DATA.json`, chọn trang bị, tính `gearPower` (INFERRED policy) |
| G4 | Thiếu tích hợp giới tính và điều kiện nhân vật | Chưa lọc áp dụng skill/bond theo gender và eligibility của nhân vật | RESOLVED — gender/isNaruto/isCommemSusanooSasuke từ form (INFERRED), cho phép ghi đè |
| G5 | Replay lệch đồng bộ trạng thái | Frame replay không đồng bộ đúng trạng thái (HP/status/power) với event log ở một số thời điểm | RESOLVED — seed status scenario, đồng bộ power/alive/status/outcome theo event |
| G6 | Hạn chế chọn giai đoạn tiến hoá (evolution stage) | Formation/chọn thẻ chưa hỗ trợ đầy đủ các stage tiến hoá | RESOLVED — picker bậc tiến hóa trong formation UI |
| G7 | Hạn chế tải formation đã lưu | Load formation đã lưu không khôi phục đầy đủ thông tin (hero/skill/stage/level) | RESOLVED — danh sách + nút tải; khôi phục root/stage/level/trang bị |
| G8 | Archive review cũ thiếu test dependency của phase archived | ZIP review trước thiếu 11 file nguồn chỉ mục (work/evidence/ghidra scripts) | RESOLVED — gói mới kiểm completeness toàn bộ `research/phase03-c81/` + `MANIFEST.sha256` |

## 3. Giới hạn cốt lõi (không phải regression)

- **0/498 kỹ năng, 0/26 loại có công thức gốc xác minh** — mọi luật hiệu ứng là mô phỏng `EXPERIMENTAL_ONLY`.
- **STRICT** từ chối toàn bộ 6.477 bản ghi.
- Type 13 A/B: 63 ID có `y>0, z=0`; chưa xác định công thức đúng.
- Type 42: chỉ nhận Naruto `isNaruto === true` / Sasuke commem; biến thể khác UNKNOWN.
- Thứ tự trigger/death/simultaneous elimination chưa xác minh; hòa hai bên cùng chết quy ước `draw`.
- Differential test chỉ so JS reference với GDScript port (cùng logic), không chứng minh đúng game gốc.
- Chưa có Android integration test cho BattleLab hiện tại; UI smoke chạy headless trên PC.
- Chưa có save/load trận đang chạy; history chỉ lưu tóm tắt/frames.
- Không có package.json/requirements/version pin; không có CI.

## 4. Ghi chú tái lập

- Giải nén/clone sạch chưa có `.godot/` → chạy `godot --headless --path research/phase03-c81/godot --import` một lần trước khi chạy test GDScript/UI smoke.
- `research/phase03-c81/FAILED_SEEDS.json` failedCount = 0 (10.000 seed); `EXPANDED_FAILED_SEEDS.json` failedCount = 0 (12.000 seed).
