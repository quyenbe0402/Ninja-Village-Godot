# Những gì đã loại khỏi bản phục hồi

Đối chiếu từng thay đổi từ `586e863` tới `ac420e1` cho thấy 29 đường dẫn khác nhau. Loại các triển khai sau bằng cách chọn tổ tiên phù hợp và tách thư mục Godot. Các mốc trong bảng là mốc lịch sử, có thể tra lại bằng bundle ngoài repo.

| Nguồn GitHub | Phần bị loại khỏi runtime |
|---|---|
| automation/orchestration-phase01 · 0d62b6a | Toàn bộ 11 tệp riêng trong automation-tests/phase01 gồm merge_intervals, priority_queue, checkpoint, kiểm thử, hàng đợi, trạng thái và ghi chú. Nhánh nền không chứa các tệp này. |
| feature/04-collection · 358dfa6 | Phần hành trình của app_state.gd, thẻ xuất phát, lượt chọn, giới hạn ba vị trí, roster.gd, màn collection và tranh ninja_portrait.gd. Tách riêng cách tra cứu chuỗi dạng thẻ. |
| feature/05-village · 128fdd7 | village.gd, làng Vân Sơn, điều hướng và trạng thái làng giả định. |
| feature/06-training · 919ee67 | training.gd và điều kiện cấp, xu, kinh nghiệm, tiến hóa, duyên, cộng sức trang bị. Giữ các bảng nguồn. |
| feature/07-adventure · 2a912a7 | adventure.gd, chín ải, đối thủ, khóa ải, phần thưởng, BP và liên kết chiến dịch trong màn trận đấu, lịch sử và kết quả. |
| feature/08-summon · ac420e1 | summon.gd, giá, chọn ngẫu nhiên không trùng, đếm lượt trả phí và điều kiện sở hữu. |
| Kiểm thử hành trình | journey.gd, summon.gd và cảnh kiểm thử đi kèm chỉ nằm trong lịch sử nhánh tính năng. Không áp dụng các kỳ vọng đó cho bản gốc. |

## Xóa trực tiếp

Đã xóa mã chạy, màn hình, nhân vật thay thế, bản Android, trình xem HTML, bài kiểm thử UI và trình đóng gói demo. Thư mục 03-godot giữ tài nguyên và hàm đọc. Các thư mục app và prototypes còn lại chỉ giữ ảnh, âm thanh và bảng ánh xạ. Chỉ có restoration/godot/project.godot là dự án Godot.

Các trang collection và gameplay-reference là sổ tra cứu. Giữ công cụ trích xuất, báo cáo đo lường, các bảng gốc và mô phỏng chiến đấu độc lập. Các bản cài trên điện thoại và tệp lưu cá nhân không thuộc phạm vi dọn kho.
