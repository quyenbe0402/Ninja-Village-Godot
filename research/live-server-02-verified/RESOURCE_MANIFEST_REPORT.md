# Kết luận về tài nguyên công khai

**Xác định được gốc public, chưa xác minh được URL đầy đủ của resource_remote.ver hoặc resource_remote.lst.** Cấu hình không chứa tên hai tệp, staticEnc, đuôi .enc hay URL thuộc host tài nguyên. Không có nguồn độc lập trong bản thu để tải mười bảng ưu tiên.

## Bằng chứng mới quyết định việc dừng

1. Trong Research 01, live-server/evidence/decompiled/55cf64_LoadScreen__onGetServerConfigs.c dòng 37 và 53 cho thấy client gọi loadOnLineConfigs rồi getBoom. Cấu hình khởi động chỉ là bước đầu.
2. Kiểm tra bổ sung callback LoadScreen::onGetBoom (0x557d38) của libgame.so ARM64 cho thấy trên nhánh tiếp tục sau kiểm tra phản hồi, client lấy một trường token, gán vào BSResource +0xb0 rồi gọi onUpdateConfigParams. [Trích đoạn ARM64](evidence/client.txt) ghi thao tác gán tại 0x557ef0–0x557ef8 và lời gọi tại 0x557f14. Không có giá trị token trong báo cáo. Chuỗi trống khi khởi tạo không chứng minh thành phần này trống lúc cập nhật.
3. Nhánh public tại 0x557ba0 chọn gốc `http://hyhw-design.oss-ap-southeast-1.aliyuncs.com/`. checkUpdate (0x98a108) cần cả gốc lẫn thành phần động khi tạo đường dẫn phiên bản. Callback 0x989f54 chỉ chuyển sang lấy danh sách trên nhánh thành công khi số phiên bản từ xa lớn hơn bản cục bộ. curVersion 8.1 không chứng minh giá trị số này.
4. startUpdate (0x989c5c) tiếp tục dùng thành phần động với tên tệp từ danh sách. Không thể xác nhận tên bảng nào thực sự có trong danh sách từ xa.

Đây là phụ thuộc vào bước kiểm soát truy cập của client. Chưa có bằng chứng về phản hồi 401/403 vì không gửi yêu cầu. Dừng trước bước này, không lấy hay dùng token, không thử đường dẫn rỗng hoặc biến thể, không tạo script tải dựa trên giả định. Có thể tiếp tục ngoại tuyến từ manifest hoặc tài nguyên được nhà phát hành cung cấp công khai hoặc được xuất hợp lệ bằng chức năng thông thường của ứng dụng. Không cần chia sẻ phiên đăng nhập, token hay URL có thông tin xác thực.
