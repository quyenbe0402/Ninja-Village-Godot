# Đặc tả chiến đấu Ninja Coming 1.0.6 · bản khởi đầu

Phạm vi chuẩn là APK A và chế độ BattleScreen có bce. APK B chỉ cung cấp đối chiếu độc lập. Vị trí JS tra trong [js.tsv](evidence/js.tsv) và [context.tsv](evidence/context.tsv). Mọi Rn.m trỏ tới vòng n, hành động m của [trận mẫu](evidence/A/battleSample.json), xem [bảng trạng thái](evidence/events.tsv).

| Nhãn | Ý nghĩa |
|---|---|
|VERIFIED_CODE|Đọc được trên đường mã chỉ định.|
|VERIFIED_DATA|Có trong dữ liệu hoặc phép đối chiếu tái lập trên mẫu.|
|OBSERVED|Đọc từ hình ghi lại, chưa xác nhận cùng bản dựng.|
|INFERRED|Giả thuyết còn cần kiểm tra.|
|UNKNOWN|Thiếu chứng cứ hoặc chưa cô lập được biến.|
|REMAKE_DECISION|Chỉ dành cho luật mới được chủ đích thiết kế. Chưa có luật nào ở trạng thái này.|

## Dữ liệu và thứ tự

| Nhãn | Quy tắc trong phạm vi đã biết | Căn cứ |
|---|---|---|
|VERIFIED_CODE|a và d là hai hàng có thứ tự. Mã bản sao chọn thực thể, mã mẫu chọn dữ liệu nhân vật. ab, db là cặp ID và cấp vĩ thú.|JS 987643, 457044|
|VERIFIED_CODE|Với mỗi trục, tính floor(base × (100 + build + calling) / 100), nhân tiếp (100 + tổng duyên đang bật) / 100, cộng chỉ số trang bị tương ứng rồi floor. Đây là phép tính đội hình trong client.|JS 12159, 22043, 22206, 29562, 30992|
|VERIFIED_DATA|Chỉ số đầu trận đã nằm trong trường thứ 5 của mỗi bản sao. Không có đủ trang bị trong mẫu để đồng nhất với phép tính đội hình.|a, d và JS 987643|
|VERIFIED_CODE|Trình xem đi theo bce.rN và thứ tự token. Biến đổi lấy theo cặp có dấu, chỉ số hiển thị chặn dưới tại 0.|JS 992788, 994089, 462298 và [bảng opcode](BATTLE_REPLAY_REPORT.md)|
|VERIFIED_DATA|R2 có hai kỹ năng cùng phía trước khắc hệ. R5 đi từ d sang a, R8 cũng từ d sang a. R4 hồi sinh trước kỹ năng và khắc hệ, xử lý kỹ năng chết sau va chạm.|R2.1–5, R4.1–6, R5.1–3, R8.1–3|
|VERIFIED_CODE|Miễn nhiễm 40001 chặn kỹ năng 2 và 9 phía đối diện trong vòng. Hồi sinh theo instance, chèn sau ninja đang đấu. Kỹ năng sau chết có thể trì hoãn thay cả hai bên.|JS 1036166, 992788, 1003590, 994761, 457044, 999225, 997947, 1007180|
|VERIFIED_CODE|Kết quả xem lại theo fr, mã 1 ứng với phe công thắng, 2 ứng với phe thủ thắng.|Ngữ cảnh 983893|
|UNKNOWN|Thuật toán chọn thứ tự, cơ hội thực, seed, hòa cuối và luật các chế độ khác.|[Giới hạn nghiên cứu](UNKNOWN_MECHANICS_UPDATED.md)|

## Công thức và ngoại lệ

- **VERIFIED_DATA** · [STRATEGY_3_4_1](evidence/A/StringResources_En.json) mô tả Lôi khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Phong, Phong khắc Lôi. Thường +15% hoặc −15%, Super +25% hoặc −5%, Kage tăng 30% và không bị khắc. Mô tả chưa xác nhận thứ tự làm tròn hay tương tác hai Kage.
- **INFERRED** · Trừ min của hai chỉ số hiện tại cho cả hai bên khớp [14 va chạm](COMBAT_FORMULA_VERIFICATION.md). Chỉ xét sau các hiệu ứng đã phát. Không áp dụng quy tắc này cho cướp chỉ số.
- **INFERRED** · [Các thử nghiệm phụ](evidence/effects.tsv) hỗ trợ chuyển theo chênh lệch ở hai lần vĩ thú 9. Chưa có quy tắc chung cho nguồn tăng hiệu lực.
- **OBSERVED** · [V5 169–179 giây](evidence/video/clips/V5-169-179.mp4) có thay đổi 1931 / 104339 thành 1642 / 135640, kế đến 0 / 133998 rồi 0 / 135603. Một lần về 0 có thể còn hiệu ứng hiển thị sau đó. Chưa xác định opcode từ hình.
- **UNKNOWN** · Thời hạn thực, cộng dồn buff chiến đấu và ngưỡng kích hoạt cho từng kỹ năng cần thêm log. Các trường trống trong [registry](SKILL_REGISTRY.json) không biểu thị 0%.
