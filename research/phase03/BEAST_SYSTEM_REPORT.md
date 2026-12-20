# Vĩ thú A

BeastSystem tra từng cấp 1–10 trong [rules.ts](src/rules.ts). Ngưỡng và mức phần trăm đã đối chiếu mô tả Beast_En bằng kiểm thử. Lựa chọn điều kiện, thứ tự, cơ số và hiệu lực sau kích hoạt là REMAKE_DECISION.

|ID|Hiệu ứng chủ động|
|---:|---|
|1|Miễn kỹ năng đối phương trong vòng.|
|2|Giai đoạn revival rút một người đã bị loại từ trước, trở lại với 100% initial sau người đang đấu.|
|3|Khi bị hạ, giảm phần trăm current của người còn sống.|
|4|Tăng current rồi giữ một tỷ lệ số dư ở vòng sau.|
|5|Hồi theo current tại thời điểm kích hoạt.|
|7|Đổi sang Kage đến hết vòng.|
|9|Nếu yếu hơn, chuyển một phần chênh lệch dương từ đối phương, ví dụ 32% ở cấp 1 và 40% cấp 2.|
|10|Đặt power đối thủ về 0. Bỏ bước contact khi đã có người hết power.|
|6, 8|Active unsupported, ghi trong issues.|

**INFERRED** · Passive thú 1–5 ghép btype với ntype gốc. Áp dụng 5% mỗi cấp cho tăng/giảm current, dual, duplicate và lần tăng của residual. Không cộng vào gear, copy, transfer, hồi hoặc sau chết. Điều kiện mở khóa Bàn thờ chưa biết. Passive thú 6–10 chưa áp dụng, mỗi ID đã chọn được báo riêng. Đặt passives=false để cô lập. Danh sách thú vẫn tham gia điều kiện duyên.

**Strict mặc định** · Bỏ qua yêu cầu altar và ghi cảnh báo. Tính floor(P × r × (1 + b)) với r và b là tỷ lệ dạng phần số. **Experimental** chỉ dùng floor(P × r × (1 + b × 1,2)) khi altar=true. Thử nghiệm này không được nâng thành VERIFIED_CODE. Kiểm thử tái tạo bốn số −430, −614, +271, +154 ở mức phép tính và kiểm chuyển chế độ trong trận 50006. Trần số thú, nguồn bổ sung cấp, cách chọn người hồi sinh và phép rút của server chưa biết.
