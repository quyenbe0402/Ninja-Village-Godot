# Ninja Coming Offline · Kết quả sau xác minh

**Bootstrap đạt. Manifest và 10 bảng chưa thu được.** Dữ liệu mới xác nhận lựa chọn nhánh 8.1 public và ba ngôn ngữ. Tác dụng trực tiếp là nhận diện đúng tiền tố khi phân loại tệp C có nguồn hợp lệ. Chưa có số heroSlots theo cấp hay thông số chiến đấu mới. Không áp dụng cấu hình C sang A.

[Đối chiếu gameplay](GAMEPLAY_DATA_COMPARISON.md) giữ lại số liệu cục bộ đã kiểm tra ở Research 02. Chưa thay đổi 85 cặp chưa hỗ trợ, luật kinh nghiệm, trang bị, nhiệm vụ, nhân vật hoặc vĩ thú. goodsInfo không đủ để xác định cơ chế gameplay. Battle Core, Phase 04 và các APK gốc được giữ nguyên.

[Giới hạn thu thập](RESOURCE_MANIFEST_REPORT.md) xuất phát từ thành phần động do client nhận trong bước tiếp theo. Nếu có bản xuất hợp lệ, ưu tiên kiểm tra hash, phiên bản, danh sách mục và locale trước khi so ID hoặc giá trị. [Inventory](RECOVERED_METADATA_INVENTORY.json) dùng null cho thuộc tính chưa quan sát, gồm tư cách thành viên manifest.

Gói này cập nhật báo cáo đầu tiên sau khi nhận capture-dgktqf2b. Chạy sha256sum -c MANIFEST.sha256 tại gốc gói. tools/verify_capture.py cần thư mục bản thu gốc. tools/check_client.py cần APK C cục bộ, pyelftools và Capstone 6. Tệp bằng chứng comparison.json kế thừa từ lần kiểm tra trước.
