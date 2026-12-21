# Kiểm kê dữ liệu gốc · 21/12/2026

## Nguồn cục bộ

Đối chiếu SHA-256 của tệp thực tế. Không gộp APK B và C dù cùng ghi 8.1.

| Mã | Tên gói và phiên bản | Nơi lưu | SHA-256 |
|---|---|---|---|
| A | com.gfinder.ninja 1.0.6 | 00-nguon, Ninja Coming 1.0.6 | `14770eab8c6c65d3e884e552377377298098e82ca20cd6046071ea13f96c2dab` |
| B | com.dygame.hzyz 8.1 | 00-nguon/com.dygame.hzyz.apk | `9b9a2565e06a9275b28437bd57e92a7eb67d718cde3251f4a16706cfbe186ede` |
| C | com.pn.web 8.1 | ~/Bản tải về/com.pn.web-8.1.apk, ngoài repo, sao lưu riêng | `34ecc9fc70b5e9ef615f3df67ebe72457796ab1b22db457566bff4b30983d85b` |

Nguồn A và B được mô tả trong [kiểm kê APK](research/APK_INVENTORY.md). Nguồn C có báo cáo cục bộ `research/collection/recovery02/BAO_CAO_PHUC_HOI.md` ghi cả dữ liệu cập nhật trên thiết bị. Chưa khẳng định tất cả bảng trong bản phục hồi trùng với bản đóng gói chưa cập nhật.

Có 8 MP4 gốc và sổ tay HTML trong 00-nguon. Toàn cây trước dọn có 11 APK và 44 MP4 tính cả bản dựng và bằng chứng thử nghiệm. Không tính chúng là 11 game gốc hoặc 44 video gốc.

- 02-du-lieu có 477 PNG, 22 JPG, 37 MP3, 220 EXML, 114 DBMV và 138 JSON. 06-tai-lieu có 110 ảnh. Thư mục collection/images có 78 PNG.
- Trong APK C đếm được 1.857 PNG, 931 plist, 634 CCZ, 37 MP3, 28 FNT và 2 TTF. APK B có 1.796 PNG và cùng số mục của năm định dạng còn lại. Số tệp theo đuôi không tương đương số hình hoặc hoạt ảnh độc nhất.

## Bảng C 8.1

Đếm lại từ dữ liệu, không chỉ đọc trường tổng. Đường dẫn gốc của các bảng ngôn ngữ là `research/skill-effect-recovery-02/data/`. Bảng tổng hợp là `research/phase03-c81/SKILL_DATABASE_C81.json`.

| Tập | Số lượng và đối chiếu |
|---|---|
| Nhân vật thô | 948 hàng hero trong mỗi bộ EN, VN, ID. 873 hàng isColl bằng 1 trùng tập ID dạng thẻ. 75 hàng còn lại nằm ngoài tập này. |
| Thẻ gốc | 436 ID gốc trùng bộ hero_collection_436.json và số hàng CSV trong collection/recovery02/data. |
| Dạng và tiến hóa | 873 ID riêng, gồm 436 gốc và 437 dạng tiếp theo. 437 quan hệ evolutionSteps. |
| Kỹ năng | 6.477 bản ghi skills. 498 ID trực tiếp từ skill1 và skill2 trùng chỉ mục inDirectCollection. 26 loại trong tập trực tiếp. |
| Duyên | 3.415 dòng khi cộng skill0 của các dạng, khớp số phần tử entries trong godot/data/BOND_DATA.json. |
| Bảng EN | 746 mục item, 60 dòng exp, 190 dòng user, 119 khóa config, 161 mẫu skill_desc, 10 mẫu base_skill_desc và 161 mẫu randomskill_desc. |
| Trang bị | 312 dòng từ bảng C theo bộ lọc isColl bằng 1 và type thuộc 0, 1. Bảng EQUIPMENT_DATA.json cũ có 94 mục thuộc nguồn A, giữ tách biệt. |
| Nhãn tiếng Việt | 873 tên dạng thẻ và 498 tên kỹ năng trực tiếp được đối chiếu với nguồn VN bằng export_c81_lab_data.py --check. |

Không phát hiện chênh lệch ở các tổng chủ dự án yêu cầu. Không bổ sung bản ghi. Các thuộc tính, quan hệ và mô tả là dữ liệu. Công thức, điều kiện tiến trình, chính sách kinh tế, tỉ lệ và logic máy chủ chưa có bằng chứng đầy đủ vẫn là UNKNOWN.
