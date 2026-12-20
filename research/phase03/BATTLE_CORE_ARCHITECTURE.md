# Battle Core · TypeScript

Mục tiêu là nhận cấu hình đội hình, sinh trận mới và trả nhật ký có thể phát lại hoàn toàn ngoại tuyến. Bản Node và bản web được tạo từ cùng ba tệp TypeScript. Mã nguồn không truy cập DOM, đồng hồ, Canvas, Godot, Android hoặc dữ liệu trận có sẵn.

|Tệp|Thành phần|Trách nhiệm|
|---|---|---|
|[stats.ts](src/stats.ts)|NinjaTemplate, NinjaInstance, Formation|Template mô tả hàng A. Instance có ID duy nhất toàn trận, power, initial và trạng thái tạm riêng. Mỗi đội có hàng sống, hàng bị loại và vĩ thú.|
|[stats.ts](src/stats.ts)|StatCalculator, ElementSystem|Tính ATK và DEF độc lập, xác định duyên, tra tỷ lệ theo hệ.|
|[rules.ts](src/rules.ts)|SkillRegistry, SkillExecutor, BeastSystem, RandomProvider|Tách tra cứu theo chủ, phép biến đổi, dữ liệu thú theo cấp và nguồn số.|
|[core.ts](src/core.ts)|BattleContext, BattleState, EventQueue|Hợp đồng vào, trạng thái trận, nhật ký chỉ nối thêm trong khi chạy.|
|[core.ts](src/core.ts)|BattleSimulator, BattleReplay|Điều phối, kiểm tra liên tục của snapshot, đọc trạng thái và kết quả cuối.|
|[adapter.js](app/adapter.js), [stage.js](app/stage.js)|Adapter trình bày|Lấy snapshot để dựng hoạt ảnh. Không tính lại sát thương hoặc rút số.|

## Hợp đồng

[Schema đầu vào](src/battle.schema.json) và [ví dụ](example.json) xác định hai đội a và d. Mỗi thành viên chỉ định instance, template, level và có thể ghi đè nature, super, gear, skills, base. Bỏ skills để nhận các kỹ năng trong template. Mảng rỗng tắt chúng. Đội có thể truyền building và calling theo atk, def. Các con số phần trăm mang đơn vị 1 cho 1%. Hỗ trợ nhiều vĩ thú riêng biệt. Cấu hình API cho phép 0–64 thành viên mỗi bên, UI giới hạn 1–14. Đây là giới hạn thử nghiệm.

[Schema dữ liệu](src/catalog.schema.json) và [nguồn](evidence/provenance.json) tách bảng A khỏi trạng thái. import_a.py đọc danh sách tệp cho phép, đối chiếu số hàng, ID, giá trị và khóa bắt buộc. Dữ liệu được đưa vào src/catalog.json, không chép bất cứ kết quả trận nào. Validation runtime kiểm tra các ID, khoảng, quyền sở hữu kỹ năng, trùng instance và loại trang bị. JSON Schema dùng khi kiểm định, chưa nhúng validator tổng quát vào trình duyệt. Các trường dư không được đọc trong công thức.

## Vòng đời mặc định · REMAKE_DECISION

1. Khởi tạo đội, chốt stats và initial, ghi init. Mỗi lượt chọn hai người đầu, xóa miễn nhiễm và Kage tạm, giải quyết residual từ lượt trước.
2. pre mặc định gồm beasts, skills, elements. first mặc định a. Giữ thứ tự danh sách thú và kỹ năng. Nếu một bên đã về 0 thì bỏ các bước trước giao tranh còn lại.
3. Khi hai bên còn sức mạnh, lấy min rồi trừ đối xứng. Đây là phần INFERRED_VALIDATED.
4. post mặc định gồm defeat, victory, revival. Kỹ năng bên đó được thử trước thú cùng giai đoạn. Chỉ hồi sinh người đã ở hàng bị loại từ trước. Sau đó mới thay mọi người có power 0.
5. Kết thúc khi một hàng rỗng hoặc vượt số vòng cho phép. BOTH_EMPTY và LIMIT có winner null, nhãn UNKNOWN. LAST_TEAM do prototype chọn. Mặc định 128 vòng, chỉnh được từ 1 đến 512.

Danh sách pre, post có thể đổi thứ tự hoặc bỏ mục, không được lặp. Bỏ beasts khỏi pre cũng tắt active sau giao tranh. passives là công tắc riêng. Người thử vẫn có thể gắn thú cho điều kiện duyên. Thứ tự reset, residual, ưu tiên nội bộ, thời điểm thay người và quy tắc hòa là lựa chọn của prototype.

## Sự kiện và tái lập

Mỗi BattleEvent chứa seq, round, kind, side, actor, id, before, after, delta, title, detail. Snapshot chứa cả hàng sống, theo instance, và chỉ số đã áp dụng. delta chỉ theo dõi cùng người đầu hàng. Khi đổi người, đọc detail.eliminated và after. Khi hồi sinh, đọc detail.instance và detail.restored. Event select và complete là các mốc điều phối. Phần stats, policy, draws, issues cùng nằm trong output phiên bản 1.

BattleReplay.replay kiểm tra thứ tự, liên tục before/after, power và ID rồi trả survivors và result. Đây là trình đọc log tạo trong ứng dụng, không xác thực tính trung thực của log bên ngoài. Renderer có thể bỏ qua các mốc không tạo hình. Restart chạy lại cùng log. Tạo trận mới dùng một BattleSimulator mới.
