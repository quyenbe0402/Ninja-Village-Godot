# Battle Lab 0.3.1 trên Xiaomi 13

Ngày 17/12/2026, [bản debug 0.3.1](BattleLab-0.3.1-debug.apk) đã chạy đủ hai trận mẫu trên Xiaomi 2211133G, Android 15 API 35, WebView 159.0.8154.58, màn hình 1080 × 2400. [Thông tin thiết bị và SHA-256](results/20261217-145829-842336/device.json) · [Kết quả](results/20261217-145829-842336/battle.json) · [Phản hồi Android](results/20261217-145829-842336/instrumentation.txt).

| Seed | Thắng | Số vòng | Sức mạnh còn lại | Sự kiện / lần rút | FPS trung bình | Khoảng FPS |
|---|---|---:|---:|---:|---:|---:|
| [106](results/20261217-145829-842336/battle106.png) | Thủ | 5 | 532 | 22 / 19 | 58,8 | 55,4–60,4 |
| [42](results/20261217-145829-842336/battle42.png) | Thủ | 5 | 44 | 24 / 20 | 59,1 | 49,5–60,4 |

Hai kết quả khớp tham chiếu Node, còn một nhân vật số 102. WebView tải lần lượt 24 và 32 ảnh cần thiết. Đã kiểm tra dừng, tiếp tục, mở nhật ký, đổi tốc độ 2×, 4× và 1×, Restart và Skip ba lần mỗi trận. Nhật ký trận không đổi sau phát lại.

## Lỗi đã xử lý

- [Bản 0.3 trên máy thật](results/20261217-145441-424685/battle106.png) dừng ở khung đầu. Canvas báo thiếu đối số tại ui.js dòng 111. [Bản sửa](runtime/ui.js) giữ nguyên tỷ lệ dọc khi lật ảnh ngang. Kiểm thử mô phỏng giờ kiểm tra cả hai đối số.
- [Khung chứa WebView](runtime/BattleLab.java) dành chỗ cho thanh hệ thống. [Màn hình đội hình](results/20261217-145829-842336/setup.png) hiển thị tiêu đề bên dưới thanh trạng thái. Đóng nhật ký hoặc Restart đưa sân đấu về đầu trang. [Ảnh sau khi đóng](results/20261217-145829-842336/after-journal.png).
- Công cụ kiểm thử chờ người dùng mở khóa, giữ sáng trong Activity kiểm thử và báo cho ADB mở Activity khi bộ theo dõi đã sẵn sàng. Không thay thời gian tắt màn hình của hệ thống.
- Giữ nguyên thư mục phase03 và Godot. Đã đối chiếu manifest SHA-256 Phase 03, 49 kiểm thử cũ và 11 kiểm thử cục bộ cho bản Android. Tất cả đạt. Các tệp assets trong APK ngoài ui.js trùng từng byte với bản 0.3.

## Đo trên thiết bị

- Trung bình số học của 14 và 18 mẫu requestAnimationFrame khi phát lần đầu. Số đo có tính ảnh hưởng của scrcpy, kiểm thử và chụp ảnh. Không đo riêng số khung GPU đã trình bày.
- PSS tiến trình ứng dụng lần lượt 114,8 MiB ở đội hình, 174,5 và 173,4 MiB sau trận 106 và ba lượt phát lại, 170,7 và 181,9 MiB sau trận 42 và ba lượt phát lại. Chưa cộng renderer WebView riêng. Năm mẫu chưa đủ để kết luận về rò rỉ bộ nhớ.
- Thời gian từ tín hiệu yêu cầu ADB mở Activity đến khi giao diện sẵn sàng là 526 ms. Số này không bao gồm khởi động tiến trình kiểm thử.
- Mở ứng dụng độc lập, chạm nút bắt đầu qua ADB, về Home ba giây và mở lại tác vụ đang chạy. [Trước Home](results/20261217-145829-842336/before-home.png) · [Sau Home](results/20261217-145829-842336/after-home.png) · [Kết quả cuối 532](results/20261217-145829-842336/finish-home.png).
- Android ghi nhận luồng âm thanh của ứng dụng với trạng thái streamVolume bị tắt. Giữ nguyên âm lượng điện thoại. Chưa xác nhận tiếng qua loa hoặc độ trễ. APK không yêu cầu quyền Internet. Chế độ máy bay và tiết kiệm pin đều tắt khi chạy qua Wi-Fi. Chưa kiểm tra chế độ máy bay.
