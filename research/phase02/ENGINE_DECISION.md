# Quyết định engine

**REMAKE_DECISION · tạm chọn JavaScript + Canvas 2D cho bản thử Phase 02**. Giữ dự án thí nghiệm Godot riêng. Chưa chốt engine phát hành Android.

- Mã JS đã phát đúng 39 hành động và 4 sự kiện tự sinh, chuyển chế độ và xử lý điều khiển qua kiểm thử. Adapter GJS/Cairo vẽ đủ cả hai trận, có video và số đo lặp lại. WebView đã đóng gói cục bộ với Android SDK. Đây là đường có nhiều bằng chứng thực nghiệm nhất hiện tại cho việc xem lại và sửa dữ liệu.
- [Kết quả](ENGINE_COMPARISON.md) cho thấy Cairo đạt tốc độ kết xuất đủ cho clip 24–30 Hz trên máy thử. Java2D cũng đạt. Chênh lệch không chứng minh Canvas nhanh hơn Godot. Đỉnh RSS desktop và sheet lớn là rủi ro hiện hữu.
- Còn thiếu benchmark Godot và phép chạy UI web thật. Để chốt engine, cần chạy hai bản cùng thiết bị ở 720 × 1280, thử lúc tải nguội, đo RSS, phân bố thời gian frame, trễ âm so với va chạm, kiểm tra clip 40009, nút Skip, pause và chuyển ứng dụng. Nếu một bên sai pivot, mất alpha hoặc không hoạt động ngoại tuyến thì xử lý sai lệch trước khi xếp hạng tốc độ.

Không chuyển project cũ, không áp đặt quyết định sản phẩm cho giai đoạn tiếp theo.
