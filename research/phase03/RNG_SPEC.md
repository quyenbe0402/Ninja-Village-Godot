# RNG tái lập

**REMAKE_DECISION** · [RandomProvider](src/rules.ts) dùng LCG 32 bit. Seed nguyên không dấu 0–4294967295, kể cả 0. Mỗi lần cập nhật lấy 32 bit thấp của 1664525 × state + 1013904223 bằng Math.imul và >>> 0. Không gọi nguồn số theo thời gian, frame hay môi trường.

Với miền [0,n), lấy cutoff = 2^32 − (2^32 mod n). Nếu raw ≥ cutoff, ghi value=null và rút tiếp. Nếu hợp lệ, value = floor(raw / (cutoff/n)). Mỗi lần ghi tag theo vòng, bên, instance và kỹ năng hoặc thú. Chọn mục tiêu hồi sinh có tag riêng theo vòng, bên và mã hồi. Journal lưu mọi raw, limit, value. Đây là PRNG thử nghiệm, chưa biết thuật toán máy chủ.

- Chance p dùng value < p trong miền 0–99. 0% và 100% vẫn tiêu thụ một lần rút khi đến bước thử. Thiếu điều kiện không tiêu thụ số.
- script là dãy số đã nằm trong miền yêu cầu. Chọn chỉ số hồi sinh cần giá trị nhỏ hơn số người trong danh sách chết. Thiếu số hoặc sai miền báo lỗi. Không fallback sang seed.
- Cùng catalog, input, seed và phiên bản sinh cùng output trong Node và bundle. Restart dùng lại log. [Log seed 106](evidence/generated.json) có 19 lần rút. [Kiểm thử](evidence/core-tests.log) còn bao gồm biên seed, miền bị loại, tái lập và 180 cấu hình xen kẽ hai chế độ.
