# Bốn sai lệch hiệu ứng · A 1.0.6

**INFERRED** · Giả thuyết Bàn thờ Vĩ thú giải thích được cả bốn sai lệch và giữ nguyên ba ca đối chứng. Tất cả thuộc cùng một trận. Chưa biết cấp bàn thờ thật hoặc công thức máy chủ. Kết quả này không bật thêm kỹ năng trong simulator.

## Nguồn hệ số

- **VERIFIED_DATA** · Đội thủ có `db = 1_4;9_1;5_2;2_2;4_3`. Beast_En mô tả Nhất Vĩ cấp 4 tăng hiệu lực hệ Thổ 20%, Ngũ Vĩ cấp 2 tăng hệ Phong 10%, Nhị Vĩ cấp 2 tăng hệ Lôi 10%. Cửu Vĩ cấp 1 ghi tăng công 2%, không có căn cứ dùng làm hệ số kỹ năng.
- **VERIFIED_DATA** · StringResources_En, TEXT_BEAST_ALTER_LEVEL_2_EFFECT ghi cộng thêm 20% vào bonus của thú 2 và 4, LEVEL_3_EFFECT ghi tương tự cho 1 và 5. [Trích dữ liệu](evidence/hypotheses.json) lưu nguyên văn, cấp, thuộc tính, mô tả kỹ năng và token. Mức 20% lấy từ mô tả, độc lập với các delta.
- **VERIFIED_CODE** · main.min.js của A, các đoạn 987790–989650 và 1134650–1135310 lần lượt đọc danh sách, cấp thú, thuộc tính trận và hiện mô tả nâng cấp. Phần này không xác nhận phép nhân.
- **INFERRED** · Thử ghép hệ gốc `NinjiaInfo_En.ntype` với `Beast_En.btype`. Đặc biệt Gaara có hệ gốc 5 nhưng thuộc tính trận 6. Nếu chỉ ghép thuộc tính trận, 50114 mất bonus và còn −347. Cách áp dụng cho trường hợp khác vẫn mở. Mô tả cấp 10 nói tối đa 4 thú trong khi db chứa 5, do đó không suy cấp công trình từ số thú.

## Kiểm định có giới hạn

Gọi P là sức mạnh hiện tại của bên nhận, r là tỷ lệ ghi trên kỹ năng, b là passive đúng hệ. Với giả định đã mở nâng cấp tương ứng, thử độ lớn `floor(P × r × (1 + b × 1.20))` rồi gắn dấu. Rút gọn được bonus 24% và 12%. [Mã thử](tools/investigate.py) chạy phân số chính xác, chỉ đọc delta khi chấm kết quả.

|Vòng, bước|Kỹ năng|P|r|b|Cơ bản|Chỉ thú|Thú + bàn thờ|Log|
|---|---|---:|---:|---:|---:|---:|---:|---:|
|4.3|50114 Gaara|1828|19%|20%|−347|−416|−430|−430|
|5.1|50006 Jiraiya|1961|28%|10%|−549|−603|−614|−614|
|10.2|50065 Sasori|441|55%|10%|242|266|271|271|
|12.1|50034 Kakashi|691|20%|10%|138|152|154|154|
|2.2|60005 đối chứng|1381|30%|0|−414|−414|−414|−414|
|6.1|50051 đối chứng|529|19%|0|−100|−100|−100|−100|
|11.1|60034 đối chứng|1128|28%|0|−315|−315|−315|−315|

[336 phép thử](evidence/trials.tsv) bao gồm 7 ca × 2 cơ số × 8 mô hình × 3 kiểu làm tròn. [Điểm](evidence/model_scores.txt) ghi hai hàng theo thứ tự hiện tại, ban đầu và ba cột theo thứ tự floor, gần nhất nửa lên, ceil.

- Dùng sức mạnh ban đầu cùng bonus dự đoán 914 và 252 ở hai ca cuối nhóm sai lệch. Sức mạnh hiện tại sau biến đổi giải thích 271 và 154. Hai ca đầu không phân biệt được cơ số.
- Cộng trực tiếp 24 hoặc 12 điểm phần trăm vào tỷ lệ kỹ năng cho −786, −784, 295, 221. Mô hình nhân phù hợp hơn trên mẫu.
- Floor ở cuối và floor thêm trước khi nhân đều đạt 7/7. Làm tròn gần nhất ở cuối chỉ đạt 1/7 với công thức chưa cắt sớm. **UNKNOWN** · chưa tách được hai vị trí floor.
- Magic_En có 12 điều kiện theo nhóm đối thủ, mỗi mô tả tăng 10%. Thử bật 10% cho từng ca riêng, cộng với passive hoặc nhân nối tiếp đều không khớp bốn ca. Đội hình không ghi magic đang trang bị. Không loại trừ tương tác khác.
- slevel lần lượt B, A, B, B là hạng. Cấp ninja 40, 40, 30, 40 không xác lập cấp kỹ năng. STRATEGY_3_2_1 và STRATEGY_3_7_1 mô tả sao, tăng cấp và hạng, không cung cấp bảng tăng hiệu lực riêng cho từng bản sao. TEXT_GEM_INTR_3_1 cho phép đá vàng tăng hiệu lực. TEXT_EQUIPMENT_ADD_PRO_3 mô tả xác suất. Không có socket, tải trang bị hoặc cấp đá theo instance để tính. Không dùng hệ số tự khớp.
- 50065 chỉ được kiểm tra phần tăng tức thời, chưa xác minh hiệu ứng vòng sau. Các đối chứng có cùng nguồn mẫu, không phải tập kiểm tra độc lập.

**Điểm dừng** · Cần log cùng đội hình với duy nhất cấp bàn thờ thay đổi, hoặc log có đủ thông tin trang bị, hệ gốc và mức tăng cường. Giữ giả thuyết ở INFERRED và đóng nhánh.
