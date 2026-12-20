# Đặc tả chiến đấu · A 1.0.6 · Phase 02

Bản cập nhật kế thừa đặc tả Phase 01 đã được duyệt. Bản cũ giữ nguyên. Phạm vi là BattleScreen có bce của A và sandbox đối trừ. Không lấy luật từ B.

## Mức chứng cứ

|Nhãn|Ý nghĩa và áp dụng|
|---|---|
|VERIFIED_CODE|Đã đọc hành vi trên đường mã client A. Không mở rộng sang logic máy chủ.|
|VERIFIED_DATA|Có trong tệp nguồn hoặc kết quả tái lập được trên mẫu.|
|OBSERVED|Quan sát trên hình, video hoặc số đo thực nghiệm.|
|INFERRED|Giả thuyết giải thích dữ liệu, còn phương án khác.|
|INFERRED_VALIDATED|Suy luận đã được reviewer duyệt để dùng trong phạm vi cụ thể.|
|UNKNOWN|Thiếu dữ liệu để kết luận. Để trống hoặc trả trạng thái không xác định.|
|REMAKE_DECISION|Thiết kế chủ động cho prototype, ví dụ nhịp phát và chính sách cùng bị loại.|

## Kiến trúc đề xuất

**REMAKE_DECISION** · Ưu tiên JS + Canvas cho bản thử theo [bằng chứng hiện có](ENGINE_DECISION.md). Giữ adapter Godot riêng. Tách bốn phần gồm dữ liệu chỉ đọc, bộ sinh hoặc đọc sự kiện, đồng hồ trình bày, renderer. Trình xem không quyết định thắng thua. Sandbox không gọi trình đọc trận. Tách quyết định về engine phát hành tới khi có phép chạy Godot và Android tương ứng.

|Luồng|Đầu vào|Đầu ra|
|---|---|---|
|Dữ liệu|Bảng A, battleSample, trace và registry gốc có mã băm|Tra template, instance, kỹ năng và mô tả bằng khóa.|
|Hoạt ảnh|DBMV và PNG của A|Lệnh layer theo tick, sheet RGBA có pivot, metadata và log. [Chi tiết](ANIMATION_PIPELINE.md)|
|Replay|bce theo vòng và trace A đối chiếu từng token|Sự kiện có before, applied, after, delta, counts và remaining.|
|Simulation|Hai đội do người thử đặt|Sự kiện đối trừ mới, trạng thái cuối và danh sách sống.|
|Trình bày|Sự kiện, atlas và đồng hồ|Danh sách vẽ 720 × 1280. JS tính trực tiếp, Godot đọc movie*.jsonl theo tick.|
|Kỹ năng thử|Hai khai báo viết tay, trạng thái và số rút cung cấp ngoài|Thay đổi power có thể kiểm thử riêng, mặc định tắt trong simulation.|

## Những quy tắc kế thừa

**VERIFIED_CODE** · Theo chỉ mục JS A của Phase 01, 987643 tách a và d thành hàng theo thứ tự, instance tách khỏi template, phần tử thứ năm là power lúc vào trận, ab và db chứa ID và cấp thú. JS 12159, 22043, 22206, 29562, 30992 tính riêng chỉ số đội hình. Với từng trục, lấy floor(base × (100 + build + calling) / 100), nhân tiếp (100 + tổng duyên bật) / 100 rồi cộng trang bị và floor. Không đủ tải trang bị để đồng nhất với power trong mẫu.

**VERIFIED_CODE** · JS 992788, 994089 và 462298 phát token theo thứ tự, cập nhật cặp có dấu và chặn hiển thị dưới tại 0. Miễn nhiễm 40001 có thể chặn kỹ năng 2 và 9 đối phương trong vòng. Hồi sinh chèn instance sau người đang đấu. Kỹ năng sau chết có thể hoãn thay cả hai bên. Kết quả theo fr, 1 là công, 2 là thủ. Trình xem Phase 02 gắn với trace mẫu đã duyệt. Không suy luật tổng quát từ 39 sự kiện.

**VERIFIED_DATA** · STRATEGY_3_4_1 mô tả Lôi khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Phong, Phong khắc Lôi. Mức thường ±15%, Super +25% hoặc −5%, Kage +30% và không bị khắc. Thứ tự làm tròn và hai Kage còn UNKNOWN. R4 có hồi sinh, va chạm và hiệu ứng sau chết. R9 và R10 có chuyển sức mạnh của thú 9. Đây là các bước riêng.

**INFERRED_VALIDATED** · Tại thời điểm giao tranh cơ bản, sau hiệu ứng đã áp dụng, lấy damage = min(attacker_power, defender_power). Trừ cùng damage cho cả hai. Chỉ dùng cho giao tranh cơ bản. Không áp dụng cho cướp, hồi sinh hoặc kỹ năng. [Sandbox](COMBAT_SANDBOX_REPORT.md) giữ số dư của người thắng, thay hai bên cùng 0 như một REMAKE_DECISION và trả UNKNOWN khi cùng hết đội.

## Kiến trúc thực thi kỹ năng

[Registry chỉ đọc](evidence/ORIGINAL_RESEARCH_REGISTRY.json) có 1.825 dòng, giữ nguyên hash. [Định nghĩa thực thi](executable.json) chọn tay hai dòng, đối chiếu [schema](EXECUTABLE_SKILL_SCHEMA.json). Mỗi trường mang value, label, source. key là khóa nối nguyên bản. Xác suất trong định nghĩa chỉ là phần trăm in. Việc dùng trực tiếp xác suất đó để so số rút là REMAKE_DECISION.

|Khóa|Nguồn|Tỷ lệ in|Tác động thử|
|---|---|---:|---|
|ninja/77/50051|R6.1|17%|Giảm 19% của 529, kết quả −100|
|ninja/152/60005|R2.2|25%|Giảm 30% của 1381, kết quả −414|

[Executor](tools/skills.py) kiểm schema mỗi lượt, sắp priority tăng dần và phân xử bằng key, kiểm owner, trigger, điều kiện sống và một lần cho mỗi key mỗi lần gọi. Số rút nguyên 0–99 do caller truyền. Áp ngay lên đối thủ, floor độ lớn trên power hiện tại, ghi event. Chỉ cho phép trigger, condition, target, effect, duration, stacking đã khai báo. Biến thể ngoài tập này bị từ chối. Không chuyển tự động văn bản sang lệnh. Chưa suy ra thứ tự kỹ năng thật, chống chịu hoặc RNG.

**INFERRED** · Công thức bonus từ bàn thờ khớp cả bốn sai lệch và ba đối chứng. [Điều tra](SKILL_EFFECT_INVESTIGATION.md) giải thích giả định về hệ gốc và hai vị trí làm tròn chưa phân biệt. Các [điểm mở](UNKNOWN_MECHANICS_UPDATED.md) không trở thành luật mặc định.
