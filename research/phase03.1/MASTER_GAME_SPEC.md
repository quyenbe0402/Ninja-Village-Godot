# Battle Core 03.1 · Đặc tả ngoại tuyến

Phạm vi là cấu hình, tính và phát lại một trận độc lập từ nguồn A 1.0.6. Giữ nguyên các phase trước. Không thay đổi Godot, làng, triệu hồi, tiến trình người chơi hoặc kinh tế. Không kết nối máy chủ trò chơi.

## Đầu vào và luật

1. [Schema trận](src/battle.schema.json) và [ví dụ](example.json) xác định hai đội, instance riêng, template, cấp 1–60, hệ, trang bị, danh sách chiêu tùy chọn và seed 32 bit không dấu. Giao diện nhận 1–14 thành viên mỗi đội, API chấp nhận 0–64 để kiểm thử. Các điều kiện phụ thuộc catalog và cấp được xác thực khi tạo Formation.
2. [StatCalculator](src/stats.ts) giữ phép tính Phase 03. Thiếu base thì dùng UI_PROXY bằng chỉ số hiển thị theo tăng trưởng và cấp. Tính riêng ATK và DEF. Làm tròn xuống sau bonus công trình và calling, sau đó áp dụng duyên và cộng trang bị cấp 1 trước khi làm tròn xuống lần nữa. Bên công bắt đầu bằng ATK, bên thủ bằng DEF. Power là số nguyên, initial giữ riêng.
3. [Mở kỹ năng](SKILL_UNLOCK_FIX_REPORT.md) xảy ra trước khi điều phối. Chủ sở hữu và ID cùng là khóa tra cứu. [Định nghĩa](src/definitions.ts) sinh từ [danh sách mẫu câu](tools/descriptions.json) và tham số từng dòng A. [Danh mục bằng chứng](SKILL_IMPLEMENTATION_COVERAGE.json) phân tách độ hiếm, vị trí, trạng thái, nguồn và tám thuộc tính của luật.
4. Strict dùng tập luật chọn cho bản remake, gồm phần mở rộng đang trình reviewer. Không coi đó là xác minh toàn bộ hành vi máy chủ. Experimental cho phép thử 118/50019 và hệ số Bàn thờ 1,2 khi bật rõ ràng. Không thay chiêu thiếu bằng hiệu ứng dự phòng. VERIFIED_DATA mô tả bảng, REMAKE_DECISION mô tả chính sách mô phỏng, UNKNOWN chỉ phần chưa đủ bằng chứng.
5. [Mỗi vòng](src/core.ts) chọn hai người đầu, xóa trạng thái tạm, xử lý residual. Thứ tự mặc định trước va chạm là thú, chiêu và hệ. Điều kiện chiêu được xét trước xác suất. Nếu hai người còn lực, trừ cùng lượng bằng mức nhỏ hơn. Sau đó xử lý bị loại, thắng, hồi sinh và thay người. [Các ca biên](BATTLE_EDGE_CASES_REPORT.md) ghi quy tắc dừng và ngoại lệ.
6. [RNG](src/rules.ts) giữ LCG 32 bit với rejection sampling hoặc dãy số kiểm thử. Log lưu tag, raw, limit, value. Không rút lại số khi phát lại. [Bộ trình bày](app/adapter.js) dùng snapshot và hiển thị bằng [Canvas](app/stage.js). Hình và số khung không quyết định delta. Nút Restart phát cùng trận, bắt đầu từ màn đội hình tạo mô phỏng mới.

## Giới hạn

Còn 85 cặp chưa hỗ trợ và một cặp Experimental. Thú 6, 8 thiếu chủ động, 6–10 thiếu bị động. Hai trận mẫu vẫn báo nội tại thú 9. Thứ tự chính xác của server, cách cộng dồn, trần hồi, xác suất hiệu dụng, tương tác Kage và bộ chỉ số đầy đủ của tài khoản vẫn chưa được xác nhận. Các ca đúng với Node chỉ chứng minh khả năng tái lập của bộ luật này.
