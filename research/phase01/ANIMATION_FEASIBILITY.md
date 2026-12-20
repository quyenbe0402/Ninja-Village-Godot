# Thử nghiệm hoạt ảnh độc lập

Đã giải mã dữ liệu và dựng 5 APNG bằng [Python và Pillow](tools/animation.py). Mở PNG bằng trình xem hỗ trợ APNG hoặc dùng bảng 5 thời điểm ở cột cuối. Các vòng lặp được bật để xem lại. [Nhật ký](evidence/animation/result.txt) đo thời lượng sau khi đọc lại PNG, số ảnh khác nhau theo SHA-256 của RGBA và kích thước khung. [sources.tsv](evidence/sources.tsv) ánh xạ về từng gói.

| Nguồn và clip | Tick gốc | Ảnh khác nhau | Thời lượng dựng | Ảnh mẫu |
|---|---:|---:|---:|---|
|A · [Tsunade stand](evidence/animation/A/stand.png)|60|60|2000 ms|[JPG](evidence/animation/A/stand.jpg)|
|A · [Tsunade play](evidence/animation/A/play.png)|50|37|1667 ms|[JPG](evidence/animation/A/play.jpg)|
|A · [Healing Jutsu](evidence/animation/A/50055_play.png)|32|29|1067 ms|[JPG](evidence/animation/A/50055_play.jpg)|
|A · [Rasen Shuriken](evidence/animation/A/50116_play.png)|36|10|1200 ms|[JPG](evidence/animation/A/50116_play.jpg)|
|B · [100A play](evidence/animation/B/play.png)|43|43|717 ms|[JPG](evidence/animation/B/play.jpg)|

## APK A · DragonBones Movie

**VERIFIED_CODE** · [dragon.tsv](evidence/dragon.tsv) tại 187650, 197460, 201680 cho thấy luồng đọc header, căn biên 4 byte, quy đổi thời gian sang frame cache và truy cập mảng. Dựa trên [header Tsunade](evidence/animation/A/tsunade_header.json), trình đọc lấy cặp chỉ số display và transform theo slot, cắt atlas, dùng sáu hệ số affine và alpha để ghép lớp. Các tick giống nhau liên tiếp có thể được gộp trong APNG. Chương trình dừng khi gặp movie lồng, vùng quay hay màu ngoài phạm vi đã thử.

**VERIFIED_CODE** · [JS](evidence/js.tsv) 1851218 gọi stand lặp, 1864393 gọi play một lần trong GuessWindow rồi trở lại stand. Đây là động tác trong màn xúc xắc. JS 999225 dịch chuyển hai khung ninja và gọi hiệu ứng fight. Chưa xác nhận clip đánh riêng của thân nhân vật.

**VERIFIED_DATA** · [Mẫu 22, 21](evidence/A/NinjiaSkillInfo_En.json) liên kết Sakura với 50055 và Naruto với 50116. [Animation_En](evidence/A/Animation_En.json) cùng JS 1519988, 1540673 xác định hiệu ứng. Hai APNG này chỉ dựng phần kỹ năng trong DBMV, chưa ghép tween ngoài, nhân vật, âm thanh và toàn màn. Tsunade có đủ bản ghi chuyển động thân người cho thử nghiệm idle.

![Tsunade ở năm thời điểm](evidence/animation/A/stand.jpg)

## APK B · skeleton 1.4

**VERIFIED_DATA** · [100A.xml](evidence/animation/B/100A.xml) mang tên 超大螺旋丸, 16 xương, 174 thẻ f, một mov play, frameRate 60, dr 43 và drTW 46. Ghép [atlas](evidence/animation/B/100A.png) theo [plist](evidence/animation/B/100A.plist), hoàn nguyên ảnh quay và phần bị cắt, lấy pivot từ SubTexture. Đây là hiệu ứng riêng. Chủ sở hữu, clip idle và attack của nhân vật trong B còn thiếu chứng cứ.

**INFERRED** · Bản thử giữ frame theo dr, dùng biến đổi tuyệt đối x, y, kX, kY, cX, cY, xếp theo z, ẩn dI bằng −1 và ngừng vẽ khi track kết thúc. Chưa xác minh nội suy, drTW, xử lý phần cuối track hay thời gian thật trong client B. Hình dựng khác nhau qua thời gian chứng tỏ đọc được chuyển động. Không có phép đối chiếu từng pixel với runtime gốc.

![Năm thời điểm của 100A](evidence/animation/B/play.jpg)

## Đánh giá khả năng dùng lại

| Phương án | Bằng chứng hiện có | Việc còn phải đo |
|---|---|---|
|Runtime độc lập|Đã đọc, ghép lớp và xuất APNG cả hai định dạng. Kiểm thử mở lại từng khung.|Tốc độ thời gian thực, đồng bộ âm thanh và nhiều hiệu ứng đồng thời.|
|Godot|INFERRED · Có thể xuất khung RGBA và thời lượng cho SpriteFrames hoặc viết trình đọc ma trận.|Chưa nhập vào dự án, cần đo bộ nhớ atlas và kiểm tra pivot.|
|Phaser|INFERRED · Có thể đóng khung thành atlas và truyền thời lượng từng frame.|Chưa chạy trên trình duyệt, cần đo tải texture và cách pha màu.|

Không có kết quả chạy Godot hoặc Phaser. Chưa chọn engine. Hai thử nghiệm không dùng chung bảng ID, hệ tọa độ hay luật chiến đấu.
