# Những điểm chưa đủ chứng cứ

Mỗi hàng được xếp **UNKNOWN**. Cột cuối mô tả bằng chứng có thể phân biệt các giả thuyết trong một lần kiểm định ngoại tuyến.

| Ưu tiên | Vấn đề | Giới hạn hiện tại | Bằng chứng cần thêm |
|---|---|---|---|
| 1 | Quy tắc sinh sát thương, hòa, cùng chết, thắng trận | [A r1–r14](evidence/A-sample.json) có delta và fr. [B 0x77492c](evidence/asm/774848.txt) đọc user_is_win. Hai nguồn chưa cho thấy thuật toán tạo kết quả tổng quát. | Mã mô phỏng có sẵn hoặc nhiều bản ghi đầu vào và đầu ra cùng build có cả trường hợp hòa. |
| 1 | RNG, điều kiện kích hoạt và thứ tự khi nhiều chiêu cùng hợp lệ | [A 994089](evidence/A-battle.tsv) phát theo hàng đợi. [B 0x76d0b4](evidence/asm/76d0b4.txt) đọc các nhóm hiệu ứng. Phần trăm trong [bảng mô tả](evidence/A-examples.json) không chứng minh cách lấy mẫu. | Mã tính xác suất hoặc bản ghi có trạng thái trước lượt, các ứng viên và kết quả chọn. |
| 1 | Giá trị cụ thể của hệ số B | [B-keys](evidence/B-keys.tsv) chỉ rà 7 tệp JSON rời. [0x52a03c](evidence/asm/52a03c.txt) và [0x52a198](evidence/asm/52a198.txt) có đường tra cứu. | Bản lưu bảng cục bộ đúng build cùng hash và đối chiếu một số chỉ số hiển thị. |
| 2 | Thành phần tổng B và duyên | [0x5126f8](evidence/asm/5126f8.txt) đã khôi phục vòng cộng, còn ngữ nghĩa một số toán hạng. [0x50c5bc](evidence/asm/50c5bc.txt) có 10 nhánh. | Đối chiếu bản ghi skill0 thực với từng nhánh và thay đổi một thành phần tại một thời điểm. |
| 2 | Thời hạn buff, giải hiệu ứng, cộng dồn, nhánh type 38 | [0x773df0](evidence/asm/773df0.txt) cho thấy ghi cờ. [0x76ef64](evidence/asm/76d0b4.txt) xét 38. Chưa có tên nghiệp vụ đáng tin cho toàn bộ slot. | Chuỗi trạng thái trước/sau nhiều lượt cùng hiệu ứng và bảng định nghĩa type. |
| 2 | Khắc hệ bản B và số thực tế bản A | [B 0x52b660](evidence/asm/52b660.txt) trả bool. [A STRATEGY_3_4_1](evidence/A-text.json) là lời hướng dẫn. | Cặp cùng chỉ số, khác hệ, cùng build và không có buff phụ. |
| 2 | Biến thể replay và các trường dự phòng | [A 1054751](evidence/A-context.tsv) dùng c thay vì bce. [B](evidence/asm/76d0b4.txt) có readInt bị bỏ qua. | Mẫu lưu sẵn theo từng mode. Không tự gán ý nghĩa cho trường chưa biết. |
| 3 | Tương đương giữa A, B và video | [Package và chữ ký khác nhau](APK_INVENTORY.md), [video](evidence/videos.tsv) chưa gắn hash bản chạy. | Bằng chứng build cùng phiên quay. |
| 3 | Độ tương đương hai ABI, phần Android Java/Kotlin | [Chỉ mục](FUNCTION_INDEX.md) có hai ABI. Chỉ ARM64 được dịch ngược. [Máy thiếu JADX](evidence/environment.txt). | Kiểm chéo mã ARMv7 và xem đường gọi DEX khi có bản JADX cục bộ. |

**INFERRED** — Máy chủ có thể giữ phần quyết định kết quả với các chế độ nhận phản hồi. Bằng chứng trực tiếp hiện chỉ xác nhận client **nhận** kết quả ở các đường đã chỉ ra trong [BATTLE_PROTOCOL](BATTLE_PROTOCOL.md). Không kết luận toàn bộ logic đều chạy trên máy chủ hay mọi cơ chế A/B giống nhau.
