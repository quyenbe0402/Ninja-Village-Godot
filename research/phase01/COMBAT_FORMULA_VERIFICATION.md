# Kiểm tra sát thương giao tranh

**VERIFIED_DATA** · Cả 14 lần opcode 4 đều khớp hai vế. **INFERRED** · Quy tắc lấy số nhỏ hơn giải thích được trận này. Chưa thể kết luận mọi chế độ, trường hợp hòa hay mã máy chủ đều dùng nó.

## Phép dự đoán

[Hàm predict_contact](tools/replay.py) chỉ nhận hai số ngay trước giao tranh. Gọi m = min(ATK, DEF). Dự đoán lượng mất của mỗi bên là m và trạng thái tiếp theo là (ATK − m, DEF − m). Chỉ sau dự đoán mới đọc hai thay đổi có dấu để so với −m. Cột thực ghi độ lớn chung khi hai bên cùng mất một lượng. Sai số bằng dự đoán trừ thực. [Bảng TSV](evidence/contacts.tsv) dẫn tới [bce](evidence/A/battleSample.json), chỉ số hành động tính từ 1, bỏ tiền tố đếm.

| Vòng | ATK trước | DEF trước | Dự đoán | Thực | Sai số | Chứng cứ | Kết luận |
|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 2549 | 1168 | 1168 | 1168 | 0 | bce.r1[3] 4_1_-1168_-1168_0 | PASS |
| 2 | 803 | 745 | 745 | 745 | 0 | bce.r2[5] 4_1_-745_-745_0 | PASS |
| 3 | 58 | 1598 | 58 | 58 | 0 | bce.r3[1] 4_0_-58_-58_0 | PASS |
| 4 | 1189 | 2002 | 1189 | 1189 | 0 | bce.r4[5] 4_0_-1189_-1189_0 | PASS |
| 5 | 1650 | 2179 | 1650 | 1650 | 0 | bce.r5[3] 4_0_-1650_-1650_0 | PASS |
| 6 | 1426 | 429 | 429 | 429 | 0 | bce.r6[2] 4_1_-429_-429_0 | PASS |
| 7 | 997 | 1916 | 997 | 997 | 0 | bce.r7[2] 4_0_-997_-997_0 | PASS |
| 8 | 1375 | 894 | 894 | 894 | 0 | bce.r8[3] 4_1_-894_-894_0 | PASS |
| 9 | 882 | 1083 | 882 | 882 | 0 | bce.r9[2] 4_0_-882_-882_0 | PASS |
| 10 | 713 | 712 | 712 | 712 | 0 | bce.r10[3] 4_1_-712_-712_0 | PASS |
| 11 | 1 | 692 | 1 | 1 | 0 | bce.r11[3] 4_0_-1_-1_0 | PASS |
| 12 | 857 | 845 | 845 | 845 | 0 | bce.r12[2] 4_1_-845_-845_0 | PASS |
| 13 | 13 | 1090 | 13 | 13 | 0 | bce.r13[2] 4_0_-13_-13_0 | PASS |
| 14 | 925 | 916 | 916 | 916 | 0 | bce.r14[2] 4_1_-916_-916_0 | PASS |

## Đối chứng độc lập

1. Lần phát lại thông thường dùng các thay đổi của những bước đã qua. Mỗi lần dự đoán không đọc sát thương hiện tại. JS 999225 trong [js.tsv](evidence/js.tsv) chỉ áp dụng hai số đã có.
2. [verify.py](tools/verify.py) xóa fr và mọi trường sau opcode cùng phía của cả 14 lần giao tranh trước khi chạy lại. Mỗi lần tự trừ m rồi chuyển trạng thái đó sang bước kế. Không dùng lại trạng thái trung gian của lần phát thông thường. [control.json](evidence/control.json) ghi kết quả, 39/39 bước trùng hàng trước, sau, thay đổi, chỉ số sau chặn và cờ. Kết quả 1, còn 9. Thứ tự và các hiệu ứng ngoài opcode 4 vẫn lấy từ log.
3. Đối chứng âm sửa trong bộ nhớ lần cuối thành −915 ở cả hai vế. Dự đoán vẫn là 916, sai số +1, kết luận FAIL, còn 10 / 1. [Kiểm thử](tests/test_phase01.py) còn thay một vế và đảo fr riêng biệt.

## Tách sát thương khỏi hiệu ứng

[effects.tsv](evidence/effects.tsv) dùng cơ số ngay trước từng hành động, làm tròn xuống độ lớn rồi mới gắn dấu. Đây là phép thử giả thuyết có điều kiện trên log.

- **INFERRED** · Sáu lần opcode 3 khớp nếu dùng phía đã cho, 15% thường, tăng 30% khi hệ 6 hoặc bản sao 109358 được vĩ thú 7 đổi hệ ở R1 và giữ sang R2. Căn cứ [STRATEGY_3_4_1](evidence/A/StringResources_En.json), [Beast 7 cấp 2](evidence/A/Beast_En.json), JS 461622. R11 tăng 0 khi ATK bằng 1 nên không phân biệt được các tỷ lệ nhỏ. Chưa chứng minh thời hạn, cách chọn phía hay trường hợp Super.
- **INFERRED** · Vĩ thú 9 cấp 2 ở R9 lấy 40% chênh 1003 được 401. Cấp 1 ở R10 lấy 32% chênh 752 được 240. Hai lần chuyển trái dấu khớp [Beast 9](evidence/A/Beast_En.json) và ab, db trong mẫu. Chưa kiểm tra khi người gọi mạnh hơn.
- **VERIFIED_DATA** · Trong 7 kỹ năng có thể thử trực tiếp tỷ lệ cơ bản từ [NinjiaSkillInfo](evidence/A/NinjiaSkillInfo_En.json), R2.2, R6.1, R11.1 khớp. Bốn sai lệch dưới đây bác bỏ việc luôn nhân thẳng tỷ lệ vào chỉ số hiện tại.

| Vòng.bước | Mẫu / skill | Cơ số × tỷ lệ | Dự đoán có dấu | Log | Log − dự đoán |
|---|---|---|---:|---:|---:|
|4.3|19 / 50114|1828 × 19%|−347|−430|−83|
|5.1|111 / 50006|1961 × 28%|−549|−614|−65|
|10.2|85 / 50065|441 × 55%|+242|+271|+29|
|12.1|69 / 50034|691 × 20%|+138|+154|+16|

**UNKNOWN** · Mức lệch vượt sai số làm tròn một đơn vị. [Beast](evidence/A/Beast_En.json) và [Magic](evidence/A/NinjiaMagicSkillInfo_En.json) có mô tả tăng hiệu lực theo hệ hoặc đối thủ. Log thiếu danh sách hệ số thực sự áp dụng nên chưa gán nguyên nhân. Với 60006, 50116, 50007 thiếu thưởng trang bị, 60028 thiếu bản sao chết được chọn, 50019 chỉ nêu trần 80%. Không dùng sát thương quan sát để suy ngược hệ số rồi coi đó là bằng chứng.

**OBSERVED** · [Video](VIDEO_EVIDENCE.tsv) có 84 cặp đọc được phù hợp phép trừ đối xứng. Chúng được chọn thủ công bằng cả hình trước lẫn sau, có thiên lệch lựa chọn và khác nền tảng. Không gộp vào tỷ lệ 14/14 của A. V3_282-283 có hiệu ứng riêng, xem [giới hạn](UNKNOWN_MECHANICS_UPDATED.md).
