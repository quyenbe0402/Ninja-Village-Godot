# Cấu hình khởi động · APK C 8.1 (13)

Nguồn yêu cầu là [hwMagicConfig.json](https://hyhw-online-config.oss-ap-southeast-1.aliyuncs.com/hwMagicConfig.json). Tại 0x55bb4c, client dùng HTTP cùng host và đường dẫn. Chưa xác nhận hai giao thức trả cùng byte.

| Trường | Research 02 | Owner theo CONFIG_ANALYSIS.md của Research 01 |
|---|---|---|
| HTTP | Chưa nhận phản hồi | 200 |
| Content-Type và JSON hợp lệ | Chưa kiểm tra được | application/json, chưa có body |
| Content-Length | Chưa có header | Báo 4608 byte |
| Last-Modified | Chưa có header | 09 Nov 2026 |
| ETag | Chưa có header | 6DDEFA2A35327029A852DD050AAF4F2F |
| SHA-256 | Chưa có byte để băm | Chưa cung cấp |
| Version, cấu hình public, languages, filePrefix | Chưa có giá trị trực tuyến | Chưa cung cấp |

## Điều kiện đối chiếu từ mã

- Callback 0x55cf64 gọi GameLayer::loadOnLineConfigs tại 0x54dc18. Json::Reader ghi vào GameLayer +0x238. Nhánh đọc curLocalization dùng mặc định 1, ghi +0x264. Giá trị đã lưu có thể khác.
- NJReadFile::parseStaticJson 0x528820 chuyển số sang chuỗi trước khi tra `languages["1"].filePrefix` cho giá trị mặc định. Sau đó ghép theo `%s/%s`. Cần kiểm tra đối tượng có khóa dạng chuỗi số và prefix kiểu chuỗi. Mã dùng `localization_EN/%s` khi đối tượng online là null. Chưa chứng minh thiếu một khóa cũng kích hoạt dự phòng.
- [ELF ARM64](evidence/client.txt) xác định VERSION_CONFIG trỏ đến `8-1-status`. Đây là khóa chọn môi trường. Giá trị phiên bản trong JSON và số phiên bản tài nguyên vẫn chưa biết. filePrefix dùng cho đường dẫn đọc bảng, chưa có chứng cứ để gán nó cho thư mục manifest.

Khi tải thành công, inspect_config.py kiểm SHA-256 body và headers theo biên nhận, độ dài nếu có, JSON UTF-8, khóa trùng, các trường phiên bản, nhánh public và prefix theo mã ngôn ngữ. Kiểm tra cấu trúc này chưa chứng minh client đã chạy thành công. Chỉ chia sẻ kết quả đã duyệt và loại thông tin nhạy cảm.
