# Đo renderer · 720 × 1280

**OBSERVED** · Máy AMD Ryzen 7 8840HS, Ubuntu 26.04.1, GJS 1.88.0, OpenJDK 25. Dùng chung 54 ảnh đã nạp trong phép đo, cùng stage.js, 120 thời điểm cách đều mỗi track, hai track, một lượt làm nóng rồi ba lượt 240 hình. Đo thời gian kết xuất ngoài màn hình, không chờ VSync. RSS đỉnh lấy từ /usr/bin/time của toàn tiến trình. Thời gian đầu tính từ mã khởi tạo tới khung đầu trong RAM, loại thời gian mở tiến trình. Hai phép đo không hoàn toàn tương đương vì Java đọc trước lệnh TSV, còn GJS tạo lệnh khi vẽ.

|Môi trường|FPS 3 lượt|Trung vị|RSS đỉnh|Hình đầu|
|---|---|---:|---:|---:|
|[GJS/Cairo](evidence/gjs.log)|87,19 / 87,42 / 88,71|87,42|346,5 MiB|48,35 ms|
|[Java2D](evidence/java.log)|57,47 / 57,31 / 56,23|57,31|476,6 MiB|395,61 ms|
|Canvas trong trình duyệt hoặc WebView|Chưa đo|—|—|—|
|Godot 4.x|Chưa đo|—|—|—|

GJS chạy logic JavaScript cùng bản web và vẽ bằng Cairo. Java2D là đối chứng bổ sung. Không gán thông số của hai renderer này cho WebView hay Godot. Không có Godot Linux trong PATH hoặc bộ tải cục bộ. Có template Android 4.8. DNS GitHub không khả dụng. Chromium dừng lúc khởi tạo IPC, Firefox headless thoát 139. Không có so sánh trực tiếp Godot với Canvas. Chưa kiểm định hiệu năng điện thoại.

|Tiêu chí|JS dùng Canvas hoặc Cairo|Godot 4.x trong prototypes|
|---|---|---|
|Hình, alpha, pivot|Cairo vẽ RGBA, crop, phản chiếu, hiệu ứng bán trong suốt. [Khung GJS](evidence/gjs0.png) và [khung Java](evidence/java0.png) cùng thời điểm có sai số trung bình tuyệt đối RGB 1,60 / 2,24 / 1,65 trên 255, bao gồm khác biệt font và làm tròn.|Đọc cùng lệnh vùng cắt, modulate và tọa độ. Chưa xem ảnh Godot.|
|Chuyển động|Video có hoạt ảnh gốc, tick 24/30 Hz, đồng hồ chung. Canvas kiểm thử bằng mô phỏng DOM.|Tệp lệnh 120 Hz, seek theo offset. Máy chậm có thể bỏ frame trình bày.|
|Âm thanh|18 cue ở [số khung](evidence/audio_frames.json). Video ghép hit.mp3 qua FFmpeg. Canvas phát sau tương tác, độ trễ thiết bị chưa đo.|AudioStreamPlayer theo cue. Chưa đo.|
|Giao diện|Tự vẽ và quy đổi tọa độ chạm, đã thử logic bốn nút.|Bốn Button native và lệnh draw. Font, cảm ứng chưa thử.|
|Android offline|[APK thử](evidence/android.log) build, xác minh v2/v3. Manifest không khai báo INTERNET. Chưa cài.|Có template, chưa export bản Phase 02. APK Phase 01 không tham gia phép đo.|
|Bảo trì|Thay sự kiện ngay trong JS. WebView phụ thuộc runtime máy, nạp trước sheet cần đo đỉnh RAM.|GDScript ngắn, thêm bước bake, khoảng 15 MiB JSONL. Phải giữ đồng bộ packet. Chưa phải kiến trúc game đầy đủ.|

## Tái lập trong thư mục Phase 02

```sh
/usr/bin/time -f 'peak_kib %M' gjs tools/render.js
build=$(mktemp -d)
javac -d "$build" tools/Probe.java
/usr/bin/time -f 'peak_kib %M' java -Djava.awt.headless=true -cp "$build" Probe
godot --headless --editor --path prototypes --import
/usr/bin/time -f 'peak_kib %M' godot --path prototypes --resolution 720x1280 --disable-vsync -- --bench
```

Dòng Godot là hướng dẫn cho môi trường có Godot 4.x và display. Chế độ bench ghi hai hình vào user:// và in thời gian. Godot tính cả chọn track và dựng chỉ mục khi đổi track, cần ghi riêng chi phí đó nếu so renderer. Khi export cần đưa movie*.jsonl vào bộ lọc tệp bổ sung. Chưa chạy hai dòng Godot.
