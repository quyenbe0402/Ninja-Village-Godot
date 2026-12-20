# Manifest tài nguyên · Chưa có URL đủ căn cứ để tải

**0 yêu cầu manifest, 0 bảng tải về.** Chưa có JSON trực tuyến để xác nhận môi trường. Mười mục trong [inventory](RECOVERED_METADATA_INVENTORY.json) đều có tham chiếu staticEnc của C. Trường manifest_member để null vì chưa thể xác minh.

## Các bước đã xác minh tĩnh

1. LoadScreen::onUpdateConfigParams 0x557ba0 lấy khóa qua GOT 0x109d178 → VERSION_CONFIG 0x109f0b8 → 0xd80180. So sánh `8-1-status` bằng strcmp. Nhánh `public` đặt BSResource +0xa8 thành `http://hyhw-design.oss-ap-southeast-1.aliyuncs.com/`. Nhánh test nằm ngoài phạm vi. Không dùng riêng chuỗi host để tải.
2. BSResource::init 0x989774 khởi tạo +0xb0 với chuỗi rỗng ở 0xda81b0 và độ dài 0. Đây chỉ là giá trị khởi tạo. Không tự chuẩn hóa dấu gạch chéo, chèn phiên bản, locale hay thử nhiều biến thể.
3. onPlatformUpdateVersion 0x551c40 có nhánh gọi checkUpdate 0x98a108. sprintf ghép `%s%s/%s` với +0xa8, +0xb0 và resource_remote.ver. Cần biết hai thành phần lúc gọi.
4. Trong callback 0x989f54, nhánh thành công chuyển body bằng atoi, lưu +0x4c và so với bản cục bộ +0x48. Đoạn 0x989fe8 bỏ qua tải danh sách khi bản từ xa nhỏ hơn hoặc bằng bản cục bộ. Nhánh lớn hơn ghép resource_remote.lst. Không gán mặc định 0 cho thiết bị đã có cache.

[Trích kiểm tra ELF](evidence/client.txt) và pseudo-C cùng VA trong live-server/evidence/decompiled là cơ sở phân tích. resource_internal.lst trong APK có 9 khóa, không có khóa version hay mục staticEnc. Chưa biết cấu trúc manifest online.

## Phạm vi phục hồi

Sau khi xác nhận cấu hình công khai, đường dẫn client và điều kiện cập nhật, chỉ xét mục thực có trong manifest. Lưu byte gốc riêng trước xử lý, kèm URL công khai, SHA-256 và độ dài. Dừng khi có yêu cầu xác thực hoặc giới hạn truy cập. Theo 0x528820, nhánh enc xử lý từng byte qua getNum trước khi đọc JSON. Chưa có mẫu hợp lệ để kiểm tra định dạng hay kết luận nội dung.
