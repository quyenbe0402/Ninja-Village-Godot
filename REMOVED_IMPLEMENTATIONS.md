# Những gì đã loại khỏi bản phục hồi

Đối chiếu từng thay đổi từ `586e863` tới `ac420e1` cho thấy 29 đường dẫn khác nhau. Loại các triển khai sau bằng cách chọn tổ tiên phù hợp và tách thư mục Godot. Mã và kiểm thử cũ còn tra được trên nhánh gốc. Không xóa nhánh hoặc viết lại lịch sử.

| Nguồn GitHub | Phần bị loại khỏi runtime |
|---|---|
| automation/orchestration-phase01 · 0d62b6a | Toàn bộ 11 tệp riêng trong automation-tests/phase01 gồm merge_intervals, priority_queue, checkpoint, kiểm thử, hàng đợi, trạng thái và ghi chú. Nhánh nền không chứa các tệp này. |
| feature/04-collection · 358dfa6 | Phần hành trình của app_state.gd, thẻ xuất phát, lượt chọn, giới hạn ba vị trí, roster.gd, màn collection và tranh ninja_portrait.gd. Tách riêng cách tra cứu chuỗi dạng thẻ. |
| feature/05-village · 128fdd7 | village.gd, làng Vân Sơn, điều hướng và trạng thái làng giả định. |
| feature/06-training · 919ee67 | training.gd và điều kiện cấp, xu, kinh nghiệm, tiến hóa, duyên, cộng sức trang bị. Giữ các bảng nguồn. |
| feature/07-adventure · 2a912a7 | adventure.gd, chín ải, đối thủ, khóa ải, phần thưởng, BP và liên kết chiến dịch trong màn trận đấu, lịch sử và kết quả. |
| feature/08-summon · ac420e1 | summon.gd, giá, chọn ngẫu nhiên không trùng, đếm lượt trả phí và điều kiện sở hữu. |
| Kiểm thử hành trình | journey.gd, summon.gd và cảnh kiểm thử đi kèm chỉ nằm trong lịch sử nhánh tính năng. Không áp dụng các kỳ vọng đó cho bản gốc. |

## Bản thử nghiệm trước Phase 04

- Bản cũ 03-godot, scene và AppState của BattleLab, các đội mẫu, kết quả mẫu, mô hình chiến đấu, hình thay thế và các bản dựng từ ảnh đều ở ngoài runtime. Không tạo kết quả thay thế.
- Các demo HTML trong `research/phase02/prototypes/web`, `research/phase03/app` và `research/phase03.1/app` chỉ lưu trong nghiên cứu để giữ liên kết với kiểm thử lịch sử. Các trang tra cứu ở collection và gameplay-reference cùng sổ tay trong 00-nguon là tài liệu tham chiếu.
- `research/phase04/profile.mjs` là thử nghiệm riêng của nghiên cứu cũ. Không áp dụng chính sách đội hình hoặc kinh nghiệm của nó.
- Không xóa APK, video, tài liệu khảo sát, tệp lưu cá nhân hay bản cài trên điện thoại. Những bản cài cũ không thuộc baseline này.
