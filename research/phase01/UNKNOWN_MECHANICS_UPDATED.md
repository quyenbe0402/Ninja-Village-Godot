# Các cơ chế còn mở và phạm vi đã kiểm tra

Địa chỉ A là vị trí trong [main.min.js đã lập chỉ mục](evidence/js.tsv). Địa chỉ native B là VA của ELF ARM64. Xem [mã băm APK kế thừa từ Phase 00](evidence/apks-phase00.txt). Không chạy client hoặc gửi yêu cầu đến máy chủ.

## Nguồn kết quả, thứ tự và RNG

**VERIFIED_CODE · A** · Theo ba đường gọi có tên calculateFight bên dưới, callback lấy getServerData, phân tích JSON, đọc fr rồi chuyển đối tượng i vào BattleScreen. Điểm 919269 trong [context.tsv](evidence/context.tsv) lấy e.bce. BattleLoader 1371270 duyệt các vòng để tải ảnh. JS 992788 và 994089 phát theo thứ tự có sẵn. Đường 1054751 dùng e.c cho màn vĩ thú riêng, không áp dụng parser bce cho màn đó.

| Đường A | Điểm gọi | Callback | Chứng cứ bên trong |
|---|---:|---:|---|
|TaskDetailControl|618010|619813|getServerData, parseInt(i.fr), new BattleScreen(i,n) tại 623842|
|UltimateLevelControl|635189|635675|Cùng kiểu phản hồi, khởi tạo màn hình tại 636350|
|PlunderBattleInfoWindow|1286295|1287436|getServerData, parseInt(i.fr), new BattleScreen(i,1)|

**VERIFIED_CODE · A** · [scan.tsv](evidence/scan.tsv) đếm 121 phương thức thuộc phạm vi của [targeted.py](tools/targeted.py). Ba lời gọi khớp mẫu random nằm ở showBattleRewards 945397. Không tìm thấy phép gán trực tiếp .bce trong các thân hàm đã chọn. Constructor nằm trong context riêng. Phép quét theo tên có thể bỏ sót bí danh, lời gọi động và mã ngoài phạm vi.

**UNKNOWN** · Chưa thấy bộ sinh bce từ đội hình trong các đường này. Có bằng chứng client nhận kết quả qua phản hồi, chưa có mã sinh phía máy chủ. Không suy ra seed, số lần rút, thứ tự xử lý khi hai bên cùng đủ điều kiện, hay tỷ lệ hiệu dụng từ hoạt ảnh hoặc tần suất trong một log. [STRATEGY_6_5_1](evidence/A/StringResources_En.json) mô tả vị trí vĩ thú theo thứ tự triệu hồi. Chưa có bằng chứng dùng thứ tự đó để rút xác suất. Dừng nhánh tại ranh giới phản hồi.

**VERIFIED_CODE · B riêng** · Trong [mã giả Ghidra](evidence/B/774848_ReturnWarsProcessData_returnWarsProcessDataSuccess.c) dòng 44–49, [literal](evidence/B/literals.tsv) 00e67668 là user_is_win. [Hai vị trí gọi](evidence/B/calls.tsv) 0x77492c và 0x77495c đọc số nguyên từ BSInputStream rồi gọi getWarsProcessData tại 0x76d0b4. Các khóa process và attacker xuất hiện trong nhánh phân tích gói. Đây là chứng cứ B nhận dữ liệu. Không chuyển enum, công thức hay RNG của B sang A. Mã giả là kết quả dịch ngược đã có, không phải mã nguồn gốc. Không dịch thêm hàng loạt hàm.

## Điều gì có thể bác bỏ hoặc xác nhận giả thuyết

| Vấn đề | Bằng chứng hiện có và điểm dừng | Dữ liệu tiếp theo có ích |
|---|---|---|
|Buff, debuff|[R4.3, R5.1, R10.2, R12.1](evidence/effects.tsv) lệch 83, 65, 29, 16 về độ lớn. Bộ thông số cơ bản không đủ.|Hai log cùng đội hình chỉ thay một cấp thú hoặc một kỹ năng phụ, kèm chỉ số trước khi vào trận.|
|Cộng dồn|JS 22043, 22206 cộng riêng duyên đủ điều kiện. JS 12159 có nhánh gstype 4 xét ID cụ thể, ví dụ 30014 và 30158. JS 462298 chỉ cộng số đã nhận khi đang đấu.|Hai hiệu ứng đồng thời cùng trục có cơ số ban đầu, từng số trung gian và trạng thái trang bị.|
|Tử trận|R4.5–6 loại cả hai khi còn dự bị. 50019 in mức tối đa 80%, không xác định cơ số và cách chọn sát thương. Con số 1278 lớn hơn DEF đang còn 813.|Log cuối trận khi cùng hết quân, fr và các token 6 nếu có.|
|Hòa|JS 1007180 chuyển battleCompleted khi hết người, 983893 đọc fr. Trận mẫu không có va chạm cân bằng cuối cùng.|Không tự gán thắng thủ hoặc mã hòa. Kiểm thử tổng hợp chỉ chứng thực công cụ trả rỗng.|
|Opcode thiếu|5 và 9 có handler, chưa có token thật trong mẫu. 40001 có mặt nhưng không thấy phản đòn bị chặn. Nhánh hai kỹ năng chết cũng chỉ có thử tổng hợp.|Log có đủ các trường tùy chọn và thay đổi sau miễn nhiễm.|
|Giới hạn sức mạnh|JS 462298 hiển thị tối thiểu 0. [V3 56–57 s](evidence/video/clips/V3-53-80.mp4) còn 1 sau khi giảm 5230. Mẫu có thể về 0 do kỹ năng chết.|Log gắn trực tiếp với ảnh để phân biệt chặn hiển thị và giới hạn theo từng kỹ năng.|

## Ngoại lệ hình ảnh cần giữ lại

**OBSERVED** · [Bảng gốc](VIDEO_EVIDENCE.tsv) dùng số hiển thị, không suy ngược số bị che từ công thức.

- [V2 52–64 s](evidence/video/clips/V2-52-64.mp4) cho thấy ATK 9224 lên 33715, sau đó 33715 / 2008 sang 0 / 44717 khi xuất hiện Gods Authority. Tại [giây 61](evidence/video/frames/V2-61.jpg) chữ nổi là −6707 nhưng hai số 44717 và 38009 cách nhau 6708. Sai khác một điểm được giữ nguyên. Chưa xác định đó là lỗi hiển thị, đọc ảnh hay làm tròn.
- [V3 280–286 s](evidence/video/clips/V3-280-286.mp4) có tên kỹ năng trước chuyển đổi 5553 / 359593 thành 405618 / 0. Ca này ban đầu được xem là ứng viên va chạm. Sau kiểm tra khung 281, xếp vào steal, giữ trong dữ liệu với NOT_TESTED. Không suy số mất thực của bên đã về 0.
- [V3 53–80 s](evidence/video/clips/V3-53-80.mp4) có 1 / 5332 thành 2133 / 3200, thay đổi +2132 / −2132. Sau đó số quân thủ từ 13 lên 14. Nhãn kỹ năng che một phần DEF ở giây 67, dùng giây 69 để đọc. Chưa ghép hiệu ứng với một ID cụ thể của A.
- [V3 324–332 s](evidence/video/clips/V3-324-332.mp4) có Art of Rinne Rebirth và số quân thủ tăng 6 lên 14. [V5 44–53 s](evidence/video/clips/V5-44-53.mp4) có Worldly Resurrection, 9 lên 10. Không nhìn được ID bản sao hay thứ tự hàng từ các con số này.
- [V5 91–105 s](evidence/video/clips/V5-91-105.mp4) cho thấy phía thủ tiếp tục đấu khi bên công đổi người. [V5 169–179 s](evidence/video/clips/V5-169-179.mp4) hiển thị Healing Jutsu khi ATK đã về 0. Sự kiện sau một bên về 0 chưa đủ chứng minh nhân vật đã chết là nguồn phát kỹ năng.
