# Phạm vi phục hồi · 21/12/2026

Nhánh `restoration/clean-baseline` chỉ chứa hạ tầng phục hồi và kho nghiên cứu tách biệt. Mục tiêu là tái hiện ngoại tuyến những hành vi có chứng cứ từ tư liệu chủ dự án. Tuân thủ [15 quy tắc thường trực](AGENTS.md). Lộ trình 04–10 đã dừng.

## Chọn nền

Đã so sánh các đầu nhánh với lịch sử. Hai nhánh main và develop có trước phần phục hồi tệp lưu. Đầu nhánh làm việc ban đầu `3faf208` có BattleLab. Hai commit kế tiếp `00f0516` và `586e863` cải thiện kiểm tra lỗi và bảo vệ tệp lưu hỏng. Chọn `586e8632dcf63babef6f488c6ff63c86cdaf9525` từ fix/phase03-save-recovery. Phần giao diện và mô phỏng ở chính commit này cũng bị loại khỏi bản phục hồi. Xem [quyết định theo từng nhánh](REMOVED_IMPLEMENTATIONS.md).

## Ranh giới kỹ thuật

- Chỉ mở `restoration/godot/project.godot` trong Godot 4.8. Dự án có cấu hình nhập, hiển thị, Android và thư viện đọc dữ liệu. Không có main scene, autoload, màn chơi, dữ liệu khởi tạo người chơi, hình minh họa hay bước tự ghi hồ sơ.
- Thư mục gốc Godot tách khỏi `research/`, `03-godot/`, báo cáo kiểm tra trong `build/` và tài nguyên riêng. Không có đường dẫn chạy hoặc liên kết tượng trưng vào các bản cũ. Preset Android không chạy tự động. Chưa tạo APK phục hồi.
- Bộ đọc nhận bảng dữ liệu có nguồn do bên gọi chỉ định. Không tự trộn trang bị A và C. Không xác lập APK đích thay chủ dự án.
- Các ứng dụng cũ đã bị xóa. Báo cáo lịch sử có thể nhắc đến tệp không còn trên nhánh. Kết quả trên mô hình thử nghiệm không chứng minh luật gốc. Điều chưa đủ bằng chứng giữ UNKNOWN. Không có bước phát triển tiếp theo được phê duyệt.
