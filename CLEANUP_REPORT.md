# Dọn trực tiếp · 21/12/2026

Đã xóa bản chơi thử và ứng dụng cũ trên đĩa. [Danh mục xóa](REMOVED_IMPLEMENTATIONS.md). Bản bổ sung ở ~/Ninja-backups/cleanup-20261221/ chứa bundle các đầu nhánh trước xóa và phần thay đổi mới. Đã kiểm tra nhập Godot, năm script và các bảng nguồn.

## Báo cáo lần đầu tại d5f6e4d, trước khi xóa trực tiếp

Đã dừng phát triển. Nhánh đích là `restoration/clean-baseline`, dựa trên `586e863`. Không hợp nhất. Xem [phạm vi](RESTORATION_BASELINE.md), [triển khai bị loại](REMOVED_IMPLEMENTATIONS.md), [thành phần dùng lại](REUSABLE_COMPONENTS.md), [nghiên cứu](PRESERVED_RESEARCH.md) và [kiểm kê](ORIGINAL_DATA_INVENTORY.md).

## Sao lưu trước khi dọn

- Đã kiểm tra 4 nhánh cục bộ của repo chính, các bản làm việc liên quan và 11 đầu nhánh GitHub. Đầu nhánh ban đầu là 3faf208. Có 35 đường dẫn thay đổi, gồm một cấu hình Android đã stage rồi sửa tiếp, 18 tệp chưa theo dõi và 15.263 tệp bị bỏ qua.
- Thư mục riêng `~/Ninja-backups/reset-20261221/` chứa project.tar gồm cả .git, index và các tệp riêng, FILES.sha256, SHA256SUMS, bản vá, danh sách trạng thái Git, ninja-offline.tar của Phase 04–08 và APK C nằm ngoài repo. Không công bố dữ liệu này.
- Nhánh phục hồi cục bộ `recovery/pre-reset-20261221` và tag có chú thích `backup/pre-reset-20261221` trỏ tới 3faf208. Hai ref chỉ chứa trạng thái đã commit. all-refs.bundle có thêm hai ref này cùng các nhánh từ xa. Đã clone riêng từ bundle, kiểm tra fsck và đối chiếu đủ 11 đầu nhánh.
- Đã giải nén project.tar ra restored, đối chiếu SHA-256 của 17.674 tệp, trạng thái Git và toàn bộ ref ban đầu. Git fsck không báo mất đối tượng. Có một số đối tượng không được tham chiếu trong các repo gốc. Đã giải nén và kiểm tra riêng ninja-offline.tar. Tất cả mục SHA256SUMS đều đạt.

### Khôi phục độc lập vào thư mục trống

Chạy trên máy giữ bản sao. Không giải nén đè lên cây đang làm việc.

```bash
set -e
cd "$HOME/Ninja-backups/reset-20261221"
sha256sum -c SHA256SUMS
dest=$(mktemp -d)
tar --acls --xattrs -xpf project.tar -C "$dest"
(cd "$dest" && sha256sum --quiet -c "$HOME/Ninja-backups/reset-20261221/FILES.sha256" && git fsck --full)
```

## Kiểm tra sau dọn

- Đối chiếu 16.334 tệp ban đầu ngoài .git. Có 16.270 tệp khớp tại đường dẫn cũ, 64 phiên bản khớp ở local-pre-reset. Không thiếu bản gốc. Không mất APK, video, JSON, CSV hoặc công cụ. Giữ nguyên nhánh tự động hóa trên GitHub.
- Đọc được 1.100 JSON và 39 CSV trong cây sau dọn, gồm bản sao và fixture. Đối chiếu tập ID, số lượng, nhãn và trang bị. Bốn kiểm thử database.test.mjs đạt. Không chạy stress test.
- Godot 4.8 nhập thành công bản sao cô lập của restoration/godot. Kiểm tra tra cứu dạng thẻ và kỹ năng, ID trang bị, ghi sự kiện, lưu và phục hồi tệp giả đều đạt. Tệp thử và bản .corrupt nằm trong thư mục tạm. Không chạy game trên điện thoại, không truy cập tệp lưu cá nhân trong đợt dọn.
- Kiểm tra phần hoạt động không có cảnh, autoload, giao diện, dữ liệu người chơi, mô phỏng chiến đấu, HTML hoặc liên kết ra dự án lưu trữ. Các thư viện nghiên cứu và test cũ vẫn ở đường dẫn gốc.

## Kích thước và giới hạn

Dùng du -sb --exclude=.git để đo cây làm việc, gồm tệp riêng và bỏ qua, không tính bản sao ngoài repo. Trước dọn 4.854.253.258 byte. Sau dọn 4.855.949.666 byte. Dung lượng tăng nhẹ do giữ phiên bản cục bộ, tài liệu và thư viện tách riêng. Tổng ban đầu gồm cả .git là 4.860.822.488 byte.

Bản sao nằm ngoài dự án nhưng vẫn trên cùng máy. GitHub không thay thế được bản sao riêng. Chưa xác minh các quy tắc còn thiếu và chưa có game phục hồi chạy được. Dừng tại đây theo yêu cầu chủ dự án.
