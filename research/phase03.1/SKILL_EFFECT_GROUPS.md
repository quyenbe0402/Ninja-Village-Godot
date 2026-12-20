# Phân tích kỹ năng theo cơ chế

Từ 346 cặp chủ sở hữu và kỹ năng, Phase 03 đã có 22 cặp Strict và 1 cặp thử nghiệm. Kiểm tra từng câu mô tả của 323 cặp còn lại cho kết quả 238 cặp mới và 85 cặp tiếp tục để ngỏ. Tổng Strict là 260. Không có bản ghi nào tự nhận tham số của nhân vật khác.

[Danh mục chi tiết](SKILL_IMPLEMENTATION_COVERAGE.json) · [45 mẫu câu đã rà soát](tools/descriptions.json) · [Bộ biên dịch ngoại tuyến](tools/compile-skills.mjs) · [Tham số đã sinh](src/definitions.ts)

Mỗi câu giữ nguyên dấu câu, thứ tự và đơn vị. Thay riêng các số kèm dấu phần trăm để nhận dạng câu trong danh sách cho phép. Câu lạ làm dừng build. Giá trị tham số lấy lại từ chính dòng đó. Với dual, kiểm tra hai tỷ lệ bằng nhau. Các câu residual có cách viết khác nhau được ghi riêng. Câu song ngữ của 154/60009 nói hồi một đồng minh đã chết, khác 154/60010 hồi cả nhóm. Không phân loại bằng tên chiêu hoặc chỉ bằng mã.

| Cơ chế | Tổng | Chưa hỗ trợ trước | Thêm vào Strict | Còn thiếu | Lý do giữ lại |
|---|---:|---:|---:|---:|---|
| absorbDead | 3 | 3 | 0 | 3 | Cần quy tắc chọn đồng đội và tiêu thụ trạng thái. |
| boundedDamage | 1 | 1 | 0 | 1 | Chỉ biết trần sát thương. |
| compareStar | 2 | 2 | 0 | 2 | Điều kiện kép, xác suất thiếu đơn vị và nhánh đặt về 1. |
| copyPower | 15 | 14 | 14 | 0 | — |
| copyTechnique | 2 | 2 | 0 | 2 | Sao chép chiêu cần quy tắc tái kích hoạt riêng. |
| dual | 33 | 32 | 32 | 0 | — |
| duplicate | 10 | 8 | 8 | 0 | — |
| flatDamage | 1 | 1 | 0 | 1 | Giá trị 18 không có dấu phần trăm. |
| gearBoost | 25 | 24 | 24 | 0 | — |
| gearLoss | 14 | 12 | 11 | 1 | Chưa có bằng chứng về cấp mở ô này. |
| healDamage | 2 | 2 | 0 | 2 | Cơ số là sát thương va chạm, không phải điểm đầu trận. |
| immune | 12 | 11 | 10 | 1 | Chưa có bằng chứng về cấp mở ô này. |
| increase | 32 | 30 | 30 | 0 | — |
| reduce | 47 | 43 | 39 | 4 | Chưa có bằng chứng về cấp mở ô này. |
| residual | 29 | 27 | 26 | 1 | Chưa có bằng chứng về cấp mở ô này. |
| restore | 18 | 16 | 15 | 1 | Chưa có bằng chứng về cấp mở ô này. |
| revenge | 14 | 13 | 0 | 13 | Chỉ biết trần sau khi thua. Không có công thức sát thương. |
| revive | 10 | 8 | 8 | 0 | — |
| reviveAll | 5 | 5 | 0 | 5 | Thiếu hàm giảm xác suất theo số người chết. |
| setOne | 1 | 1 | 0 | 1 | Đặt về 1 khác giảm theo phần trăm. |
| silence | 3 | 3 | 0 | 3 | Cần trạng thái cấm thuật và thời hạn theo instance. |
| transfer | 23 | 21 | 21 | 0 | — |
| unscopedHeal | 2 | 2 | 0 | 2 | Không chỉ rõ thời điểm hồi. Không tự gán điều kiện thắng. |
| vagueDual | 7 | 7 | 0 | 7 | Thiếu xác suất hoặc lượng hiệu ứng. |
| vagueDuplicate | 7 | 7 | 0 | 7 | Thiếu xác suất hoặc lượng hiệu ứng. |
| vagueGear | 7 | 7 | 0 | 7 | Thiếu xác suất hoặc lượng hiệu ứng. |
| vagueIncrease | 7 | 7 | 0 | 7 | Thiếu xác suất hoặc lượng hiệu ứng. |
| vagueReduce | 7 | 7 | 0 | 7 | Thiếu xác suất hoặc lượng hiệu ứng. |
| vagueRestore | 7 | 7 | 0 | 7 | Thiếu xác suất hoặc lượng hiệu ứng. |

## Kiểm tra các biến thể ưu tiên

Bảng dưới dùng tên trong A để tra cứu sau khi phân loại. Cột số liệu theo đúng thứ tự xuất hiện trong câu. Với duplicate chỉ có tỷ lệ hiệu ứng. Với immune chỉ có xác suất.

| Tên | Chủ / chiêu | Cơ chế | Số liệu % | Trạng thái |
|---|---|---|---|---|
| Sasuke Uchiha | 15/50024 | residual | 9, 60, 35 | supported |
| Sasuke Uchiha | 15/50109 | copyPower | 18, 16 | supported |
| Naruto Uzumaki | 21/50032 | residual | 9, 65, 40 | supported |
| Naruto Uzumaki | 21/50116 | gearBoost | 25, 52 | supported |
| Sakura Haruno | 22/50012 | duplicate | 28 | supported |
| Sakura Haruno | 22/50055 | restore | 22, 20 | supported |
| Hashirama Senju | 108/50001 | reduce | 30, 36 | supported |
| Hashirama Senju | 108/50002 | increase | 35, 30 | supported |
| Obito Uchiha | 116/50015 | dual | 27, 12, 12 | supported |
| Obito Uchiha | 116/50016 | transfer | 28, 80 | supported |
| Mei Terumi | 119/50020 | gearLoss | 30, 60 | supported |
| Mei Terumi | 119/50021 | transfer | 25, 65 | supported |
| Madara Uchiha | 121/50017 | reviveAll | 11, 100 | unsupported |
| Madara Uchiha | 121/50025 | transfer | 30, 90 | supported |
| Kurama-Naruto | 126/50032 | residual | 15, 90, 50 | supported |
| Kurama-Naruto | 126/50033 | reduce | 30, 36 | supported |
| Susanoo-Sasuke | 129/50025 | transfer | 30, 100 | supported |
| Susanoo-Sasuke | 129/50155 | residual | 15, 90, 50 | supported |
| Sage-Hashirama | 130/50013 | restore | 30, 36 | supported |
| Sage-Hashirama | 130/60013 | reduce | 30, 36 | supported |
| Juin-Sasuke | 134/60019 | dual | 35, 18, 18 | supported |
| Juin-Sasuke | 134/60020 | increase | 35, 33 | supported |
| Six Paths Madara | 135/50031 | transfer | 30, 100 | supported |
| Six Paths Madara | 135/60018 | dual | 35, 15, 15 | supported |
| Leaf Obito | 138/50016 | transfer | 30, 100 | supported |
| Leaf Obito | 138/60044 | revive | 20, 100 | supported |
| Sage Body Naruto | 143/60044 | revive | 20, 100 | supported |
| Sage Body Naruto | 143/60048 | reduce | 30, 38 | supported |
| Unsealed Sakura | 151/60003 | restore | 30, 35 | supported |
| Unsealed Sakura | 151/60004 | duplicate | 36 | supported |
| FIFA-Naruto | 154/60009 | revive | 15, 120 | supported |
| FIFA-Naruto | 154/60010 | reviveAll | 15, 100 | unsupported |
| Worldly Hashirama | 160/60021 | dual | 35, 15, 15 | supported |
| Worldly Hashirama | 160/60022 | absorbDead | 33, 30 | unsupported |
| Sage-Naruto | 201/60027 | reduce | 30, 36 | supported |
| Sage-Naruto | 201/60052 | compareStar | 40 | unsupported |
| Hokage Naruto | 203/50028 | increase | 35, 30 | supported |
| Hokage Naruto | 203/60027 | reduce | 30, 36 | supported |
| Hundreds of Healings Sakura | 204/50012 | duplicate | 45 | supported |
| Hundreds of Healings Sakura | 204/50013 | restore | 30, 36 | supported |
| Leaf Sasuke | 205/50024 | residual | 19, 90, 60 | supported |
| Leaf Sasuke | 205/60044 | revive | 20, 100 | supported |
| Worldly Madara | 209/60079 | compareStar | 40 | unsupported |
| Worldly Madara | 209/60080 | reduce | 30, 40 | supported |
| Naruto Uzumaki | 301/50032 | residual | 16, 80, 50 | supported |
| Naruto Uzumaki | 301/60077 | gearBoost | 34, 68 | supported |
| Sasuke Uchiha | 302/50024 | residual | 16, 80, 50 | supported |
| Sasuke Uchiha | 302/50109 | copyPower | 28, 26 | supported |
| Sakura Haruno | 303/50012 | duplicate | 36 | supported |
| Sakura Haruno | 303/50013 | restore | 35, 25 | supported |

## Bằng chứng

Mỗi định nghĩa trong danh mục có trường provenance. VERIFIED_DATA chỉ mô tả giá trị hoặc đối tượng có trong câu A. REMAKE_DECISION mô tả cách bộ mô phỏng đặt mốc, chọn cơ số, thứ tự hoặc chồng hiệu ứng. Tỷ lệ in trong câu được dùng làm ngưỡng RNG theo chính sách remake. Ví dụ, duplicate kiểm đội hình ban đầu và giữ chính sách 100% khi thỏa vì câu không ghi xác suất. Không coi 100% là dữ liệu nguồn. Giá trị 0 trong immune chỉ là trường số không sử dụng. Riêng 118/50019 giữ mức trần 80% trong Experimental. Không triển khai 13 bản ghi tương tự chỉ có trần.

Đối chiếu toàn bộ 23 luật cũ với [tham số trước sửa](evidence/baseline-rules.json). Danh mục ghi nhãn mở khóa tách biệt với hỗ trợ hiệu ứng. 8 bản ghi 2 sao có tham số nhưng chưa có căn cứ mở khóa. 42 câu mơ hồ từ các mẫu 800–820 thiếu tham số. Các lý do khác nêu trong bảng. Những dòng chưa hỗ trợ không gọi RNG.
