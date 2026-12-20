# Research 02 · Quyền mạng · 17/12/2026

**Bị chặn trước HTTP.** Cơ chế xét duyệt tự động của Codex từ chối yêu cầu nâng quyền cho đúng một GET đến [cấu hình HTTPS](https://hyhw-online-config.oss-ap-southeast-1.aliyuncs.com/hwMagicConfig.json) vì phiên đặt `sandbox_approval=false`. Công cụ web cũng không mở được URL. Trong sandbox, curl thoát 6 khi phân giải tên miền. Giá trị 000 là ký hiệu của curl khi chưa có phản hồi. Xem [nhật ký](evidence/network.txt). Chưa thể kết luận về tình trạng máy chủ.

Owner đã báo HTTP 200 cho cấu hình và trang gốc IP. Không truy vấn lại IP, không quét thư mục, không thay đổi sandbox. Chưa được cấp quyền chạy APK C nên chưa kiểm tra Android, cập nhật, danh sách server, đăng nhập hoặc cache.

## Thu riêng trên Ubuntu

Chạy trong terminal ngoài sandbox bằng tài khoản thường, cần Python 3 và curl.

```bash
python3 -B "$HOME/Dự án/Ninja-Village-Godot/research/live-server-02/tools/capture.py"
```

Nếu dùng bản giải nén, chạy `python3 -B tools/capture.py` tại gốc gói. Bản thích nghi từ Research 01 loại bỏ GET đến IP, chỉ giữ URL HTTPS cố định, không theo chuyển hướng, không thêm cookie hoặc xác thực. Giới hạn 20 giây và 2 MiB. Thư mục riêng `capture-*` nằm cạnh thư mục nghiên cứu, umask 077. Mỗi lần chạy tạo thư mục mới.

Giữ riêng body, headers, receipt.json và inspection.private.json. Chỉ cần báo tên thư mục để đối chiếu tại máy. HTTP khác 200 hoặc lỗi tải sẽ dừng trước phân tích. Nếu có yêu cầu quyền truy cập, dừng nhánh. Công cụ không tự tải manifest. Bản thu sau khi đóng gói không làm thay đổi báo cáo hay ZIP này.

Kiểm tra ngoại tuyến bằng `python3 -B tools/test_local.py`. Tám trường hợp tổng hợp đã đạt, xem [kết quả](evidence/local-tests.txt). Các mẫu này chỉ thử bộ kiểm tra JSON và biên nhận.
