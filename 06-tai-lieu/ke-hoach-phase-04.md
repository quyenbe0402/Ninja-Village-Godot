# Đề xuất Phase 04 · Một trận chơi được từ làng

Ngày 17/12/2026. Mục tiêu đề xuất là mở game trên Xiaomi, đổi đội hình và trang bị, đánh một ải, xem kết quả, trở về làng rồi mở lại ứng dụng vẫn còn tiến độ. Giữ hướng Android ngoại tuyến bằng Godot trong [README](../README.md). Quyết định engine phát hành vẫn mở theo [đánh giá Phase 02](../research/phase02/ENGINE_DECISION.md).

## Những gì đã kiểm tra

- [Battle Lab 0.3.1](../research/phase03-android/ANDROID_RUNTIME_REPORT.md) chạy được trên Android 15 bằng WebView. Hai trận mẫu khớp Node. Đây là mốc đối chiếu cho bản Godot. Vẫn còn kiểm tra loa và chế độ máy bay qua USB.
- [Trận Godot](../03-godot/scripts/battle.gd) dùng mức trừ cố định 1.800 mỗi nhịp và số ngẫu nhiên cho đồng đội. Sau ba đợt, màn hình quay lại đợt một. [Làng](../03-godot/scripts/village.gd) và [đội hình](../03-godot/scripts/squad.gd) dùng các danh sách riêng. [Túi](../03-godot/scripts/bag.gd) đã có bốn tab hiển thị dữ liệu mẫu. Chưa có hồ sơ sở hữu chung được lưu trên máy.
- So sánh JSON của Godot với [catalog Phase 03](../research/phase03/src/catalog.json) cho thấy 211 mẫu ninja và 94 hàng trang bị trùng nội dung. Có thể dùng lại ID hiện có. Tách ID mẫu khỏi ID từng ninja người chơi sở hữu.
- Thử với [cấu hình mẫu](../research/phase03/example.json), giữ nguyên đội thủ và seed 106, thay bên công bằng năm ID ở làng, bỏ thú bên công. Khi dùng 120 làm cấp ninja, lõi trả `Invalid level`. Ở cấp thử 30, cả 10 cặp chủ sở hữu và kỹ năng đều báo chưa hỗ trợ. Cấp 120 của người chơi đang được dùng để vẽ thẻ ninja. Cần tách hai loại cấp, tránh tự hạ cấp hay mở trần vô căn cứ.

## Thứ tự thực hiện và tiêu chí đạt

1. **Chốt hai trận đối chiếu và đường chạy Godot.** Giữ bản 0.3.1 để kiểm tra chéo. Khôi phục công cụ Godot 4.8 và thử xuất APK từ bản sao làm việc. Dùng [schema](../research/phase03/src/battle.schema.json) cùng [quy tắc điều phối](../research/phase03/BATTLE_CORE_ARCHITECTURE.md). Trước tiên chạy đội mẫu có sẵn. Godot phải tự tính từ đầu vào trên Android, đối chiếu từng sự kiện, lần rút và kết quả với TypeScript. Nhật ký tham chiếu chỉ dùng trong kiểm thử. Chưa chốt chuyển toàn bộ ứng dụng sang WebView.
2. **Cho đội làng tham chiến.** Tạo hồ sơ dùng chung có cấp người chơi riêng, cấp từng ninja 1–60, thứ tự đội, ID riêng và trang bị. Nối năm nhân vật dưới đây với [các loại hiệu ứng sẵn có](../research/phase03/src/rules.ts). Đối chiếu từng mô tả, kiểm tra cả trường hợp kích hoạt và không kích hoạt. Đạt khi không còn cảnh báo thiếu kỹ năng của năm người này, thay trang bị hoặc thứ tự đội được phản ánh trong dữ liệu vào trận, hai ca đối chiếu cũ vẫn khớp.
3. **Nối một ải từ làng tới kết quả.** Thay vòng lặp minh họa M5 bằng sự kiện của bộ tính trận. Dùng thứ tự đội đã chọn. Có tạm dừng, tốc độ, bỏ qua và kết quả cuối. Phân biệt đánh mới và phát lại. Lưu đội, trang bị và tiến độ ải trên máy. Nếu có thưởng, mỗi chiến thắng hợp lệ chỉ nhận một lần, kể cả khi phát lại hoặc mở lại ứng dụng.
4. **Nghiệm thu trên Xiaomi.** Thử thắng, thua, kết quả chưa xác định, đổi đội, về Home, đóng và mở lại, âm thanh và chạy khi bật chế độ máy bay qua USB. Đo cùng cảnh trên Godot và Battle Lab. So sánh thời gian khởi động, nhịp khung hình và bộ nhớ với cùng cách đo. Sau đó mới quyết định engine phát hành và mở rộng sang các ải, Arena, Chest.

| Đội làng | ID | Kỹ năng cần kiểm tra |
|---|---:|---|
| Hashirama Senju | 108 | 50001, 50002 |
| Kinkaku | 127 | 50152, 50153 |
| Susanoo-Sasuke | 129 | 50025, 50155 |
| Shibi Aburame | 101 | 50095, 50055 |
| Mu | 90 | 50074, 50075 |

## Mốc đối chiếu giữ nguyên

| Seed | Bên thắng | Vòng | Sự kiện | Lần rút | Sức mạnh còn lại của nhân vật 102 |
|---|---|---:|---:|---:|---:|
| 106 | Thủ | 5 | 22 | 19 | 532 |
| 42 | Thủ | 5 | 24 | 20 | 44 |

Cả hai ca dùng đội mẫu cấp 30, chế độ strict. Cả hai vẫn báo thiếu nội tại vĩ thú số 9. Khi bổ sung nội tại này, giữ cấu hình đối chiếu cũ để nhận biết thay đổi có chủ đích. Các mốc trên xác nhận tính nhất quán với Battle Lab. Tránh suy diễn rằng công thức gốc đã được xác nhận. Xem [giới hạn cơ chế](../research/phase03/UNKNOWN_MECHANICS_UPDATED.md) và [độ phủ kỹ năng](../research/phase03/SKILL_IMPLEMENTATION_COVERAGE.json).
