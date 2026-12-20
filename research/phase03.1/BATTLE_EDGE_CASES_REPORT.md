# Task 04 · Điều kiện biên

Các hành vi dưới đây là chính sách của bộ mô phỏng. Kết quả đạt có nghĩa hành vi được lặp lại theo kiểm thử. Những quy tắc chưa có căn cứ máy chủ tiếp tục được đánh dấu REMAKE_DECISION hoặc UNKNOWN.

[Ca kiểm thử](tests/hardening.mjs) · [Kết quả 273 ca](evidence/hardening.log) · [Hồi quy Phase 03](evidence/core-tests.log)

| Tình huống | Kết quả và giới hạn |
|---|---|
| Hết lực cùng lúc | 50 đấu 50, cả hai bị loại, không hồi khi thắng, không dùng RNG. BOTH_EMPTY, winner null, UNKNOWN. |
| Sau chết hạ người thắng | Trong Experimental, 118/50019 dùng trần 80% trên đối thủ có initial 100 và còn 20. Cả hai về 0. Không hồi thắng hoặc tạo chuỗi phản kích. Công thức thật chưa rõ. |
| Hồi sinh liên tiếp | 113/50010 và thú 2 đưa hai instance khác nhau về 12 và 10. Rút khỏi hàng đã chết ngay sau mỗi lần, chèn sau người đứng đầu, thứ tự cuối 3, 2, 1. |
| Nhiều nguồn miễn nhiễm | Thú 1 đã miễn nhiễm thì 19/50113 không rút thêm. Hai thuật bị chặn trong vòng. Trạng thái xóa ở lần chọn tiếp theo. |
| Residual và buff | Thú 4 rồi 21/50032, tỷ lệ giữ cuối là 40%. Sang vòng còn 76 rồi tăng lên 125. Không nhân chồng hai tỷ lệ giữ. |
| Kage gặp Kage | Không đổi lực, ghi cảnh báo UNKNOWN. |
| Nhiều thú | Thứ tự nhập 1, 4, 5 được giữ. Từ 100 lên 129 rồi 153 trước tiếp xúc. Không suy giới hạn thú của server. |
| 14 đấu 14 | Thử seed 0, 42, 106 và 4294967295. Đội lặp năm template 108, 127, 129, 101 và 90. Cùng đầu vào cho cùng log Node và bundle. Chromium kiểm thêm seed 431. |
| Trùng ninja | Cho phép trùng template, cấm trùng instance. Điều kiện duplicate xét đội đối phương ban đầu, không xét danh sách còn sống ở thời điểm kích hoạt. |
| Giới hạn vòng | Hai đội còn người sau giới hạn 1 trả LIMIT và winner null. Mặc định 128, API nhận từ 1 đến 512. |
| Sức mạnh rất lớn | Dùng 108/50002 liên tục gặp 64 đối thủ và phép thử riêng với MAX_SAFE_INTEGER. Khi tích trung gian vượt miền số nguyên an toàn, từ chối bằng effect out of range. Không tự giới hạn sát thương, không trả kết quả làm tròn sai. |
| Kỹ năng khóa và RNG | Cấp 1 và 29 chỉ dùng một số cho 21/50032. 50116 không chiếm số của đối phương. Kết quả tự chọn khớp danh sách mở tường minh trên 844 tổ hợp. |

Bộ thử gồm 261 ca theo cặp chủ và kỹ năng, có ép kích hoạt, kiểm delta hoặc hiệu ứng vòng đời, kiểm ngưỡng thất bại khi tỷ lệ dưới 100%. Mỗi ca so với bundle JavaScript trong Node VM. Các trường hợp thực thi trên Chromium được ghi riêng ở [browser.log](evidence/browser.log). Quy tắc đặt thời điểm cho hiệu ứng, chọn người hồi sinh và chồng hiệu ứng vẫn là quyết định remake.
