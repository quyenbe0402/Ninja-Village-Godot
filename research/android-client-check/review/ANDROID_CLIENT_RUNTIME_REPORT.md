# PocketNinja 8.1 · Kiểm chứng Android ngày 18/12/2026

**Cài đặt, khởi động và cập nhật đạt trên máy ảo.** Sau lần khởi động lại, client hiển thị Login, thanh 100% và v8.1(81041). Chưa kiểm chứng chơi game.

## Môi trường và tính toàn vẹn

Owner cho phép cài APK. AVD riêng NinjaC81_ARM chạy Android 11 API 30, Google APIs x86_64 revision 16, Android Emulator 37.3.10, KVM, màn hình 720 × 1520. Android báo primaryCpuAbi arm64-v8a. Đã loại máy ảo thử Android 13 thiếu ABI ARM. Chưa thử điện thoại thật.

Ứng dụng com.pn.web 8.1 (13) khớp APK C trước và sau cài theo SHA-256 [trong biên bản](evidence/launch.txt). apksigner kiểm tra đạt v1/v2, một chứng thư SHA-256 bfaa95d3e67ea41a5974c754c9f74f7ab7a30220854dfb0f359777178af834b0. Chưa xác nhận danh tính nhà phát hành. Liên kết Google Play trong bootstrap dùng package khác. Cấu hình cho phép HTTP. Manifest khai báo 20 quyền gồm vị trí, lưu trữ, lớp phủ và chạy khi khởi động. Không tự cấp quyền nhạy cảm. Không dùng tài khoản cá nhân.

## Diễn biến

Thời gian UTC, cộng 7 giờ để đổi sang giờ Việt Nam. [Danh sách ảnh và mã băm](RESOURCE_INVENTORY.json).

- 05:27:18 mở lần đầu, Android báo COLD, Status ok. [Màn hình kiểm tra](evidence/s09.png) hiện v8.1(0) và yêu cầu cập nhật 22,18 MB. Đây là dung lượng client thông báo.
- Chọn OK trên giao diện. Ảnh ghi [15%](evidence/s10.png), [55%](evidence/s13.png), [92%](evidence/s16.png). Sau đó emulator dừng trước khi chụp mốc cuối lần đầu. Chưa xác định nguyên nhân và không quy kết client bị lỗi.
- Khởi động lại cùng AVD, không cài lại hay xóa dữ liệu. [Lần mở thứ hai](evidence/relaunch.txt) thành công. [05:29:26](evidence/s19.png) và [05:30:34](evidence/s24.png) đều hiện Login, 100%, v8.1(81041). Activity cuối là com.quickgame.android.sdk.login.HWLoginActivity.
- Dừng tại Login. Đã tắt máy ảo sau kiểm tra và giữ nguyên AVD cùng APK đã cập nhật. Từ thư mục android-client-check có thể chạy bash open-game.sh để mở cửa sổ. Trình mở dạng cửa sổ mới chỉ kiểm tra cú pháp, phiên kiểm chứng dùng chế độ không cửa sổ.
