# Task 01 · Mở kỹ năng theo cấp

Đã tái hiện lỗi ở Phase 03 và sửa trong [NinjaInstance và skillSlots](src/stats.ts). [Giao diện](app/ui.js) dùng cùng hàm. Khi đổi cấp, tên chiêu bị khóa và cấp cần đạt hiện ngay trên hàng tóm tắt, không cần mở phần chi tiết. [Ảnh Chromium cấp 29](evidence/browser-lock.png).

## Bằng chứng A

[Chuỗi gốc](evidence/StringResources_En.json) được kiểm SHA-256 theo mục elements của [hồ sơ nguồn](evidence/provenance.json). Tên ô nskill1 và nskill2 lấy từ [catalog](src/catalog.json). Giữ nguyên chỉ số ô trước khi loại ID 0.

| Độ hiếm | Ô 1 | Ô 2 | Căn cứ |
|---|---|---|---|
| 3 sao | Cấp 1 nếu có | Không cho dùng | STRATEGY_3_7_2 quy định một chiêu |
| 4 sao | Cấp 1 | Cấp 30 | STRATEGY_3_7_3 |
| 5 sao | Cấp 1 | Cấp 30 | STRATEGY_3_7_4 |
| Trường hợp khác | UNKNOWN | UNKNOWN | Không có quy tắc mở đã xác nhận trong ba chuỗi |

Mô tả A xác nhận số chiêu và mốc cấp. Ánh xạ theo thứ tự nskill1 rồi nskill2 tuân theo chỉ thị reviewer. Có 8 mẫu 2 sao chứa một chiêu. Có 21 mẫu 3 sao từ 800 đến 820 có cả hai ô, ATK và DEF gốc bằng 0. Để xử lý mâu thuẫn, ô 2 của nhóm này mang trạng thái UNKNOWN, không tự suy mốc 30. Cả 42 mô tả nhóm này thiếu tham số. Quyết định của remake là không chạy ô UNKNOWN, ghi cảnh báo và không rút RNG. Các mẫu không có ô không được gán chiêu.

## Hành vi API

- Bỏ skills để chọn các ô đã mở. Mảng rỗng tắt kỹ năng. Có thể chọn tập con đã mở thuộc đúng chủ. Giá trị lặp, sai chủ, bị khóa và chưa rõ cấp mở bị từ chối khi tạo đội hình trong cả hai chế độ. API không nhận lệnh ép mở.
- [Bộ điều phối](src/core.ts) chỉ duyệt các ID được giữ. Mở ô và hỗ trợ hiệu ứng là hai bước riêng. Hiệu ứng chưa hỗ trợ được báo trong issues và không gọi RNG.
- Fixture cũ chọn ô 2 chuyển lên cấp 30. Các phép thử cấp thấp vẫn dùng cấp thấp. Mốc cấp được kiểm độc lập bằng giá trị mong đợi trong [hardening.mjs](tests/hardening.mjs).

## Tái hiện 21/50116 với vũ khí 60

Đối thủ là mẫu 1 cấp 1, seed 1, dãy ép rút 0 và 0. Có đủ chỉ số trang bị để Rasen Shuriken thực sự kích hoạt khi đã mở. [Trước sửa](evidence/naruto-before.json) · [Sau sửa](evidence/naruto-after.json).

| Cấp | ID dùng trước sửa | ID dùng sau sửa | Số rút sau sửa |
|---|---|---|---:|
| 1 | 50032, 50116 | 50032 | 1 |
| 29 | 50032, 50116 | 50032 | 1 |
| 30 | 50032, 50116 | 50032, 50116 | 2 |
| 60 | 50032, 50116 | 50032, 50116 | 2 |

[Ma trận](evidence/unlock-matrix.json) có 211 mẫu × 4 cấp, gồm 199 mẫu có kỹ năng và 12 mẫu không có chiêu. Thử 844 tổ hợp với base dương để kiểm được cả hàng có chỉ số gốc 0. So sánh tự chọn với danh sách mở viết tường minh, xét cả chuỗi số rút và sự kiện. Ca kiểm tra có chiêu theo sau của đối thủ xác nhận lần rút 18 vẫn đến đúng 77/50050. [Nhật ký](evidence/hardening.log).
