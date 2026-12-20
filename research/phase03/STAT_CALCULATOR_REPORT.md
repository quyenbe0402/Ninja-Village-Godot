# Chỉ số, dữ liệu và giới hạn

**VERIFIED_CODE · A** · Đường gọi kế thừa Phase 00. Các số dưới đây chỉ vị trí trong main.min.js A.

|Bước|Công thức và nguồn|
|---|---|
|Nâng cấp hiển thị|2132544. UI = parseInt(base) + floor(parseFloat(growth) × (L−1)). Ví dụ template 1, DEF cấp 3 là 81.|
|Chọn cơ số|29562 dùng NinjiaBaseAttack hoặc NinjiaBaseDefense. Đầu vào base có thể cấp hai số đó. Khi thiếu, lab dùng UI_PROXY, một REMAKE_DECISION.|
|Công trình và triệu hồi|30992. X = floor(base × (100 + build + calling) / 100). Cả hai bonus lấy riêng theo trục từ cấu hình.|
|Duyên|12159, 22043, 22206. Cộng gsattadd hoặc gsdefadd khi điều kiện thỏa. Y = X × (100 + tổng duyên) / 100. Không floor tại Y.|
|Trang bị|103752, 29562. Cộng eattack hoặc edefense của cả hai món cấp 1. T = floor(Y + equipment).|
|Vào trận|REMAKE_DECISION. Khởi tạo bên a bằng T của ATK, bên d bằng T của DEF. Giữ initial riêng. Không suy ra mọi nguồn tăng chỉ số của tài khoản gốc.|

[StatCalculator](src/stats.ts) trả cả UI, cơ số cùng nhãn, tổng duyên, danh sách ID, contribution trang bị, tổng từng trục và mục XP theo sao/cấp. Cơ chế nhảy cấp, tiêu hao XP và tăng cấp trang bị ngoài phạm vi. Có 211 template, 26 có ATK/DEF gốc bằng 0, được giữ nguyên. UI vô hiệu hóa các hàng này. API từ chối power ban đầu không dương. Trong 94 hàng trang bị, 47 vũ khí, 44 giáp, 3 phần thưởng etype 0 không thể mặc.

## Duyên

1. gstype 1 kiểm đủ template trong đội, hỗ trợ chiều thay thế 21→301, 15→302, 22→303, 19→304. Theo A, yêu cầu lặp dùng phép kiểm có mặt.
2. gstype 2 đối chiếu một hoặc hai ID trên chính instance. Nhánh hai món trong A có khóa gsequ2 không nhất quán. Lab dùng gsequipid1 và gsequipid2 theo cấu trúc bảng, ghi REMAKE_DECISION.
3. gstype 3 kiểm ID trong thú đã chọn.
4. gstype 4 xử lý theo ID cụ thể, gồm trường phái, giới tính, số sao, điều kiện hai món và bản sao. Dùng nvillage làm trường phái. Chỉ dùng đội nhập vào, không dựng các ô hỗ trợ riêng.

[Kiểm thử](tests/core.mjs) duyệt được cả 1.367 hàng điều kiện và thử ca dương với Team Seven, alias, thú 9 và Tsunade. Duyệt đủ nhánh không chứng minh mọi tổ hợp. Không thay số % công trình bằng suy đoán từ gradeeffect. Sáu công trình chiến đấu và chín công trình kinh tế được lưu nguyên bảng để tra cứu. building và calling nhận tổng bonus đã biết do caller cung cấp.
