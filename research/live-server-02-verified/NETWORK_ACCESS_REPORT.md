# Research 02 · Bản cập nhật sau khi owner thu cấu hình

Ngày 17/12/2026. **Đã xác minh bản thu HTTPS của owner.** Kiểm tra ngoại tuyến tại capture-dgktqf2b. Không thử lại yêu cầu mạng bị từ chối. Không có yêu cầu bổ sung tới máy chủ, đăng nhập, truy cập cache hay chạy APK.

Biên nhận ghi GET đúng [URL đã chỉ định](https://hyhw-online-config.oss-ap-southeast-1.aliyuncs.com/hwMagicConfig.json), bắt đầu 09:49:53.011 UTC và kết thúc 09:49:53.620 UTC, curl thoát 0. Khối header HTTP cuối và biên nhận cùng ghi 200. SHA-256 của body khớp biên nhận và giá trị owner cung cấp. SHA-256 header khớp biên nhận. Content-Length khớp 4.608 byte thực tế. Đây là kiểm tra nhất quán các tệp cục bộ. Chưa xác nhận phản hồi HTTP mà APK dùng trùng với bản HTTPS.

[Biên nhận rút gọn](evidence/bootstrap.json) chỉ chứa thông tin đã chọn. Dữ liệu gốc và toàn bộ header vẫn ở thư mục riêng của owner. raw/ trong ZIP để trống. Kiểm tra lại từ thư mục gói trong workspace bằng lệnh sau.

```bash
python3 -B tools/verify_capture.py ../capture-dgktqf2b | cmp - evidence/bootstrap.json
```

Chưa có URL bổ sung đủ điều kiện cho script thu thập. Chi tiết ở [kết luận manifest](RESOURCE_MANIFEST_REPORT.md).
