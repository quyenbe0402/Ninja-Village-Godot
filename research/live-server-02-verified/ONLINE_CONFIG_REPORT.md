# hwMagicConfig.json · Đã xác minh

| Trường | Kết quả |
|---|---|
| HTTP và định dạng | 200 · application/json · UTF-8, không phát hiện khóa trùng hoặc hằng số ngoài JSON |
| Content-Length | 4608 byte |
| SHA-256 body | `1cd4427b6ab0d8fa4bb7520c3328a089e86c5544c3b183be7eb0435c95d0dbbf` |
| Last-Modified | Mon, 09 Nov 2026 02:19:50 GMT |
| ETag | `"6DDEFA2A35327029A852DD050AAF4F2F"` |
| curVersion | Chuỗi 8.1 |
| 8-1-status | public |

## Toàn bộ cấu trúc

Object gốc có 22 khóa, gồm 20 chuỗi và 2 object. Toàn bộ 130 giá trị lá là chuỗi. [Bản tóm tắt theo kiểu dữ liệu](evidence/bootstrap.json) liệt kê từng tên trường và các dạng object lồng nhau.

- Mười khóa trạng thái từ 7-3 tới 7-9 và 8-0 tới 8-2. Chín khóa đầu là public, 8-2 là test. Client C 8.1 tra 8-1-status qua VERSION_CONFIG tại 0x557ba0. Không chọn test.
- Bốn chuỗi điều khiển gồm curVersion, isSnowy (false), showFcm (off) và webCharge. Không suy diễn trạng thái thanh toán.
- Năm URL ứng dụng gồm andDownloadUrl, iosDownloadUrl, andDownloadUrlFP, iosDownloadUrlFP, andDownloadUrlGP. URL còn lại là bbsUrl. Hai HTTP, bốn HTTPS, không URL nào trỏ tới host cập nhật tài nguyên của C. Không đi theo các liên kết này.
- goodsInfo có 23 mục. 17 mục chứa goodsId, price, goodsName, goodsNameFp. Sáu mục giữ hai tên và tách goodsId, price theo hai khóa -1 và 7. Chưa có bằng chứng đây là bảng item hay giá nâng trang bị.
- languages có ba khóa chuỗi số, mỗi khóa chứa label và filePrefix.

| Khóa | label | filePrefix |
|---|---|---|
| 1 | English | localization_EN |
| 2 | Indonesia | localization_ID |
| 3 | Vietnamese | localization_VN |

GameLayer::loadOnLineConfigs (0x54dc18) đọc JSON vào +0x238. NJReadFile::parseStaticJson (0x528820) chuyển chỉ số ngôn ngữ thành chuỗi, lấy filePrefix rồi ghép với tên tài nguyên. Cả ba mục phù hợp cấu trúc này và các thư mục của APK C. Mặc định curLocalization là 1 khi chưa có lựa chọn lưu trước. Không xác nhận locale thực tế của thiết bị. Không dùng filePrefix làm thành phần URL tải manifest.
