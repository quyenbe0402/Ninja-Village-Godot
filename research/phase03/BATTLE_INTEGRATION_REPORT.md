# Ứng dụng thử nghiệm

Mở [app/index.html](app/index.html) từ thư mục đã giải nén, giữ nguyên các tệp bên cạnh. Trên Android có [APK debug](BattleLab-Phase03-debug.apk) riêng. Không yêu cầu chạy Python, dựng lại data.js hoặc dùng máy chủ khi tạo trận mới.

1. Chọn seed, Strict evidence hoặc Experimental. Chỉ Experimental mở công tắc Bàn thờ.
2. Chọn ninja từ danh sách ở từng vị trí, chỉnh cấp 1–60, hệ, Super và trang bị cấp 1. Mỗi bên có nút thêm, xóa và chọn một thú cùng cấp. Core hỗ trợ danh sách nhiều thú. UI hiển thị tên và đánh dấu những hàng chưa hỗ trợ.
3. Bấm Bắt đầu trận đấu. Ứng dụng đọc trực tiếp cấu hình, tạo simulator, sinh log hoàn chỉnh trong bộ nhớ, sau đó nạp ảnh cần cho trận. Không gửi dữ liệu đi. Đổi seed hoặc thành viên và bắt đầu lại từ Đội hình để tính trận mới.
4. Dùng Dừng hoặc Tiếp, tốc độ 1×/2×/4×, Skip để đến cuối, Restart để xem lại log. Mục Nhật ký hiển thị diễn biến, instance, delta và các lần rút. Chỉ số và RNG có thể mở ngay cả khi chưa hết trận.

## Thử nghiệm đã chạy

[Đội mẫu](example.json) có Naruto, Sakura, Sasuke và Kurama cấp 2 gặp Gaara, Jiraiya, Tsunade và Shukaku cấp 2. Ninja cấp 30. Seed 106 ở chế độ strict cho 5 vòng, 22 sự kiện đầy đủ, 19 lần rút, 10 bước hiển thị. Bên thủ còn Tsunade #102 với 532 từ 1080 ban đầu. Ghi nhận Shukaku, Big Ball Rasengan, Flame Control, khắc hệ và Hundreds of Healings. [Nhật ký](evidence/generated.json) do tools/run.mjs sinh. Tệp nằm ngoài app và APK.

[Video](evidence/preview.mp4) · [Shukaku](evidence/step-02.png) · [Kết quả](evidence/result.png). GJS/Cairo thực thi app/core.js độc lập trên cùng input rồi đối chiếu toàn bộ output với Node, sau đó vẽ 374 hình tại 720 × 1140. Video không âm thanh, 24 fps là tốc độ mã hóa. Phần điều khiển HTML nằm ngoài canvas và không xuất hiện trong video.

Adapter Phase 02 được sửa để đọc snapshot mới. Bước thay người kết hợp vào cuối bước trước. Khi cần hình minh họa cho một hiệu ứng đã tính mà chưa có clip riêng, trình xem dùng skill_release. Đây chỉ là lựa chọn hiển thị. Tsunade dùng stand, các nhân vật khác dùng ảnh A dịch chuyển theo bước. Thiếu ảnh thì hiện ID. 22 template không có ảnh thân tương ứng. Tách 17 clip thành 37 trang RGBA, không có chiều vượt 2048. [Đối chiếu](evidence/texture-check.json) xác nhận 627/627 tick giống từng byte. Không có clip nào được dùng để suy ra delta.

[Ba thử nghiệm adapter](evidence/app-tests.log) dùng DOM, Audio và Canvas mô phỏng cùng kích thước tệp ảnh thật. Đã kiểm tra thay đội, seed, cấp, hệ, trang bị, đổi mode, nút, ẩn/hiện, phạm vi cắt và 12 trận có nhịp gọi khác nhau. Chưa xác nhận bố cục trình duyệt hoặc thao tác cảm ứng thật.
