# Android · Task 10 còn mở

**Kết quả** · Build và xác minh tĩnh đạt. Chưa có lượt chạy runtime trên thiết bị Android. Không thực hiện lệnh cài đặt hoặc bật/tắt chế độ máy bay.

[APK](BattleLab-Phase03-debug.apk) · [SHA-256](BattleLab-Phase03-debug.apk.sha256) · [Build log](evidence/android-build.log) · [Kiểm tra môi trường](evidence/runtime-probe.log)

|Hạng mục|Bằng chứng hiện có|Trạng thái thiết bị|
|---|---|---|
|SDK và đóng gói|Platform 36, build-tools 36.1.0, min API 26, package local.nv.phase03, phiên bản 0.3, chữ ký v2/v3 hợp lệ.|Chưa mở ứng dụng.|
|Ngoại tuyến|Không khai báo INTERNET, WebView chặn mạng. Assets là nội dung cục bộ trong APK.|Chưa thử chế độ máy bay.|
|Nạp tài nguyên|So từng byte giữa app và assets trong APK, kiểm 37 trang ảnh không quá 2048 × 2048.|Chưa kiểm GPU, mất context hoặc áp lực RAM.|
|Âm thanh|hit.mp3 có trong APK. Thử hành vi gọi play bằng mock, chỉ phát cue khi bước va chạm đạt ngưỡng.|Chưa kiểm loa, trễ và chính sách autoplay.|
|Điều khiển|Ba ca mô phỏng DOM và Canvas đạt, có thao tác tạm dừng, tiếp tục, bỏ qua và phát lại.|Chưa thử touch, safe area và thay đổi vòng đời hệ điều hành.|
|FPS|ui.js cập nhật tốc độ callback requestAnimationFrame trên cửa sổ ít nhất một giây khi chạy.|Chưa có số đo, không dùng 24 fps của video.|
|Bộ nhớ|BattleLab.java lấy Debug.getPss mỗi 2,5 giây khi Activity hoạt động. Hiện MiB ở giao diện dưới tiêu đề trận.|Chưa đo. PSS của tiến trình chủ không cộng tiến trình renderer WebView riêng.|

Không thấy emulator, system-images, AVD, /dev/kvm hoặc USB trong môi trường. ADB hệ thống 34.0.5 và ADB SDK 37.0.3 đều dừng lúc mở listener cục bộ do Operation not permitted. Không có đích chạy Android khả dụng. Godot Linux cũng vắng mặt, đây là blocker riêng, không liên quan mã Battle Core. Quyết định engine phát hành vẫn mở.

[Build script](tools/android.sh) tạo khóa debug riêng trong ~/.android/battlelab-debug.p12 nếu chưa có và tái sử dụng trên máy này. Đã đối chiếu hai lần build cùng fingerprint chứng thư. Không kèm khóa ký. Bản build ở máy khác sẽ có khóa khác. Đây là bản kiểm định nội bộ.

## Quy trình còn phải kiểm trên thiết bị được phép

Ghi model, Android, phiên bản WebView, chế độ pin và ứng dụng đang chạy. Kiểm khởi động nguội trong chế độ máy bay. Thử seed 106 và 42 với đội mặc định, bao gồm clip thú 9 và Tsunade. Đối chiếu số cuối, thiếu texture, nút, cue, nút Home rồi resume và Skip trong lúc phát. Ghi FPS cùng PSS sau tải và sau nhiều lần Restart. Tách số bộ nhớ renderer nếu có. Không suy thời gian thực từ kiểm thử giả lập giao diện.
