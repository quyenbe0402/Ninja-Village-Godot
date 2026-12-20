# Android · Task 06

**Phase 03.1 chưa được chạy trên thiết bị.** Build, chữ ký và kiểm tra gói đã đạt. Không đánh dấu Android runtime PASS.

- [ADB](evidence/adb-preflight.log) đã thấy Xiaomi 2211133G. Bản đang cài lúc kiểm tra là 0.3.1, versionCode 2. Không tự động cài bản mới khi chưa có xác nhận riêng.
- [APK mới](BattleLab-Phase03.1-debug.apk) có package local.nv.phase03, versionCode 3, versionName 0.3.1.1 để phân biệt với bản sửa giao diện trước. [Build và xác minh chữ ký](evidence/android-build.log) · [SHA-256](BattleLab-Phase03.1-debug.apk.sha256) · [Kiểm tra gói](evidence/verify.log). Không yêu cầu INTERNET. Từng tệp app được so byte với assets của APK.
- Bản trước đã chạy trên Android 15. Kế thừa cách sửa Canvas scale hai tham số, khoảng trống cho thanh trạng thái, cuộn về đầu sân sau Nhật ký và Restart. Ảnh và số đo của APK cũ không được dùng làm kết quả cho bản mới.
- [Chromium Linux](evidence/browser.log) đã thử cấp 1, 29, 30 và 60, phát hai trận mẫu, dừng, tăng tốc, xem nhật ký, phát lại và bỏ qua. [Ảnh cấp 29](evidence/browser-lock.png) · [Seed 106](evidence/browser-106.png) · [Seed 42](evidence/browser-42.png). Đây là kiểm tra trình duyệt desktop.

## Quy trình thiết bị khi được phép

[Bộ kiểm thử](android-test/assets/check.js) kiểm tra trạng thái khóa, việc dùng 50116 và số lần rút tại bốn cấp trên WebView. Sau đó chạy hai seed, kiểm kết quả, ảnh, điều khiển, FPS và PSS tiến trình chủ. [APK kiểm thử](android-test/BattleCheck.apk) ký cùng chứng thư, không kèm khóa riêng.

Lệnh mặc định chỉ kiểm tra kết nối và mã băm. Có thể chỉ định thiết bị qua ANDROID_SERIAL khi có nhiều máy.

```sh
python3 -B android-test/run.py --check
```

Chỉ khi chủ thiết bị cho phép cập nhật cả hai gói, dùng `python3 -B android-test/run.py --install`. Thao tác này cập nhật ứng dụng và cài gói kiểm thử, không tự gỡ ứng dụng. Kết quả nằm trong android-test/results. Cần xác nhận thêm thao tác chạm, Home, âm thanh và ngoại tuyến trên bản này. Kiểm tra chế độ máy bay cần kết nối USB để duy trì ADB.
