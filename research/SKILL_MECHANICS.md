# Kỹ năng, duyên phận, khắc hệ và trạng thái

## A · Điều kiện tĩnh

**VERIFIED** — [GroupSkillUtil.checkGroupSkillInfo, offset 12159](evidence/A-battle.tsv) phân nhánh theo gstype. [Đếm theo bản ghi](evidence/A-stats.json) trên 183 khóa ninja của GroupSkill_En, kể cả khi cùng ID duyên xuất hiện nhiều lần.

| gstype | Số bản ghi | Kiểm tra trong client |
|---|---:|---|
| 1 | 443 | Gom gsnid1…7 khác 0. checkListAExistInListB tại 31115 yêu cầu từng ID có mặt hoặc có ID thay thế từ ClassicNinjiaInfo. |
| 2 | 130 | Đọc ID mẫu của Arms và Armor, so gsequipid1/2. Nhánh một ID chấp nhận khớp một trong hai ô. |
| 3 | 25 | Xét gsbeast1/2 và dữ liệu vĩ thú của người chơi. |
| 4 | 769 | Xét riêng theo gsid. Có nhánh cho cặp 30014/30158 và nhóm 30016/30045/30309/30126. Không thể thay toàn bộ bằng kiểm tra đồng đội cùng tên. |

**VERIFIED** — [GroupSkill_En → 108 → gskills → 30001](evidence/A-examples.json) yêu cầu trang bị 62, gsattadd=45, gsdefadd=0. Offset 22043/22206 cộng các bonus thỏa điều kiện. [Cách áp vào chỉ số](BATTLE_FORMULAS.md). Hướng dẫn STRATEGY_3_5_1 trong [StringResources_En](evidence/A-text.json) mô tả cơ chế kích hoạt.

## A · Nội dung mô tả so với hành vi chạy

Các tỷ lệ trong bảng **VERIFIED ở mức văn bản đóng gói**. **UNKNOWN** đối với thuật toán chọn ngẫu nhiên, làm tròn và hiệu lực ở mọi chế độ trận.

| Nguồn | Nội dung |
|---|---|
| [STRATEGY_3_4_1, 12_3_2, 12_3_3, 12_4_3](evidence/A-text.json) | Lôi → Thổ → Thủy → Hỏa → Phong → Lôi. Khắc thường +15%, bị khắc −15%. Super +25% hoặc −5%. Kage được mô tả +30% và không bị khắc. |
| [STRATEGY_3_7_1…4](evidence/A-text.json) | Nhẫn thuật có hạng S đến D. Ninja ba sao có một chiêu từ cấp 1. Bốn và năm sao có hai chiêu ở cấp 1 và 30. |
| [NinjiaSkillInfo_En → 108 → 50001/50002](evidence/A-examples.json) | 50001 ghi 30% cơ hội giảm công/thủ đối phương 36%. 50002 ghi 35% cơ hội tăng công/thủ bản thân 30%. |
| [Beast_En → 1, 9 → blevel_1](evidence/A-examples.json) | Vĩ thú 1 mô tả tăng hiệu quả nhẫn thuật hệ Thổ 5%, cơ hội 19% miễn chiêu một vòng. Vĩ thú 9 mô tả tăng công 2%, cơ hội 16% lấy 32% chênh lệch sinh lực. |
| [STRATEGY_6_5_1, 7_1_1](evidence/A-text.json) | Thứ tự ngồi theo bàn triệu hồi. Đấu từng cặp tới khi một phía hết ninja. Không có bảng ưu tiên tuyệt đối tại các khóa này. |

**VERIFIED ở mức thực thi client** — [main.min.js](evidence/A-battle.tsv) tại 1036166 đặt cờ 40001 cho bên tương ứng, 992788 xóa hai cờ miễn nhiễm khi sang vòng. Handler 1003590 và 994761 xét cờ của bên đối diện hoặc trường trước chỉ số vòng bằng “1” để hiện miễn nhiễm. Tại 1030083 đặt cờ 40003, 1008150 có nhánh hiệu ứng riêng khi đã kích hoạt. Đây là xử lý UI theo [thứ tự sự kiện đầu vào](BATTLE_PROTOCOL.md). Không dùng tỷ lệ mô tả để thay đổi delta của trận đã ghi.

## B · Điều kiện và buff

**VERIFIED** — [isArmedHeroSkillActivated 0x50d664](decompiled/50d664_ReturnBaseData_isArmedHeroSkillActivated.c) lấy card_pos theo current_hero_group, trả 0 khi vị trí >99. Lấy card_index → getHeroJson → skill0[k][1], truy cập phần tử tại vị trí trừ 1, truyền monsterListJson cho isHeroSkillActivated qua [nhánh đuôi 0x50d7d8](evidence/asm/50d664.txt). [0x50c604–0x50c664](evidence/asm/50c5bc.txt) kiểm tra trường [0] và dùng bảng 0…9. [Bảng nhảy](evidence/jumps.tsv) ghi cả các nhánh áp dụng tại 0x50a760 và 0x50a79c. [0x50a6e0–0x50a704](evidence/asm/50a620.txt) có phép chia cho [100.0](evidence/constants.tsv). **UNKNOWN** — Không gán các mã này bằng gstype của A hoặc xác suất tung chiêu.

**VERIFIED** — [checkHeroSuitEffect 0x4fb298](decompiled/4fb298_ReturnBaseData_checkHeroSuitEffect.c), [lệnh](evidence/asm/4fb298.txt) và [khóa](evidence/literals.tsv). Đầu vào cần đúng ba phần tử. Với mỗi props_index, so group từ 0x52e5b4 với trường +0x3c, đánh dấu type từ 0x52e5c8. Biến mức khởi tạo 0, thay bằng props_level nếu đang bằng 0 hoặc gặp mức thấp hơn. Với cấp dương, chỉ mục bậc là min(level) chia nguyên cho 5.

- Các type 1, 2, 3 cùng có mặt → suitEffectInfo["1"].effectValue[bậc] / 100 cộng vào +0xe0.
- Các type 11, 12, 13 cùng có mặt → suitEffectInfo["11"].effectValue[bậc] / 100 cộng vào +0xe8.
- Hai phép chia ở 0x4fb604 và 0x4fb564, [double tại 0x4fb6e0](evidence/constants.tsv). **UNKNOWN** — Chưa có bảng hệ số cụ thể. Bộ ba trang bị này không được đồng nhất với duyên A.

**VERIFIED** — [isDefendBeforeAttack 0x52b660](decompiled/52b660_NJStatic_isDefendBeforeAttack.c) dò heroStyleBaseOn theo hai đối số có thứ tự và trả cột thứ ba khác 0, mặc định false. Trong [bảng B](evidence/B-style.json), (0,1) trả false, (1,0) trả true. [Các caller](evidence/incoming.tsv) tại 0x52d734, 0x74951c, 0x7495c8 nằm trong showBasedOnMark. **UNKNOWN** — Không suy ra phần trăm sát thương hoặc thứ tự tung mọi kỹ năng chỉ từ tên hàm.

**VERIFIED** — [checkWriteGroupBuff 0x773df0](decompiled/773df0_ReturnWarsProcessData_checkWriteGroupBuff.c) được [writeGroupBuff gọi tại 0x7367e4](evidence/asm/73676c.txt). Gọi P là attacker khi đối số bên bằng 0, defender khi bằng 1, Q là bên còn lại. Mã bên này chỉ áp dụng trong hàm đang xét. [Đọc bảng nhảy tại 0x773eec–0x773f00](evidence/asm/773df0.txt) bằng [13 signed halfword](evidence/jumps.tsv) ở 0xd7df48. Nhãn switch của Ghidra đã được hỗ trợ bằng danh sách đích tính từ dữ liệu gốc.

| Mã | VA nhánh | Ghi cờ 1 vào groupBuffJson theo khóa ID dạng chuỗi |
|---|---|---|
| 6 | 0x77443c | P, ô 0 |
| 8 | 0x77436c | Q, ô 1 |
| 9 | 0x7740b8 | P ô 0, 2 và Q ô 1, 3. Có cập nhật dữ liệu của layer tại +0x2f8. |
| 17 | 0x773fe8 | Q, ô 3 |
| 18 | 0x773f18 | P, ô 2 |

**VERIFIED** — 7 và 10…16 trỏ tới 0x773e48. [0x50bc08](decompiled/50bc08_ReturnBaseData_calculateMonsterBuff.c) đọc monster_index, monster_level, mainPetPlus, effect và effect1. [petFightLogic](evidence/asm/738290.txt) gọi hiệu ứng công tại 0x738308 và thủ tại 0x738340 theo nhánh. [Cạnh gọi](evidence/calls.tsv) cho thấy showAfterSkills → attackerAfterFight tại 0x74c524, attackerAfterFight → defenderAfterFight tại 0x74c1e4. Trang bị có đường tương tự ở 0x74858c và 0x74666c. **UNKNOWN** — Chưa đủ chứng cứ để đặt tên bốn ô cờ, thời lượng, quy tắc cộng dồn hay xác lập một chuỗi chung cho mọi mode.

## Đối chiếu gameplay

**OBSERVED · V3** — [60 s](evidence/frames/zoom-60.jpg) hiện hoạt ảnh thú. [62 s](evidence/frames/zoom-62.jpg) hiện ATK +2132 và DEF −2132. [65 s](evidence/frames/zoom-65.jpg) hiện lửa xanh. [68 s](evidence/frames/zoom-68.jpg) hiện “Chakra Enhanced Strength”. [69 s](evidence/frames/zoom-69.jpg) hiện ATK +1194. Giá trị phía trái từ 2133 ở [63 s](evidence/frames/zoom-63.jpg) lên 3327 ở [70 s](evidence/frames/zoom-70.jpg). **OBSERVED · V2** — [300 s](evidence/frames/V2-0300.jpg) hiện RESTRAIN. [Danh sách video](evidence/videos.tsv). Không suy ra RNG, ID skill hoặc mã phiên bản từ ảnh.
