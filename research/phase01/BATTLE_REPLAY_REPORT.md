# Phát lại trận mẫu của APK A

**VERIFIED_DATA** · Mẫu [battleSample.json](evidence/A/battleSample.json) có 7 ninja công, 8 ninja thủ, 14 vòng và 39 hành động. Sau hành động cuối, bên công còn bản sao 135188, mẫu 94, sức mạnh 9. Bên thủ hết quân. Kết quả suy ra là 1, trùng `fr=1`. Xem [39 bước](evidence/events.tsv) và [hàng đợi đầy đủ](evidence/trace.json).

## Cách đọc chứng cứ

Các số JS chỉ cột start trong [trích đoạn main.min.js](evidence/js.tsv), tính theo vị trí ký tự UTF-16 từ 0. [Ngữ cảnh](evidence/context.tsv) ghi vị trí tìm thấy, đầu, cuối và đoạn bao quanh. [Mã băm](evidence/js_hashes.txt) định danh bản đã phân tích. Chỉ số trường e bắt đầu ở 0. Số thứ tự sự kiện trong báo cáo bắt đầu ở 1 sau khi bỏ tiền tố.

**VERIFIED_CODE** · JS 987643 đọc a và d thành dãy bản sao. Mỗi phần tử lần lượt chứa NinjiaAutoId, NinjaId, NinjaLevel, NinjaAttribute, NinjaBlood, IsSuper, NinjaStarGradeLevel. Hai bản sao 105203 và 144944 cùng mẫu 152 có sức mạnh 1373 và 876. Tra cứu hồi sinh theo NinjaId sẽ gây mơ hồ. Replay giữ thuộc tính trong trận, ví dụ bản sao 109358 có hệ 3 trong a dù mẫu 21 có ntype 2 ở [NinjiaInfo](evidence/A/NinjiaInfo_En.json).

**VERIFIED_CODE** · JS 992788, 994089 đọc r1 đến r14 theo số, tách theo dấu chấm phẩy, bỏ tiền tố độc lập 1 hoặc 2 để đếm kỹ năng sau chết, nối số vòng rồi lấy lần lượt phần tử đầu. Phía 1 là a, phía 0 là d. Hai cột thay đổi luôn theo trục a, d. Không đảo cột khi phía ra hiệu ứng là d. JS 462298 cộng thay đổi có dấu vào ô đang hiển thị, chặn tại 0 và trả cờ khi tổng không dương.

| Opcode | Lần | Xử lý đã đối chiếu trong JS | Vị trí |
|---|---:|---|---|
|1|5|Vĩ thú e[2]. Nhánh 1 bật miễn nhiễm cho phe gọi, 2 chờ sự kiện hồi sinh riêng, 3 bật rồi tắt cờ ở lần kế và dùng e[3..4]. Nhánh 4, 5, 8, 9, 10 dùng e[3..4], riêng 10 xét chết. Nhánh 6, 7 không cộng trực tiếp ở dispatcher.|1008150, 1008952, 1030083, 1033272, 1036166|
|2|12|Kỹ năng e[2], hiển thị và áp dụng e[3..4] nếu qua kiểm tra miễn nhiễm.|1003590, 1005203|
|3|6|So hệ, áp dụng e[2..3].|1000526|
|4|14|Cộng e[2..3] vào đôi đang đấu, chờ nếu còn kỹ năng sau chết.|999225|
|5|0|Cập nhật riêng a bằng e[2] khi phía 1 hoặc d bằng e[3] khi phía 0.|999028|
|6|1|Giảm bộ đếm, áp dụng e[3..4], lần cuối kiểm tra chết của cả hai.|996528, 997947, 1009794|
|7|1|Dãy instance và power cách nhau bằng thanh đứng, các cặp cách nhau bằng #. Duyệt ngược và chèn ở vị trí 1 sau người đang đấu.|996345, 457044|
|9|0|Tên theo e[2], hiệu ứng hình theo e[5], thay đổi e[3..4] qua cùng điều kiện miễn nhiễm.|994761, 1005203|

**VERIFIED_CODE** · 2 và 9 kiểm tra cờ 40001 của phe đối diện hoặc trường cuối bằng 1 trong token gốc, tức áp chót sau khi JS nối số vòng. Cờ 40001 đặt lại đầu mỗi vòng, cờ 40003 khởi tạo khi bắt đầu trận. Xem JS 921787, 992788 và hai handler. R2 vĩ thú 1 của d không chặn hai kỹ năng do chính d phát. Việc chặn thật sự và các nhánh 5, 9 chỉ được thử bằng [dữ liệu tổng hợp](tests/test_phase01.py).

## Kiểm tra ca khó

- **VERIFIED_DATA** · R3 bản sao 109358 ra khỏi hàng. R4.2 hồi sinh với 1961 sau 166504. R4.5 đổi 1189 / 2002 thành 0 / 813. Tiền tố 1 giữ đôi này tại chỗ. R4.6 kỹ năng 50019 trừ 1278 ở d, dẫn tới 0 / 0. Cặp kế là 109358 / 110311 với 1961 / 2179. Xem [trace](evidence/trace.json) và JS 1007180, 456012, 456381.
- **VERIFIED_DATA** · R10.3 còn đúng 1 phía a. R11.2 tăng 0 ở a. R11.3 trừ 1 cả hai bên. Việc làm tròn về 0 hay thay ninja quá sớm sẽ làm sai vòng kế tiếp. Xem [events.tsv](evidence/events.tsv).
- **VERIFIED_CODE** · Trong [ngữ cảnh 983893](evidence/context.tsv), chế độ xem lại dùng fr để chọn màn hình thắng theo phe. [Công cụ](tools/replay.py) suy kết quả từ hàng còn sống trước khi đối chiếu fr. Nếu cả hai cùng hết quân hoặc cùng còn quân, kết quả độc lập để trống.

## Phạm vi

Mỗi bên có một chỉ số đang đấu, ATK cho a và DEF cho d. Dữ liệu không cung cấp đồng thời hai thuộc tính của từng bản sao. Trong events.tsv, before và after thuộc người cũ, next thuộc người đứng đầu sau thay thế. Trace lưu thay đổi có dấu, giá trị sau chặn, cờ và toàn hàng. Công cụ mô tả trạng thái logic sau mỗi bước, bỏ thời gian hoạt ảnh. Nó từ chối opcode ngoài phạm vi và một số chuỗi không hợp lệ.

Replay dùng thứ tự cùng thay đổi đã ghi, không gọi RNG. [Phép thử độc lập](COMBAT_FORMULA_VERIFICATION.md) chỉ sinh lại thay đổi của opcode 4. Một bộ mô phỏng hoàn chỉnh còn phải tự chọn vĩ thú, kỹ năng, mục tiêu, thời điểm và kết quả từ đội hình. Những phần này vẫn mở.
