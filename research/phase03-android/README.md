# Kiểm thử Battle Lab 03 trên Android

Tiếp tục [Task 10](../phase03/ANDROID_RUNTIME_REPORT.md). Bộ kiểm thử hiện cài [Battle Lab 0.3.1](BattleLab-0.3.1-debug.apk) thay cho [bản 0.3](../phase03/BattleLab-Phase03-debug.apk) bị lỗi Canvas trên WebView. [Báo cáo thiết bị](ANDROID_RUNTIME_REPORT.md). Thư mục này độc lập với bản đã đóng gói, các phase cũ và project Godot.

## Chạy trên điện thoại

Nếu đang dùng scrcpy qua Wi-Fi, giữ cửa sổ đó mở và gõ `~/test-game` trong Terminal thứ hai. Lệnh tắt trên máy này dùng địa chỉ ADB đang dùng khi thiết lập và kiểm tra model Xiaomi 2211133G trước khi cài. Nếu địa chỉ Wi-Fi thay đổi, chạy `~/test-game --serial IP:CỔNG` với địa chỉ hiện trong scrcpy. Lệnh chỉ dùng kết nối ADB đã có. Giữ Wi-Fi hoạt động trong suốt lượt kiểm thử qua mạng.

### Kết nối USB

Mở khóa điện thoại, bật Gỡ lỗi USB, kết nối cáp dữ liệu và cho phép máy tính này khi điện thoại hỏi. Trong Terminal Ubuntu chạy

```bash
python3 "$HOME/Dự án/Ninja-Village-Godot/research/phase03-android/run.py"
```

- Lệnh chờ tối đa 60 giây nếu chưa thấy thiết bị, thiết bị đang offline hoặc đang chờ cấp quyền. Nếu màn hình bị khóa, chương trình chờ thêm tối đa 60 giây để người dùng mở khóa. Khi đã nhận diện thiết bị, lệnh giữ nguyên mã máy trong lúc chờ. Thêm `--check` để kiểm tra ngay SHA-256, kết nối và phiên bản Android mà không cài đặt. Nếu có nhiều thiết bị, dùng `adb devices` rồi thêm `--serial MÃ_MÁY` để chọn đúng máy.
- Lệnh mặc định cài hoặc cập nhật hai gói `local.nv.phase03` và `local.nv.phase03.test` có cùng chứng thư. Xác nhận cài trên điện thoại nếu được hỏi. Cả hai gói vẫn còn trên máy sau khi chạy. Lệnh không cài APK nguồn, xóa dữ liệu, thay đổi mạng hoặc bật chế độ máy bay.
- Để màn hình sáng và giữ ứng dụng ở phía trước khoảng một phút. Nếu muốn kiểm tra khi ngoại tuyến, có thể bật chế độ máy bay thủ công trước khi chạy qua USB. Script ghi trạng thái chế độ máy bay và tiết kiệm pin lúc bắt đầu.
- Mỗi lần chạy ghi vào thư mục riêng `results/<thời gian>/` từ trước khi gọi ADB. Xem `progress.txt` để biết đã chạy đến bước nào và `error.txt` nếu gặp lỗi. Tệp `device.json` chứa thông tin thiết bị và mã băm. `instrumentation.txt` lưu phản hồi kiểm thử. `battle.json` chỉ được tạo khi cả hai ca đạt.

## Kết quả tham chiếu trên Node

Dùng đội mẫu và chế độ strict. Cả hai trận kết thúc sau 5 vòng, bên thủ còn duy nhất nhân vật số 102. Các số dưới đây là giá trị để đối chiếu khi chạy Android.

| Seed | Số sự kiện | Lượt rút | Sức mạnh còn lại |
|---|---:|---:|---:|
| 106 | 22 | 19 | 532 |
| 42 | 24 | 20 | 44 |

Bộ kiểm thử nạp kịch bản vào WebView bằng Android Instrumentation. Kịch bản chờ hai trận phát hết, kiểm tra ảnh đã nạp, kết quả, nhật ký, dừng và tiếp tục, tốc độ 2×, 4×, 1×, ba lượt Restart và Skip mỗi trận. Kịch bản kích hoạt nút qua DOM. Cần kiểm tra trực tiếp thao tác chạm, vùng an toàn quanh camera và thanh điều hướng, hình vẽ, âm thanh, bấm Home rồi quay lại khi đang phát.

- `fps` lấy các mẫu nhịp requestAnimationFrame do giao diện báo trong lượt phát đầu của mỗi seed. Phép đo có chi phí của bộ kiểm thử.
- `pssKiB` ghi PSS của tiến trình ứng dụng khi vào màn hình đội hình, cuối trận và sau ba lượt phát lại. Bộ lấy mẫu cập nhật mỗi 2,5 giây, không cộng tiến trình render riêng của WebView.
- `launchRequestToReadyMs` tính từ lúc bộ kiểm thử báo ADB có thể mở Activity đến khi WebView tải xong và nút bắt đầu sẵn sàng. Thời gian tạo tiến trình trước đó nằm ngoài phép đo.

## Kiểm tra và dựng lại

Chạy các lệnh sau tại thư mục này. Hai bộ kiểm thử cục bộ chạy trên máy tính với DOM, thời gian và phản hồi ADB mô phỏng. Chỉ kết quả trên điện thoại mới xác nhận được runtime Android.

```bash
node test-check.mjs
python3 -B test_run.py -v
```

Khi sửa ứng dụng trong `runtime/`, chạy `bash build-app.sh`. Script tạo bản sao tạm của thư mục app Phase 03 rồi thay ui.js và phần Android. Khi sửa công cụ kiểm thử ở thư mục gốc hoặc assets/check.js, chạy `bash build.sh`. Sau khi dựng lại, chạy cả hai bộ kiểm thử. Cần JDK, Android SDK 36, build-tools 36.1.0, zip và khóa debug đã dùng để ký Battle Lab trên máy này. Build dừng nếu chứng thư không khớp.
