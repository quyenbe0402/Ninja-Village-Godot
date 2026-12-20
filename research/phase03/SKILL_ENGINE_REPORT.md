# Kỹ năng theo chủ sở hữu

[Độ phủ từng dòng](SKILL_IMPLEMENTATION_COVERAGE.json) lưu tên, mô tả, đường dẫn nguồn, trạng thái và định nghĩa của 346 cặp owner/id. Có **22 dòng hỗ trợ trong strict**, **1 experimental** và **323 unsupported**. Tổng cộng 21 mã kỹ năng khác nhau trên 14 template. Các phiên bản nhân vật khác ID không tự thừa hưởng định nghĩa.

|Chủ|Kỹ năng đã viết tay|Cách áp dụng của lab|
|---|---|---|
|Sakura 22|50055, 50012|Sau khi thắng hồi 20% initial. Nếu đội đối phương trùng template, tăng 28% current.|
|Naruto 21|50032, 50116|Tăng 65%, lượt sau giữ 40% số dư. Tăng 52% phần trang bị của mình.|
|Sasuke 15|50024, 50109|Tăng 60%, lượt sau giữ 35%. Sao chép 16% current đối phương, không trừ bên kia.|
|Gaara 19|50113, 50114|Phản ứng miễn nhiễm 33% khi bị phát thuật. Giảm 19% đối thủ.|
|Jiraiya 111|50006, 50007|Giảm 28% current hoặc 64% phần trang bị của đối phương.|
|Tsunade 114|50012, 50013|Điều kiện trùng tăng 40%, hồi 25% initial sau khi thắng.|
|Mei 119|50020, 50021|Giảm 60% trang bị đối phương hoặc chuyển 65% chênh lệch dương.|
|Kakashi 69|50034|Tăng 20%. 50035 sao chép kỹ năng vẫn unsupported.|
|Obito 116|50015, 50016|Tăng mình và giảm đối thủ 12% theo từng current hoặc chuyển 80% chênh lệch dương.|
|Yamato 77, Anbu-Zabuza 152|50050, 50051, 60005|Tăng mình 25%, giảm đối phương 19% hoặc 30% theo chủ.|
|Orochimaru 113, Kabuto 83|50010|Rút một đồng đội đã chết và đưa lại sau người đang đấu, 120% hoặc 90% initial.|
|Danzo 118|50019|Experimental. Khi bị loại, thử 9%, lấy trần 80% initial của đối thủ làm lượng giảm. Cơ số và giá trị thực UNKNOWN.|

**VERIFIED_DATA** áp dụng cho mô tả và tỷ lệ in trong A. [Rule](src/rules.ts) chọn thủ công theo owner và id, giữ trigger, chance, effect, percent, remaining và experimental. Điều kiện và mục tiêu đi cùng effect. [Điều phối](src/core.ts) áp dụng chính sách dưới đây.

- **REMAKE_DECISION** · Thứ tự theo skills của instance, mặc định nskill1 rồi nskill2. Kiểm điều kiện trước lần rút. Một lần thử mỗi mục mỗi lượt. Dùng xác suất in làm ngưỡng. 50012 thiếu phần trăm kích hoạt, thử 100% khi điều kiện thỏa trên đội hình ban đầu.
- Biến đổi tức thời theo thứ tự, không cap hồi bằng initial. Chặn giảm dưới 0. Phần chuyển sang người nhận không vượt power có thể lấy. Bản sao khác instance giữ trạng thái riêng. Residual gắn instance thắng, dùng tỷ lệ cuối được ghi và xóa sau khi xử lý. Hồi sinh xóa trạng thái tạm.
- Miễn nhiễm được xét cho kỹ năng trước va chạm, bao gồm tự tăng của phía đối diện. Gaara thử phản ứng một lần mỗi vòng. Khi chặn, ghi blocked. Các bước vĩ thú, hệ và đối trừ không đi qua cổng ấy.
- **UNKNOWN** · Xác suất hiệu dụng, giới hạn hồi, hành vi chồng hiệu ứng, cơ số trang bị chính xác, thứ tự ưu tiên gốc. 12 hàng NinjiaMagicSkillInfo_En có trong catalog để tra cứu, chưa có dữ liệu xác nhận người đang trang bị. Không tự gán tăng 10%.

Mỗi định nghĩa có ca kiểm thử riêng trong [nhật ký](evidence/core-tests.log). Không có chuyển đổi tự động văn bản mô tả thành logic thực thi. Hiệu ứng hình ảnh dùng chung không tạo hiệu ứng chiến đấu thay thế.
