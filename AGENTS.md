# Quy tắc thường trực cho Ninja Village

Phạm vi áp dụng là toàn bộ kho. Bản phục hồi duy nhất nằm ở `restoration/godot/`. Chỉ tiếp tục khi có chỉ dẫn phục hồi của chủ dự án. Các lộ trình cũ, hướng dẫn chạy BattleLab và đề xuất tự động trong hồ sơ nghiên cứu đã hết hiệu lực.

## Kế hoạch do chủ dự án phê duyệt

Đọc toàn bộ `Ninja-Village-Restoration.md`, tệp này và `RESTORATION_BASELINE.md` trước khi triển khai. Kế hoạch của chủ dự án là nguồn có thẩm quyền về phạm vi, thứ tự và quy trình phục hồi. Nếu thiếu bản gốc, yêu cầu chủ dự án cung cấp. Không tự định nghĩa mã, biểu mẫu, tiêu chí nghiệm thu hay phạm vi còn thiếu.

- Ưu tiên tuyệt đối tính trung thực với tư liệu đã cung cấp. Không thiết kế lại game, vẽ bù hoặc khởi động lại Phase 04–08.
- Theo Section A, bắt đầu R00 và chỉ làm các phần R01 có chứng cứ độc lập. Ưu tiên B00, B01, B02, B03 theo đúng định nghĩa trong kế hoạch.
- Mỗi khoảng trống cần một phiếu theo Section B. Theo Section C, viết prompt tiếng Anh độc lập, đầy đủ để chủ dự án tự chuyển cho mô hình khác. Không gửi tư liệu riêng ra ngoài.
- Theo Section D, đối chiếu độc lập kết quả trả về với tư liệu đúng phiên bản trước khi tích hợp. Câu trả lời của mô hình không tự trở thành chứng cứ.
- Báo cáo tiến độ bằng tiếng Việt. Phân biệt kết quả đã kiểm tra, việc đã triển khai và câu hỏi còn mở. Chỉ kiểm thử liên quan trực tiếp. Không dựng thêm hệ thống tự động hóa ngoài phạm vi.

## Mục tiêu và giới hạn

1. Ưu tiên độ trung thực với tư liệu gốc do chủ dự án cung cấp.
2. Không tự đặt công thức gameplay.
3. Không tự đặt chỉ số nhân vật.
4. Không tự đặt điều kiện tiến trình, huấn luyện hay tiến hóa.
5. Không tự đặt giá, tiền tệ, phần thưởng hoặc tỉ lệ rơi.
6. Không tự tạo chiến dịch, ải hay nội dung cốt truyện.
7. Chỉ thay hình ảnh thiếu bằng hình khác khi chủ dự án cho phép rõ ràng.
8. Không gán cơ chế chưa xác minh cho game gốc.
9. Mỗi quy tắc gameplay phải dẫn nguồn cụ thể, phiên bản, vị trí bằng chứng, phạm vi kết luận và phân loại.
10. Thông tin còn thiếu giữ nguyên UNKNOWN đến khi đủ bằng chứng. Không lấp chỗ trống bằng mặc định.
11. Tách từng phiên bản, APK và bản cập nhật. Không ghép ngầm quy tắc giữa chúng.
12. Bản offline phải giữ hành vi quan sát được trong giới hạn của bằng chứng.
13. Không tạo bài tập lập trình hoặc thử nghiệm tự động hóa ngoài dự án.
14. Phải có sự đồng ý của chủ dự án trước khi thay engine hay nền tảng phát triển.
15. Godot là engine phát triển chính.

## Phân loại chứng cứ

| Nhãn | Cách dùng |
|---|---|
| VERIFIED | Đã đối chiếu được từ nguồn gốc xác định. Nêu rõ điều đã kiểm chứng. |
| OBSERVED | Ghi nhận ở một ảnh, đoạn video hoặc phiên chạy xác định. Giới hạn kết luận trong mẫu đó. |
| INFERRED | Suy luận có cơ sở, cần đối chiếu thêm. |
| EXPERIMENTAL | Mô hình thử nghiệm độc lập, chỉ dùng cho nghiên cứu. |
| UNKNOWN | Chưa đủ bằng chứng hoặc nguồn mâu thuẫn. |
| REJECTED | Đã bác bỏ hoặc bị loại khỏi phạm vi phục hồi. |

Ghi lại mã APK, tên gói, phiên bản, bản vá nếu biết và dấu vết đủ để kiểm tra lại như đường dẫn, bảng, trường, mã bản ghi hoặc mốc video. Giữ nhãn lịch sử trong hồ sơ gốc. Một trường dữ liệu VERIFIED không xác minh công thức sử dụng nó. Không đưa giả thuyết, mã thử nghiệm hay luật bị loại vào runtime.

## Bảo toàn và quy trình Git

- Giữ nguyên nguồn, bảng giải mã, chứng cứ, công cụ trích xuất, lịch sử và thay đổi riêng. Không sửa tệp lưu cá nhân. Dùng thư mục tạm cho kiểm thử ghi dữ liệu.
- Không commit APK, tài nguyên độc quyền, capture, khóa, thông tin đăng nhập, dữ liệu người chơi hoặc bản sao lưu riêng. Không công khai kho.
- Làm trên nhánh riêng. Kiểm tra trạng thái, diff, dữ liệu và các kiểm thử liên quan trực tiếp trước khi commit. Cập nhật tài liệu, báo cáo nguồn, giới hạn và kết quả thực tế.
- Gửi thay đổi lên kho riêng theo chỉ dẫn. Không force push, viết lại lịch sử, xóa nhánh từ xa, tự merge hoặc sửa trực tiếp main. Chờ đánh giá độc lập trước khi tích hợp.
- Bảo toàn kiểm thử liên quan đến game trong khu nghiên cứu. Không dùng kết quả mô phỏng, ảnh dựng hay kiểm thử tự khớp làm chứng cứ cho cơ chế gốc.
