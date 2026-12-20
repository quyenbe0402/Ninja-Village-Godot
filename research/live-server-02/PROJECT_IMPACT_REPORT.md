# Tác động dự án · 17/12/2026

**Giữ nguyên Battle Core 03.1 và phạm vi Phase 04.** Không có dữ liệu online mới đủ căn cứ sửa luật. Không sửa dự án Godot, cài APK, truy cập thiết bị hoặc thay đổi dữ liệu các phase trước.

- **Đã xác minh cục bộ** · Khóa chọn môi trường 8-1-status, dạng tra languages theo chuỗi số, giá trị khởi tạo của thành phần đường dẫn và phép so phiên bản trước khi lấy danh sách. Xem [manifest](RESOURCE_MANIFEST_REPORT.md).
- **Rủi ro dữ liệu A** · Khi lập chỉ mục nhiệm vụ, giữ số dòng và các trường phân cảnh để tránh ghi đè hai dòng scid 680. Đây là lưu ý cho lần đối chiếu sau. Chưa xác định lỗi trong Battle Core.
- **Chưa xác minh** · Body cấu hình, manifest, 10 bảng, số ô đội hình theo cấp, đăng nhập và khả năng chơi. Giữ nguyên 85 cặp chưa hỗ trợ. Chỉ cân nhắc chuyển luật khi có bằng chứng tương đương trên A và phê duyệt riêng.

## Kiểm định

Chạy `sha256sum -c MANIFEST.sha256` ở gốc gói giải nén. Thư mục raw/ rỗng vì chưa nhận byte từ xa. Chỉ các tệp thường ngoài chính manifest được liệt kê. SHA-256 ZIP nằm riêng cạnh ZIP.

[Hướng dẫn thu](NETWORK_ACCESS_REPORT.md) dùng Python 3 và curl. So sánh A cần workspace gốc. Tái lập phần ELF bằng tools/check_client.py với APK C ở vị trí gốc, pyelftools và Capstone 6. Gói không chứa APK hoặc dữ liệu riêng của thiết bị.
