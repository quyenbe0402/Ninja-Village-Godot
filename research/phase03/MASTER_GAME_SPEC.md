# Ninja Coming 1.0.6 · Battle Core 03

Áp dụng riêng APK A. Kế thừa verdict CONDITIONAL PASS của Phase 02. Bản đặc tả này bao phủ tác vụ tạo một trận độc lập từ cấu hình và phát lại ngay trên ứng dụng.

|Nhãn|Phạm vi|
|---|---|
|VERIFIED_CODE|Biểu thức trong client A đã đối chiếu, ví dụ thứ tự build, calling, duyên và trang bị. Không xác nhận server.|
|VERIFIED_DATA|Giá trị nguyên bảng, mô tả hoặc kiểm chứng byte.|
|OBSERVED|Kết quả đo trên đúng runtime đã chạy, ví dụ hình GJS.|
|INFERRED|Giả thuyết cần thêm bằng chứng, gồm mức tăng cường Bàn thờ.|
|INFERRED_VALIDATED|Phép trừ min khi hai bên tiếp xúc đã được duyệt.|
|UNKNOWN|Không có đủ dữ liệu quyết định.|
|REMAKE_DECISION|Chính sách mới có thể tái lập, gồm RNG, thứ tự điều phối và trạng thái cuối.|

## Luồng dữ liệu

1. [Nguồn](evidence/provenance.json) → [catalog](src/catalog.json) gồm 211 ninja, 94 hàng trang bị, 346 dòng ninjutsu, 12 magic, 1.367 duyên, 10 thú, XP ninja/thú/người chơi và 15 công trình. Hệ lấy từ thuộc tính và STRATEGY_3_4_1. Công cụ import chỉ đọc bảng A, ảnh A và clip đã duyệt.
2. [Cấu hình](src/battle.schema.json) → [Formation và StatCalculator](STAT_CALCULATOR_REPORT.md). Phân biệt instance với template. Nhập current ban đầu từ chỉ số công hoặc thủ đã tính, không dùng máu hay tài nguyên phụ.
3. [Vòng đời](BATTLE_CORE_ARCHITECTURE.md) → [thú](BEAST_SYSTEM_REPORT.md), [kỹ năng](SKILL_ENGINE_REPORT.md), [hệ](ELEMENT_SYSTEM_REPORT.md) → đối trừ min của hai power hiện tại → xử lý người bị loại, hồi sinh và đổi người. [RNG](RNG_SPEC.md) lưu toàn bộ số rút. Tất cả bước thuộc một bộ luật TypeScript.
4. EventQueue → BattleReplay → [adapter](BATTLE_INTEGRATION_REPORT.md) → Canvas hoặc GJS. Replay tiêu thụ log, không gọi RNG. Số khung hình chỉ ảnh hưởng trình bày. Clip lấy từ 17 sheet cũ, tách 37 trang, giữ tick và pivot. Âm thanh chịu chính sách của thiết bị.
5. [Android](ANDROID_RUNTIME_REPORT.md) chứa bản web và catalog trong APK. Không có kênh dữ liệu máy chủ, khóa ký, file replay đầu vào hoặc trình dịch TypeScript trong ứng dụng.

## Chính sách kiểm định

Strict là mặc định, chỉ chạy các định nghĩa đã chọn cho lab, vẫn có quyết định remake về điều kiện và thứ tự. Experimental mở nhánh sau chết 50019 và cho phép bật thêm altar. Không có hiệu ứng dự phòng cho kỹ năng unsupported. So khớp kết quả build bằng log Node, VM và GJS. Chưa chốt engine phát hành. [Các điểm chưa rõ](UNKNOWN_MECHANICS_UPDATED.md) được giữ tách biệt khỏi hành vi đã quan sát.
