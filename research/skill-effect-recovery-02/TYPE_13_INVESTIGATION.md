# Điều tra loại kỹ năng 13

Ngày: 2026-12-19. Bằng chứng dùng bảng C 8.1 đã giải mã (`VERIFIED_DATA`), ánh xạ hiển thị (`VERIFIED_CODE`, chỉ hiển thị) và mô phỏng thử nghiệm. Không có công thức chiến đấu gốc nào được xác minh.

## 1. Dữ liệu quan sát

- Có đúng 63 ID trực tiếp thuộc loại 13.
- Tất cả 63 ID có `y > 0`; `y` từ 7 đến 19.
- Tất cả 63 ID có `z = 0`; `x` từ 16 đến 35.
- Ánh xạ hiển thị client là `x, y, y` (`display_args`, nhánh VA `0x858ad8`; nguồn Phase 01/02: `SKILL_PARAMETER_MAPPING.json`, `getSkill 0x858804`).
- Mẫu bắt buộc **21004**: `x=35, y=15, z=0`; tên `Koka S.`; mô tả mẫu: tăng BP bản thân `y%`, giảm BP kẻ địch hiện tại theo tham số thứ ba.
- Vì client hiển thị tham số thứ ba bằng `y`, còn dữ liệu thô có `z=0`, tồn tại hai giả thuyết cho phần giảm BP địch. Không có bằng chứng trận đấu C 8.1 để chọn.

## 2. Hai mô hình tách biệt

- **MODEL A**: giảm BP địch dùng `y` (`x%` cơ hội; bản thân tăng `y%` theo BP hiện tại; địch giảm `y%` theo BP hiện tại).
- **MODEL B (mặc định hiện tại)**: giảm BP địch dùng `z` (với 63 ID, `z=0`, nên phần giảm BP địch bằng 0).
- Cả hai đều là `EXPERIMENTAL_ONLY`; engine mặc định MODEL B, MODEL A chỉ bật khi truyền tường minh `type13Model: 'A'`. Cả hai đều bị `STRICT` từ chối (`UNSUPPORTED`).

## 3. So sánh có kiểm soát

Kịch bản 1000 BP đối 1000 BP, roll thành công (script 0), không tác động khác:

| Mô hình | Ban đầu (self/enemy) | Sau tự tăng | Sau giảm địch | Kết quả (self/enemy) |
|---|---|---|---|---|
| MODEL A (`y=15`) | 1000 / 1000 | 1150 | -150 | **1150 / 850** |
| MODEL B (`z=0`, mặc định) | 1000 / 1000 | 1150 | 0 | **1150 / 1000** |
| Chênh lệch A vs B | — | 0 | -150 | **-150 BP địch** |

Kịch bản đổi BP ban đầu cho 21004:

| Kịch bản | Ban đầu | MODEL A | MODEL B | Chênh lệch địch |
|---|---|---|---|---|
| Bằng nhau | 1000 / 1000 | 1150 / 850 | 1150 / 1000 | -150 |
| Bản thân thấp hơn | 500 / 1500 | 575 / 1275 | 575 / 1500 | -225 |
| Bản thân cao hơn | 1500 / 500 | 1725 / 425 | 1725 / 500 | -75 |

Với cả 63 ID ở kịch bản 1000/1000 và roll thành công:

- Self sau tăng: `1000 + 10*y` cho cả A và B.
- MODEL A: enemy sau giảm `1000 - 10*y`; tổng mức giảm của 63 ID = 7433.7 BP.
- MODEL B: enemy sau = 1000 cho cả 63 ID (tổng giảm 0).
- Dữ liệu đầy đủ 63 ID: `reports/TYPE_13_MODEL_COMPARISON.json`.

## 4. Bằng chứng ủng hộ / phản bác và độ chắc chắn

**Ủng hộ MODEL A (INFERRED):**
- `y` dương ở cả 63 ID, `z=0` ở cả 63 ID. Nếu dùng `z`, phần giảm BP trong mô tả luôn bằng 0 ở mọi ID trực tiếp, trong khi mô tả vẫn nói có giảm BP địch.
- Client hiển thị `x, y, y`, tức tham số thứ ba trong mô tả chính là `y`; người chơi thấy cùng một giá trị `y` cho tăng bản thân và giảm địch.

**Ủng hộ MODEL B hoặc chống MODEL A (INFERRED/UNKNOWN):**
- Dữ liệu thô dùng trường `z` riêng; `z=0` có thể là giá trị gốc có chủ đích hoặc dữ liệu thiếu/không dùng.
- Không có mã chiến đấu C 8.1 nào tính hiệu ứng loại 13; không có replay/video C 8.1 xác định được loại 13.
- Ánh xạ `x,y,y` đã được xác minh là lỗi/đặc điểm hiển thị, không chứng minh công thức chiến đấu.

**Kết luận:** Không đủ bằng chứng chọn A hay B. MODEL B vẫn là mặc định để không thay đổi hành vi đã có. Không mô hình nào là công thức gốc đã xác minh.

## 5. Còn chưa rõ

Nguồn gốc của `z=0`, đơn vị và làm tròn, thứ tự áp dụng tăng bản thân/giảm địch, giới hạn BP tối thiểu, tương tác miễn nhiễm/counter, và liệu server C 8.1 có dùng trường khác ngoài `skill.enc` hay không. Cần replay thật hoặc dữ liệu quan sát C 8.1 có skill loại 13 để phân biệt A/B.
