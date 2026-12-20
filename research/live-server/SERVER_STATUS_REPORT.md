# Tình trạng ngày 17/12/2026

| Mức | Bằng chứng của owner, OBSERVED | Kiểm tra độc lập |
|---|---|---|
| HOST_REACHABLE | HTTP 200 ở http://8.216.131.160/ | UNKNOWN |
| CONFIG_AVAILABLE | HTTP 200 ở OSS, có metadata | UNKNOWN về body và khả năng client đọc |
| RESOURCE_AVAILABLE | Không có mẫu tải từ xa | UNKNOWN |
| LOGIN_VERIFIED | Chưa thử | UNKNOWN |
| GAMEPLAY_VERIFIED | Chưa thử | UNKNOWN |

09:15:53 UTC, curl không phân giải được tên OSS. 09:15:54 UTC, hệ điều hành từ chối mở socket đến IP. Công cụ web cũng không mở được hai URL. Xem evidence/http.txt. Lỗi nằm trước khi nhận phản hồi HTTP. Không suy ra dịch vụ ngừng hoạt động.

Owner còn ghi nhận connection refused tại 8.136.128.55 và timeout tại 112.124.5.199. Không thử lại hai IP này. Ba IP xuất hiện trong mã C tại 0x55aa0c. 0x98ccf0 có nhánh nối servers.lst với địa chỉ 8.216.131.160 hoặc 8.136.128.55. VERIFIED_CODE về vai trò cung cấp danh sách dự kiến. UNKNOWN về nội dung trang gốc, loại dịch vụ đang chạy, bản cập nhật, danh sách server thực và khả năng chơi. Không gửi yêu cầu đến các đường dẫn suy ra.
