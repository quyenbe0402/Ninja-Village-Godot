# A và C · Ma trận tương thích cho Phase 04

**Dùng bảng A làm đầu vào kiểm thử.** C cung cấp ca quan sát trên S84. Cột C bên dưới dùng các mốc đối chứng trước phiên cấp 5–10. Xem các báo cáo [tiến trình](PROGRESSION_LEVEL_5_10.md), [đội hình](FORMATION_UNLOCK_REPORT.md), [Biju](BIJU_RUNTIME_REPORT.md) và [Training House](TRAINING_HOUSE_REPORT.md) cho lần thử hiện tại. Số liệu ghi trong hướng dẫn A là mô tả của client, chưa chứng minh thuật toán phía máy chủ.

| Nội dung | A 1.0.6 | C 8.1, mốc đối chứng | Quyết định |
|---|---|---|---|
| EXP người chơi | Cấp 5–10 lần lượt 224, 240, 256, 272, 288, 304 | Cấp 5 hiện 80/224 ở lv5.png | Dùng ngưỡng từng cấp A. Tách EXP người chơi và ninja. |
| Ninja 5★ | EXP nhận 810, 1.620, 2.430 cho cấp 13, 17, 20 | upgrade1–3.png và success.png cùng mốc, cuối 35/424 | Kiểm thử phép trừ EXP. C chỉ xem trước hai mốc đầu. Chưa chứng minh nguồn EXP mỗi thẻ hay phí ở A. |
| Sakura 303 | Chỉ số mô phỏng cấp 20 là 515/627 | success.png là 516/627 | Giữ nguyên StatCalculator. Đối chiếu riêng dưới đây. |
| Trang bị | Áo ID 26 cấp 1 thêm 150 DEF | robe.png, armorback.png xem trước DEF 760 → 910 | Kiểm tra đúng chủ và cộng một lần. Chưa xác minh trạng thái sau mặc. |
| Đội hình | STRATEGY_13_1_1 mở **đội thứ hai** ở cấp 30 | team.png 1/2 và add.png 2/2, ô tiếp ghi cấp 6 | Phân biệt số đội và số ô. Chưa có bảng giới hạn ô theo cấp của A. |
| Quyền sở hữu | STRATEGY_13_2_1 mô tả tăng cường ninja đang ra trận và đồ đã mặc | list.png cho chọn thẻ rồi mới đưa vào đội. Bộ sưu tập có thể hiện thẻ chưa mở. | Kiểm tra ID từng bản sở hữu. Không coi ID mẫu là bằng chứng sở hữu. |
| Mở chiêu | STRATEGY_3_7_2–4 quy định 3★ cấp 1, 4–5★ cấp 1 và 30 | Bộ sưu tập C xác nhận các mẫu Kiba, Sasuke, Sakura. Mizuki 2★ hiện cấp 1. | Giữ ngưỡng A, chưa nâng trạng thái cặp 11/50151. Không chuyển công thức hoặc tỷ lệ C. |
| Làng | Tails Altar #2 mở ở cấp 7. Training House #3 ghi 0 và không có cấp nâng tiếp theo | biju.png yêu cầu cấp 7. training.png yêu cầu cấp 10. | Có căn cứ độc lập cho 7 ở A. Chưa đủ căn cứ cho 10 ở A. |
| Senjutsu | TEXT_TRAINING_MAGIC_EXPLAIN_1 ghi Kage 5★ cấp 60 đã tiến hóa +3 | train.png ghi Kage 6★ cấp tối đa +2 | Khác điều kiện. Không đồng nhất với luyện Potential. |
| Chiến dịch | 2-3 tốn 6 cho 24 EXP và 900 vàng. 2-4 tốn 10 cho 40 EXP và 1.500 vàng | normal.png, m24.png ghi 5/20/750 và 9/36/1.350, giao diện có x2 | Không sao chép phí, vòng quay, thưởng sự kiện hoặc giá tuyển từ C. |

## Vì sao 515 khác 516

[Sakura A 303](evidence/baseline/A_sakura.json) có ATK gốc 173, tăng 18 mỗi bước. Công thức UI trong phase03.1/src/stats.ts dòng 81 tính 173 + floor(18 × 19) = 515. Tích 342 là số nguyên chính xác. Thay cách làm tròn riêng tích đó không thể thêm 1. DEF 210 + floor(21,98 × 19) = 627. Với giả định cùng gốc, cùng cách lấy phần nguyên và không có bonus, 516 cần tăng trưởng trong khoảng [343/19, 344/19). Đây là ràng buộc toán học, chưa có bằng chứng về hệ số ẩn của C. Kho C hiển thị 133/170 cho Sakura trong khi thẻ chơi cấp 1 là 173/210. Không dùng dữ liệu kho để suy ra chỉ số thực. Hai trường A npotential = 612 và npotentialgrowing = 63,98 chưa có ánh xạ chắc chắn với biểu tượng thứ ba của C.

## Luyện tập, Super và Kage theo hướng dẫn A

[Đối chiếu khóa gốc](evidence/baseline/A_rules.json). STRATEGY_3_6 và STRATEGY_12 mô tả dùng Potential và Chakra Pills để tăng ATK hoặc DEF. Có thể thất bại. Nhãn thường ghi 1 điểm, đặc biệt 2–5. Hộp thoại gói 10 lượt ghi 30.000 vàng. Chưa suy ra xác suất, thời gian hay phí từng lượt. GameConfig giới hạn ninja cấp 60, người chơi cấp 120. MSG_NINJIA_UPGRADE_1 yêu cầu ninja cấp 60 trước khi tiến hóa.

- Super ghép 3 bản cùng ninja và cùng hệ. Hướng dẫn ghi +25% khi khắc và −5% khi bị khắc. Đổi hệ ghi 5 Gogyou Pills cùng 10.000 vàng cho ninja thường, 20 cùng 50.000 vàng cho Super.
- Kage ghép 2 bản Super cùng ninja khác hệ hoặc 5 bản thường cùng ninja khác hệ. Mô tả ghi khắc mọi hệ, +30% và không bị khắc. Đây là thông tin hướng dẫn A, chưa phải quy tắc mới của Battle Core.

## Biju theo Beast_En của A

[100 hàng tỷ lệ](evidence/baseline/A_beasts.json) giữ riêng tỷ lệ bị động, xác suất kích hoạt và phần trăm còn lại theo mô tả. Bảng dưới chỉ liệt kê cấp 1. Không diễn giải các tỷ lệ này là kết quả đo S84.

| ID và tên | Bị động | Kích hoạt theo mô tả |
|---|---|---|
| 1 Shukaku | +5% hiệu ứng Thổ | 19% miễn nhẫn thuật một vòng |
| 2 Matatabi | +5% hiệu ứng Lôi | 6% hồi sinh |
| 3 Isobu | +5% hiệu ứng Thủy | 19% giảm 32% sinh lực đối thủ khi ninja chết |
| 4 Son Goku | +5% hiệu ứng Hỏa | 8% tăng 29% sinh lực, có hiệu ứng lượt sau |
| 5 Kokuo | +5% hiệu ứng Phong | 19% hồi 19% sinh lực |
| 6 Saiken | −2% ATK đối thủ | 29% bảo vệ khỏi khắc hệ |
| 7 Chomei | −1% tỷ lệ nhẫn thuật đối thủ | 19% chuyển thành Kage |
| 8 Gyuki | +2% DEF đội | 12% gây thiệt hại 16% |
| 9 Kurama | +2% ATK đội | 16% lấy 32% chênh lệch sinh lực |
| 10 Divine Tree | +5% tỷ lệ chiêu thú | 13% hạ đối thủ hiện tại |

BeastExperience ghi 150, 300, 450, 750, 1.050, 1.350, 1.800, 2.400, 3.000, 0. STRATEGY_6 nói ghép và nâng bằng mảnh, chờ 50 phút, xác nhận hoàn tất và thứ tự vào trận theo thứ tự triệu hồi. Mảnh có thể từ cốt truyện, tranh đoạt hoặc rương. MSG_BEAST_UPGRADE_HOME nhắc altar cấp 2, MSG_BEAST_UPGRADE_VIP có ngoại lệ VIP3. CommercialBuildingInfo_En #2 ghi altar cấp 2 cần người chơi cấp 16 và 60.000 đơn vị tài nguyên loại 1. Tách các điều kiện này khỏi yêu cầu mở giao diện. Không suy ra hệ số thưởng altar từ EXP.

## Kiểm chứng

[Tệp nguồn và mã băm](evidence/baseline/sources.json). Chạy từ research trong workspace gốc bằng `python3 -B gameplay-reference/evidence/baseline/verify.py` để xác minh hash APK A, so bảy bảng A với catalog 03.1 và tái tính các mốc. Mặc định chỉ đọc. Dùng cờ `--write` để tạo lại bốn JSON khi cần. Tên ảnh C tham chiếu bộ gameplay-runtime đã kiểm định.
