# Sakura 5 sao · Tách cấp thẻ và cấp người chơi

| Thẻ dùng làm nguyên liệu | EXP | Vàng | Trạng thái |
|---|---:|---:|---|
|[Konoha Genin 1★ Lv1](evidence/new/card1.png)|20|1.500|Xem trước|
|[Mizuki 2★ Lv1](evidence/new/card2.png)|40|1.500|Xem trước|
|Konoha Genin 1★ Lv30, một / hai / ba thẻ|810 / 1.620 / 2.430|1.500 / 3.000 / 4.500|Phiên trước, chỉ xác nhận lô ba thẻ|

Đã bỏ chọn cả hai mẫu mới. Cùng mẫu Genin khác cấp có chênh 790 EXP. Hai mẫu khác sao cũng khác nhân vật, chưa cô lập hệ số độ hiếm. A 5★ cho cấp 13 dư 64/144, cấp 17 dư 144/262 và cấp 20 dư 35/424. Hai số dư đầu là dự đoán A. [Fixture](evidence/baseline/A_sakura.json).

A 303 có ATK 173 + 19 × 18 = 515 và DEF 210 + floor(19 × 21,98) = 627. C trước luyện 516/627. Nếu dùng cùng phép floor và cơ số 173, tăng trưởng để ra 516 phải nằm trong [343/19,344/19), không chứa 18. Chưa xác minh tăng trưởng ẩn, bonus hoặc tương đương hai mẫu. Không sửa StatCalculator. Potential A nếu thử 612 + floor(19 × 63,98) cũng cho 1.827, thấp hơn C trước luyện 1 điểm. Đây chỉ là giả thuyết tính.

[A](evidence/baseline/A_rules.json) quy định trần ninja 60. Không đo trần C. C Sakura 20 còn khóa chiêu phụ, kho ghi Lv30. Evolve trên Ninja Info yêu cầu [cấp 28](evidence/new/evolve.png), Senjutsu tại nhà cần cấp 30, Train của thẻ báo Kage 6★ tối đa +2. Chưa chứng minh các điều kiện thay thế nhau. A mô tả Super từ ba thẻ cùng ninja cùng hệ, Kage từ hai Super khác hệ hoặc năm thẻ cùng ninja khác hệ. Không thực hiện ghép trong C. Xem thêm ma trận về các điều kiện khác nhau.
