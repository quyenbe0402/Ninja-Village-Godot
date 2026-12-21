# Thành phần kỹ thuật dùng lại

## Phần đã tách

Tất cả tệp dưới đây nằm trong `restoration/godot/`. Không có đối tượng tự khởi động hoặc truy cập hồ sơ cá nhân.

| Tệp | Nguồn và phạm vi |
|---|---|
| project.godot, export_presets.cfg | Tách cấu hình Godot 4.8, Android, chế độ hiển thị và nén texture từ cấu hình Phase 03 cục bộ. Bỏ cảnh, autoload, phím chiến đấu, đường dẫn xuất và tên gói cũ. Không có khóa ký. |
| scripts/data_loader.gd | Tách hàm đọc JSON từ engine_root.gd và tra cứu theo ID trang bị trên bảng được truyền vào. Không chọn bảng mặc định hoặc áp dụng hiệu ứng. |
| scripts/card_database.gd | Chỉ mục dạng thẻ, quan hệ cha và tiến hóa, kiểm tra vòng lặp, dữ liệu duyên và tra cứu. Tách khóa tìm tên và ID xuyên chuỗi từ card_collection.gd của Phase 04. Không diễn giải trọng số nâng cấp. |
| scripts/skill_database.gd | Chỉ mục kỹ năng trực tiếp, loại và mẫu mô tả từ bản nghiên cứu. Không có bộ thực thi hiệu ứng. |
| scripts/save_store.gd | Tách từ 586e863. Đọc và kiểm tra cấu trúc, lọc hàng, ghi qua tệp tạm, sao lưu dữ liệu hỏng trước khi thay, kiểm tra bản sao. Giữ bộ kiểm tra lịch sử trận riêng trong phòng thử nghiệm. |
| scripts/battle_event_log.gd | Ghi thứ tự và sao chép sự kiện. Không tạo sự kiện hay kết quả trận. |

## Phần bảo toàn ngoài runtime

- Trong `research/phase03-c81/godot/scripts/`, giữ battle_replay.gd, save_store.gd đầy đủ và engine/rng.gd. Đã tách hàm kiểm tra ID từ AppState vào data_loader.gd trước khi xóa AppState. Thuật toán RNG chỉ nhằm tái lập thí nghiệm.
- Trong `research/phase03-c81/`, giữ engine JS, engine GDScript, fixture, kiểm tra đối chiếu, kết quả đo và kiểm thử trong tests và godot/tests. LEGACY_SKILL_SIM, SEQUENTIAL_BP_V1 và SEQUENTIAL_BP_V2 đều EXPERIMENTAL.
- Giữ mã chuyển đổi và kiểm tra toàn vẹn gốc. Tệp cục bộ đã rà soát `research/phase03-c81/scripts/export_c81_lab_data.py` được đưa vào Git. Chế độ `--check` so khớp hai bảng riêng trên máy. Không commit bảng xuất riêng.
- Kiểm tra kho và giao dịch trên nhánh 06–08 gắn với chính sách trò chơi bị bác bỏ. Giữ nguồn trong lịch sử và bản sao riêng. Không tái sử dụng điều kiện giá, sở hữu, đội hình, tăng chỉ số hay thưởng.
