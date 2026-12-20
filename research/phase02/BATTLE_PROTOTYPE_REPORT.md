# Bản thử hiển thị

Mở [index.html](prototypes/web/index.html) trong trình duyệt từ thư mục đã giải nén. Giữ web và assets cạnh nhau. Không cần máy chủ. Bấm Sandbox để xem trận tự sinh, Replay để trở lại. Pause và Play điều khiển đồng hồ, tốc độ xoay 1×, 2×, 4×. Skip đến trạng thái cuối, Restart phát lại. Chạm lần đầu cho phép âm thanh nếu trình duyệt hỗ trợ. [Video kết xuất](evidence/battle.mp4) dài 67,33 giây gồm replay, khung kết thúc, sandbox rồi khung kết thúc. Được dựng bằng GJS/Cairo, 720 × 1280, 24 fps, H.264 và AAC.

## Hai nguồn sự kiện

[Trận gốc](evidence/battleSample.json) đi qua [bundle.py](tools/bundle.py). Bộ chuyển đổi sử dụng trace A đã được duyệt ở Phase 01, đối chiếu toàn bộ token với bce theo thứ tự trước khi xuất. Đây là bản phát đã biên dịch của mẫu, không phải parser cho mọi log. Tên và số lấy từ dữ liệu A. [Mã băm](evidence/inputs.json) gắn với đúng trace, trận và registry. 14 vòng, 39 hành động, 59,7 giây. Kết thúc bên công còn instance 135188, power 9. Vòng 4 bước 2 đưa 109358 về vị trí dự bị thứ nhất, bước 5 chờ kỹ năng khi chết, bước 6 thay cả hai bên. [Ảnh hồi sinh](evidence/frames/0_11.png) · [Khắc hệ](evidence/frames/0_02.png) · [Giao tranh](evidence/frames/0_03.png) · [Kết thúc](evidence/end0.png).

[Trận tự sinh](COMBAT_SANDBOX_REPORT.md) vào cùng trình xem sau khi combat.py tính xong. [Tsunade](evidence/frames/1_01.png) dùng stand gốc. Sandbox kéo dài 5,6 giây. Kết quả không lấy từ fr. Kỹ năng mẫu được kiểm tra tách biệt.

## Phần do prototype quyết định

Hai nhân vật đứng chéo, ninja dự bị nằm hai đầu sân, hiện sức mạnh ATK/DEF, hệ và số còn lại. Chỉ vẽ tối đa ba dự bị mỗi bên. Mỗi bước chọn trạng thái trước, chỉ số sau hiệu ứng, rồi đội hình sau thay người. Tên, nhãn số, chuyển động tiến/lùi, mốc đổi trạng thái và nhịp thanh điều khiển là thiết kế của prototype. Khi thiếu clip riêng dùng skill_release. Khắc hệ dùng hai biểu tượng và fire, hồi sinh dùng 40002 và cập nhật hàng. Các delta hiển thị theo log kể cả khi power chặn ở 0. Không suy ra thời gian gốc hay công thức từ hình.

Đặt âm va chạm ở 42% thời lượng bước theo đồng hồ chung. Chỉ dùng một cue âm thanh. Video đặt âm ở khung đầu đáp ứng điều kiện. Clip không đo được độ trễ loa. Nếu thiết bị mất nhiều khung, bộ phát tương tác có thể bỏ qua cue. Chưa thử thiết bị thật hoặc thao tác bằng ngón tay.

## Chạy lại

```sh
node tests/player.js
gjs tools/render.js shots
python3 tools/video.py
bash tools/android.sh
```

GJS và FFmpeg phục vụ kết xuất cục bộ. Build Android dùng JDK, SDK platform 36 và build-tools 36.1.0. Mỗi lần build sinh khóa debug tạm mới, vì vậy chữ ký và hash APK thay đổi. APK thử riêng có package local.nv.phase02. Không tự động cài hoặc thay ứng dụng cũ.
