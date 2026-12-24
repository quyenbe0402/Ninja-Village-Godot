# Báo cáo phục hồi đầu tiên · 24/12/2026

**Trạng thái** — Đã đọc AGENTS.md và RESTORATION_BASELINE.md tại 41d4ced. Chưa có bản Ninja-Village-Restoration.md để đọc hoặc đối chiếu. Chưa xác nhận thực hiện Section A, chưa gán mã R00, R01 hay B00–B03 cho kết quả bên dưới. Chưa có kết quả từ mô hình ngoài để kiểm chứng.

## 1. Phiên bản

VERIFIED theo aapt dump badging và SHA-256 của ba APK trong [kiểm kê](../ORIGINAL_DATA_INVENTORY.md).

| Mã | Nhãn APK | Package | VersionName / code |
|---|---|---|---|
| A | Ninja Coming | com.gfinder.ninja | 1.0.6 / 7 |
| B | 火之意志 | com.dygame.hzyz | 8.1 / 13 |
| C | PocketNinja | com.pn.web | 8.1 / 13 |

B và C khác gói và khác SHA-256 của lib/arm64-v8a/libgame.so. B có tiền tố 99c7d2d37a69, C có tiền tố cdd88080fa36. Không thể chọn APK đích chỉ dựa vào số 8.1. Báo cáo [màn hình](../research/gameplay-reference/UI_REFERENCE_MAP.json) lấy A làm chuẩn trong phạm vi riêng. Báo cáo [phiên S84](../research/gameplay-runtime/GAMEPLAY_OBSERVATION.md) ghi nhận C. Chưa có kết luận về phiên bản chủ dự án chọn.

## 2. Dữ liệu

Đối chiếu SKILL_DATABASE_C81.json trong research/phase03-c81 với mục lục cục bộ hero_collection_436.json. Tập ID gốc trùng khớp. Đếm lại được 436 gốc, 873 dạng, 437 quan hệ tiến hóa, 6.477 bản ghi kỹ năng, 498 ID trực tiếp từ skill1 và skill2, 26 loại trực tiếp, 3.415 mục skill0. Bảng decoded_EN của skill-effect-recovery-02 có 948 hàng hero, 746 item, 60 dòng exp, 119 khóa config. Không dùng những tổng này để suy ra công thức.

Tệp research/collection/recovery02/device_pull/resource_cache.lst ghi version 81041. Cả 261 tệp liệt kê khớp kích thước và MD5 trong danh sách. Đây là kiểm tra nhất quán nội bộ. Chưa chứng minh mọi video S84 dùng đúng bản cập nhật đó.

## 3. Khoảng trống

- UNKNOWN về phiên bản đích và quan hệ giữa bản cài, bản cập nhật và từng phiên quay.
- UNKNOWN về cách chọn tranh cho dạng tiến hóa, các trạng thái màn hình chưa quan sát và tọa độ tương tác.
- [Quan sát đội hình](../research/gameplay-reference/FORMATION_UNLOCK_REPORT.md) ghi nhận ba vị trí đã dùng được ở cấp 6. Thiếu thao tác mở ô. Không ấn định điều kiện mở.
- Chưa đủ căn cứ cho thuật toán chiến đấu, luật máy chủ, xác suất tuyển, chi phí và thưởng áp dụng chung. [Ma trận A và C](../research/gameplay-reference/A_C_COMPATIBILITY_MATRIX.md) cho thấy những khác biệt cần kiểm tra riêng.

## 4. Tài nguyên hình ảnh

Đếm trực tiếp trong C được 1.857 PNG, 931 plist, 634 CCZ, 26 CCBI, 28 FNT, 2 TTF và 37 MP3. Trong assets/TP có 634 plist đọc được, mỗi tệp tham chiếu đến texture có thật. Có 4.949 mục khung với 4.888 tên phân biệt. Cả 634 đường dẫn plist cũng có trong B. Chỉ 508 cặp có cùng tên texture và cùng SHA-256 của cả hai tệp. 126 cặp khác ít nhất một thành phần.

Đối chiếu riêng C cho thấy 436/436 ID gốc có đúng một tên khung theo mẫu `<heroId>_big.png`. Không có tên khớp trực tiếp cho 437 dạng còn lại. Tên khung chưa chứng minh client dùng khung đó ở màn nào hoặc tranh có thể hiển thị đúng. Không tự chọn tranh thay thế.

## 5. Phần có đủ căn cứ kỹ thuật

Có thể tra cứu ID, thống kê bảng, kiểm tra quan hệ tiến hóa, đối chiếu tên khung và nguồn texture trong một phiên bản. Các việc này không cần chọn luật gameplay. Chưa có cơ sở để dựng màn chơi từ một ảnh chụp hay mặc định áp dụng dữ liệu C cho A.

## 6. Nghiên cứu cần giao

[Bốn prompt tiếng Anh có thể sao chép riêng](RESEARCH_PROMPTS_DRAFT.md) đề cập phiên bản, tranh nhân vật, màn hình và đội hình. Đợi đối chiếu kế hoạch gốc trước khi lập phiếu chính thức. Không có dữ liệu nào được gửi cho mô hình bên ngoài.

## 7. Công việc đã làm

Đã cập nhật hướng dẫn thường trực và thêm [công cụ chỉ đọc](../research/tools/inspect_restoration_sources.py). Chạy từ gốc kho bằng Python 3.11 trở lên, có đủ ba APK và kho dữ liệu riêng.

```bash
mkdir -p "$HOME/Ninja-research"
python3 research/tools/inspect_restoration_sources.py > "$HOME/Ninja-research/C81-frame-index.tsv"
```

Bản TSV cục bộ có 873 hàng dữ liệu và một dòng tiêu đề. Đã đọc lại khung và kiểm tra hash texture cho cả 436 hàng khớp. Không lưu APK, ảnh, hồ sơ hoặc chỉ mục riêng trong Git. Không thay đổi dự án Godot.
