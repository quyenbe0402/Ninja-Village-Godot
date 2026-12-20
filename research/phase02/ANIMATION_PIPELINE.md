# DragonBones Movie v1 · A

[Danh mục](ASSET_COVERAGE.json) liệt kê đường dẫn tương đối trong 02-du-lieu/resource/assets, SHA-256 của DBMV và atlas, movie, clip, fps, thời lượng, số tick và đường dẫn kết quả. [Nhật ký](evidence/conversion.log) ghi 114 tệp, 113 nội dung DBMV khác nhau, 115 clip theo đường dẫn. Có 41 công trình, 20 hiệu ứng thú, 40 tệp kỹ năng, 12 hiệu ứng/UI và 1 nhân vật. Không gặp lỗi trong tập này.

**Lưu ý trùng tên** · Animation/ninja_skill_50017/50017_ske.dbmv dài 46 tick. Bản cùng tên trong ninja_skill_50018 dài 34 tick và trùng nội dung với 50018 trong cùng thư mục. Bộ chuyển đổi giữ cả hai đường dẫn, thêm tên thư mục khi trùng khóa. Mỗi clip có một tệp riêng.

## Từ MOVIE tới renderer

1. [dbmv.py](tools/dbmv.py) đọc header và bảng little-endian, giữ nguyên PNG đầu vào. Tại tick t lấy dòng cache theo floor(t / fps × cacheTimeToFrameScale). Mỗi dòng trong evidence/movies chứa danh sách layer theo slot, vùng cắt, alpha theo phần trăm và sáu thành phần ma trận affine tính trong hệ tọa độ movie. Mỗi layer có dạng [slot, texture, alpha, a, b, c, d, x, y]. Kết quả trung gian cần atlas tương ứng nếu muốn kết xuất lại.
2. Dùng bao chung của mọi đỉnh qua toàn bộ clip, thêm biên 2 px. Tọa độ gốc nằm tại pivot lưu trong [sheets](evidence/sheets.json), có thể ngoài vùng cắt. Không căn giữa riêng từng frame. Nội suy song tuyến tính trong từng lớp, ghép RGBA theo thứ tự nguồn, không nội suy thời gian. Chọn điểm đặt trên sân riêng với gốc. Tsunade dùng tâm khung cố định do bảng Animation khai báo 100 × 100 nhỏ hơn clip.
3. Tự động sinh 18 sheet PNG. Mỗi tick dài 1/fps. Bản web tra tick bằng đồng hồ, bản Godot dùng danh sách vẽ 120 Hz cho cả 24 và 30 fps. Chỉ các clip dùng trong timeline được vẽ. Clip lồng, atlas xoay, texture phụ, màu RGB biến đổi, blend khác normal hoặc vượt giới hạn bị ghi unsupported với lý do. Chưa thử nguồn có các dạng này ngoài ca nested tổng hợp.
4. Kiểm tra [sai số](evidence/pixel.json) trên 178 tick so với APNG Phase 01 đã có, bỏ chênh lệch biên trong phép so sánh. Cả hai hiệu ứng khớp từng byte. Tsunade stand khác 1 giá trị kênh và play khác 30, biên độ tối đa 1/255. Không suy ra độ chính xác tuyệt đối so với client.

|Ưu tiên|Nguồn đã xuất|Giới hạn|
|---|---|---|
|Naruto, Sakura|50116 play 1,2 s và 50055 play 1,067 s|Hiệu ứng kỹ năng|
|Sasuke, Mei, Obito|50024 play 1,2 s, 50020 play 1,1 s, 50015 play 1,2 s|Hiệu ứng kỹ năng, ID có thể dùng chung|
|Tsunade|play 1,667 s và stand 2 s|Có hoạt ảnh nhân vật, sandbox dùng stand|
|Giao tranh|fight 0,833 s, cloud 0,667 s, fire 0,583 s, skill_release 1,067 s|Hiệu ứng và bố trí do prototype chọn|

Các nhân vật ngoài Tsunade dùng PNG có sẵn và chuyển động vị trí do prototype tạo. Không gán tên clip đánh cho ảnh tĩnh. Tệp 40009 có chiều cao sheet 6844 px, cần thử giới hạn texture trên máy thật.
