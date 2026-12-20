# Dữ liệu trận và ranh giới client

Phạm vi là luồng xử lý dữ liệu trong tệp được cung cấp. Không thu lưu lượng, không gửi yêu cầu đến máy chủ. Offset A theo đơn vị UTF-16 của JavaScript, VA B theo ELF ARM64. [Quy ước tra cứu](FUNCTION_INDEX.md).

## A · Phản hồi và phát lại

| Mức | Bằng chứng | Kết luận |
|---|---|---|
| VERIFIED | [TaskDetailControl.calculateFight 619813, UltimateLevelControl.calculateFight 635675](evidence/A-battle.tsv) | Callback HttpResultEvent lấy getServerData(), JSON.parse, đọc fr và truyền đối tượng vào BattleScreen. Đường task còn cập nhật vàng/kinh nghiệm từ g/e và xét t cho phần thưởng. |
| VERIFIED | [Constructor 919269, battleCompleted 983893](evidence/A-context.tsv) | _battleCourse lấy e.bce. Kết quả lấy từ _battleXml.fr. Khi replay, phía công thắng với fr=1 và phía thủ thắng với fr=2. |
| VERIFIED | [BattleScreen.start 987643](evidence/A-battle.tsv) | Tách a/d thành danh sách và cộng NinjaBlood theo từng bên. ab/db là danh sách vĩ thú. [Schema](DATA_SCHEMA.md). |
| VERIFIED | [992788 và 994089](evidence/A-battle.tsv) | Đọc r1, r2… đến khi không có khóa tiếp theo, rồi gọi battleCompleted. Tách bằng dấu chấm phẩy, loại cờ “1” hoặc “2” nếu là **toàn bộ token đầu**, nối chỉ số vòng rồi lấy hành động đầu hàng đợi. Không sắp xếp theo số opcode. |
| VERIFIED | [1054751](evidence/A-context.tsv), [1063278](evidence/A-battle.tsv) | BattleScreenForBeastAssault dùng e.c và có trình đọc riêng. Không áp schema chuẩn cho mọi chế độ. |
| INFERRED | Các callback và constructor trên | Ở các đường này, phía trả phản hồi đã cung cấp diễn biến và kết quả cho client. Không chứng minh được máy nào tạo ra từng con số hoặc rằng mọi chế độ đều dùng cùng quy tắc. |

### Opcode của BattleScreen

**VERIFIED** theo [showNextAction và các handler](evidence/A-battle.tsv). Chỉ số trường bắt đầu từ 0. Chi tiết event trong [A-events.tsv](evidence/A-events.tsv). Cột số lượng chỉ tính mẫu này.

| Mã | Số lần | Handler, offset | Hành vi xác minh được |
|---|---:|---|---|
| 1 | 5 | 1008150 | Chọn vĩ thú theo bên [1], ID [2]. Loader 1371270 tra hoạt ảnh theo 40000 + ID. |
| 2 | 12 | 1003590, 1005203 | Hiện tên chiêu [2], xét miễn nhiễm, nhánh hiệu ứng dùng [3], [4] cho hai bên. |
| 3 | 6 | 1000526 | Hiển thị so hệ và chuyển [2], [3] cho showBloodIncrement. |
| 4 | 14 | 999225 | Hoạt ảnh giao đấu, cộng [2], [3] vào hai thanh. Nếu còn chiêu sau chết thì tiếp tục trước khi hiện chết. |
| 5 | 0 | 999028 | Khi [1] là “1” cập nhật bên công từ [2], còn lại là thủ từ [3]. |
| 6 | 1 | 996528, 997947 | Giảm bộ đếm chiêu sau chết, dùng hiệu ứng chiêu sau chết. |
| 7 | 1 | 996345, 457044 | Hồi sinh. [1] là “0” chọn thủ, ngược lại chọn công. [2] tách bằng # rồi tách ID và máu bằng dấu gạch đứng. |
| 9 | 0 | 994761 | Hiển thị hoạt ảnh kỹ năng và kiểm tra miễn nhiễm. Chưa xác nhận khác biệt nghiệp vụ với 2. |

**VERIFIED** — [Mẫu JSON](evidence/A-sample.json) và [thống kê](evidence/A-stats.json) có 7 ninja công, 8 ninja thủ, 14 vòng, 39 hành động. r4 có cờ “1”, sau đó là 1 → 7 → 2 → 3 → 4 → 6. r3 chỉ có 4. R1 có 1 → 3 → 4. UI cộng delta, chặn số hiển thị ở 0 và trả về cờ khi kết quả ≤ 0 tại offset 462298. **UNKNOWN** — Quy tắc chọn thứ tự khi nhiều nhân vật đủ điều kiện, cách sinh fr và các delta. Mẫu đóng gói không chứng minh một phiên chơi trực tiếp.

## B · Luồng BSInputStream

**VERIFIED** — [returnWarsProcessDataSuccess 0x774848](decompiled/774848_ReturnWarsProcessData_returnWarsProcessDataSuccess.c), dòng 34–50 và [chuỗi trường](evidence/literals.tsv). Đọc user_energy, user_stamina, **user_is_win** rồi gọi getWarsProcessData tại 0x77495c. Có nhánh đọc result gồm is_can_fight, exp, level, new_exp, rank, credit, silver… và điểm gọi playWars tại 0x7758b8. [incoming.tsv](evidence/incoming.tsv) có 13 vị trí gọi trực tiếp 0x76d0b4, gồm Boss, UnionBoss, PVP và Practice. Không áp phần đầu của Success cho các caller khác.

**VERIFIED** — [readInt 0x97d9c8](decompiled/97d9c8_BSInputStream_readInt.c) ghép bốn byte cao trước. [readUTF 0x97da28](decompiled/97da28_BSInputStream_readUTF.c) đọc độ dài bằng readInt và tiến con trỏ theo số byte. [readCCString 0x97da60](decompiled/97da60_BSInputStream_readCCString.c) gọi readUTF. Tên phương thức không chứng minh mọi chi tiết chuẩn hóa chuỗi.

**VERIFIED** — Bảng sau mô tả **thứ tự đọc** trong [getWarsProcessData 0x76d0b4](decompiled/76d0b4_ReturnWarsProcessData_getWarsProcessData.c), đối chiếu [các lệnh](evidence/asm/76d0b4.txt) và [literals](evidence/literals.tsv). Nhiều readInt có kết quả không được lưu. Chưa gán ý nghĩa cho chúng.

| Dòng mã giả | Dữ liệu được dựng |
|---|---|
| 27–65 | user_data chứa tên và cấp hai bên. attack_sname và defend_sname được gán từ hằng, không đọc thêm hai tên từ stream. |
| 66–195 | attacker_status rồi defender_status, từng bản ghi có một int chưa gán trước card_id và bảy trường tiếp theo. |
| 196–319 | Hai danh sách pets rồi hai danh sách buildings. monster_is_main nhận v nếu v < 101, ngược lại v−96 ở cả hai nhánh. |
| 320–483 | Số phần tử process, từng phần tử có heros_in_phass, heros_init, pet_skill, pet_skill_targets, pet_skill_effect, heros_skill và heros_skill_targets. |
| 484–668 | Tra type theo dữ liệu skill. Trường hợp 0x26 (38) có xử lý riêng ở chỉ số 0 và 2 khi đọc heros_skill_Times và heros_skill_Effect. Xem các lệnh CMP 0x76ef64, 0x76efc4, 0x76f024, 0x76f084. |
| 669–803 | heros_buffed, heros_after_style_effect, afterBattle_skill, heros_after_skill_targets, heros_skill_Effect2, phase_resultNum và phase_result. |
| 804–932 | afterBattle_equipSkill, equip_skill_targets, equip_skill_pet_targets, equip_skill_Effect và equip_skill_surplus. |

**VERIFIED** — [playWars 0x76f404](decompiled/76f404_ReturnWarsProcessData_playWars.c) kiểm tra NinjaWarsProcessLayer và có nhánh gọi ScreenUI::addGameLayerChild tại [0x76f444](evidence/asm/76f404.txt). [getProcessUseful 0x7715c4](decompiled/7715c4_ReturnWarsProcessData_getProcessUseful.c) tìm card_id trong attacker_status khi bên 0, defender_status khi bên 1, trả bản ghi hoặc Json::Value::null. [showCloud gọi tại 0x739698 và các điểm khác](evidence/incoming.tsv).

**INFERRED** — B nhận ít nhất một bản mô tả trận đã chứa kết quả và hiệu ứng. **UNKNOWN** — Chưa chứng minh nguồn của toàn bộ stream là máy chủ trực tuyến, replay cục bộ hay cả hai. Không có căn cứ chuyển opcode A sang B hoặc dùng thứ tự đọc B làm thứ tự tung chiêu.
