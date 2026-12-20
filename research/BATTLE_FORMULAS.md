# Chỉ số và sát thương

**Kết luận** — Có bằng chứng trực tiếp cho các phép tính chỉ số đội hình. Chưa xác định được quy tắc tổng quát sinh sát thương từng lượt. Các biểu thức dưới đây là ký pháp mô tả phân tích, không phải mã nguồn gốc.

## A · Egret 1.0.6

**VERIFIED** — [main.min.js, các hàm tại offset 22 370, 29 562 và 30 992](evidence/A-battle.tsv). Trong đường gọi GroupSkillUtil đã kiểm, với từng chỉ số ATK hoặc DEF của một ninja:

    X = floor(base × (build + calling + 100) / 100)
    Y = X × (group + 100) / 100
    chỉ số = floor(Y + equipment)

- `base` là NinjiaBaseAttack hoặc NinjiaBaseDefense tại thời điểm gọi. `build` và `calling` lấy từ PlayerInfo, cộng trước khi nhân. `group` là tổng gsattadd hoặc gsdefadd của các mục vượt kiểm tra, xem offset 22 043 và 22 206. `equipment` cộng chỉ số tương ứng của cả Arms và Armor khi có trong dictionary. Hàm 30 992 trả số chưa làm tròn lần cuối. Caller 29 562 gọi Math.floor. Caller 22 370 cộng các giá trị đã floor từng người. [Trích đoạn theo offset](evidence/A-battle.tsv).
- **VERIFIED** — [NinjiaUpgradeWindow, offset 2 132 544](evidence/A-battle.tsv) hiển thị `parseInt(nattack) + floor(parseFloat(nattackgrowing) × (L−1))`, tương tự DEF. Ô dự báo nâng bậc dùng `parseInt(growth)`, hệ số `(100+a)/100` và hằng 59. Đây là hai lối tính khác nhau trong UI. Ví dụ [ninja 1](evidence/A-examples.json) có DEF 68 và tăng trưởng chuỗi “6.8”. Biểu thức hiển thị ở L=3 cho 81. **UNKNOWN** — Chưa xác nhận phép tính này bao gồm mọi nguồn cộng vào base thực tế.
- **VERIFIED** — [StringUtil.addPlayerEquipmentInfo, 103 752](evidence/A-battle.tsv) khởi tạo level 1 bằng eattack/edefense. **UNKNOWN** — Chưa chứng minh đường tăng cấp trang bị A trùng B.

## B · libgame.so ARM64

Các VA là địa chỉ ELF. [Chuỗi từ .rodata](evidence/literals.tsv) nối VA hàm, dòng mã giả, địa chỉ Ghidra, VA chuỗi và giá trị. [Hằng số nhị phân](evidence/constants.tsv) ghi kiểu và byte little-endian.

### Ninja

**VERIFIED** — [0x52a03c](decompiled/52a03c_NJStatic_getHeroStaticAttackAndDefenseByLevel.c) và [lệnh ARM64](evidence/asm/52a03c.txt). Với L là đối số int thứ hai, r là int cuối:

    A0 = floor(fma(L−1, atkGrowth, atk))
    D0 = floor(fma(L−1, defGrowth, def))
    nếu r > 0, c = config["rebirth"]["rebirthBasisCoefficient"][r−1]
               A = floor(A0 × c), D = floor(D0 × c)
    nếu r ≤ 0, A = A0, D = D0

FMADD 0x52a09c/0x52a0d4 dùng phép nhân cộng hợp nhất, FRINTM 0x52a0ac/0x52a0dc và 0x52a124/0x52a134 làm tròn xuống. Ưu tiên lệnh máy khi Ghidra in cast sang long. NJHero gọi tại [0x5278f0](evidence/asm/5275d8.txt). **UNKNOWN** — Giá trị c ứng với từng r và xử lý dữ liệu ngoài miền hợp lệ.

### Trang bị

**VERIFIED** — [0x52a198](decompiled/52a198_NJStatic_getEquipmentStaticAttackAndDefenseByLevel.c) và [assembly](evidence/asm/52a198.txt). Tính A0, D0 như trên, thay atk/def bằng para1/para2. FMADD và FRINTM tại 0x52a218–0x52a254. Đọc pid qua PLT 0x4a40d0 ([atoi, dòng 66](evidence/plt.txt), [.plt](evidence/arm64-v8a-elf.txt)). Nếu kết quả bằng 0, đọc props_index của card tại 0x52a468. Tra item tương ứng để lấy starStepEffect.

**VERIFIED** — Nếu bảng có dữ liệu, số bước lấy từ đối số cuối, giá trị 0 chuyển sang card.starStep tại 0x52a4c0. Với mỗi dòng [mode, x, y] từ 0 đến số bước trừ 1, trong miền giá trị thông thường:

| mode | Cộng ATK | Cộng DEF | VA |
|---|---|---|---|
| 1 | floor(A0 × float32(x / 100)) | floor(D0 × float32(y / 100)) | 0x52a3a8–0x52a404 |
| 2 | x | y | 0x52a324–0x52a330 |
| khác | 0 | 0 | 0x52a324–0x52a334 |

Chia bằng thanh ghi đơn chính xác sau khi đổi số nguyên sang float32. Hằng 100.0f ở 0x52a554 là **dữ liệu** được LDR tại 0x52a308. Cộng tổng phần tăng vào A0/D0 sau vòng lặp ở 0x52a40c–0x52a428. Không tính lãi kép. [Caller 0x5042e4 và 0x504a74](evidence/incoming.tsv) xử lý trang bị có khảm riêng.

### Tổng đội hình

**VERIFIED** — [0x5142c0](evidence/asm/5140f8.txt) gọi overload [0x5126f8](evidence/asm/5126f8.txt). Các điểm gọi gồm thiết lập ba loại trang bị 0x51330c, 0x513378, 0x5133e4, bộ đồ 0x513400, kiểm tra và áp dụng skill 0x51350c, 0x513550, skill đội 0x5135b4, công trình 0x5136b4, 0x5136f0, quái 0x51378c, EightInnerGates 0x513a78, 0x513a98. Đây là thứ tự địa chỉ trong hàm có nhánh. [Dấu vết gọi](evidence/calls.tsv). Đoạn 0x513ba8–0x513c00 có cả FRINTM, FCVTMS và FCVTZS. **UNKNOWN** — Chưa gán chắc mọi trường NJHero và mọi nhánh của tổng cuối. Không thay các phép này bằng một lần floor.

## Phép đối chiếu với trận mẫu

**VERIFIED** — [Mẫu A](evidence/A-sample.json) bắt đầu bằng 1 961 và 1 373. [R1](evidence/A-events.tsv) có delta +588, −205 và −1 168 cho cả hai ở type 4. Theo [hàm cập nhật 462 298](evidence/A-battle.tsv), các phép cộng cho 1 381 và 0. **INFERRED** — 588 cũng bằng chênh lệch ban đầu, còn 205 bằng floor(1 373 × 15%). Một ví dụ không phân biệt được các quy tắc tạo delta. **UNKNOWN** — Không dùng các đẳng thức này làm công thức chiến đấu.

## Phụ lục B · Biểu thức chính xác của vòng cộng tổng

**VERIFIED** ở mức thanh ghi trong [0x513ad4–0x513c2c](evidence/asm/5126f8.txt). Dùng I và F lần lượt cho số nguyên 32 bit có dấu và double tính từ đầu một phần tử. Các offset trong bảng là hex. d8…d11 là giá trị thanh ghi ngay trước 0x513b00, không tự đặt tên nghiệp vụ cho chúng.

| Thành phần | ATK | DEF |
|---|---|---|
| B · chỉ số tĩnh | F80 | F88 |
| P · card_atk_plus, card_def_plus | I40 | I44 |
| T · khoản trừ trước khi nhân | I154 (trans_def) | I150 (trans_atk) |
| R · khoản cộng cuối | I150 (trans_atk) | I154 (trans_def) |
| K · hệ số trên ninja | Fe0 | Fe8 |
| E · tổng ba thành phần trang bị | Fa0 + Fb8 + Fc0 | Fa8 + Fb0 + Fc8 |
| M · hệ số chung | d11 | d9 |
| C · số cộng chung | d10 | d8 |
| U · số cộng riêng | Id0 | Id4 |
| V · activate_atk, activate_def | I158 | I15c |
| Kết quả lưu | Id8 | Idc |

    H = ((P + B) − T) × (1 + K)
    J = floor(fma(H, M, floor(E)))
    output = truncTowardZero((((J + C) + U) + V) + R)

**VERIFIED** — Với dữ liệu hữu hạn trong miền int32, đây là thứ tự tính của hai dãy lệnh song song. H lưu tại +0x90 và +0x98. Đáng chú ý, ATK trừ trans_def trước rồi cộng trans_atk sau, DEF làm ngược lại. Có thể kiểm ở 0x513b24–0x513b54, 0x513b78–0x513b80 và 0x513bf4–0x513c08. Output từng người mới được cộng vào hai tham chiếu int tại 0x513c0c–0x513c28. Không mở rộng biểu thức này thành công thức trừ máu.

Đối chiếu tên với [constructor 0x527724–0x5277c8 và 0x5278c8–0x5278f0](evidence/asm/5275d8.txt), [chuỗi 5275d8](evidence/literals.tsv) và địa chỉ hai đầu ra của [Weapon 0x5270d8](evidence/asm/527044.txt), [Armor 0x527204](evidence/asm/527170.txt), [Cowry 0x527330](evidence/asm/52729c.txt). **UNKNOWN** — Ngữ nghĩa đầy đủ của U, M và C theo từng cấu hình, bao gồm các nhánh điều kiện trước vòng lặp.
