# Tin cậy bằng chứng

- `VERIFIED_DATA`: đọc trực tiếp từ bảng `.enc` đã giải mã và đối chiếu số đếm; không suy diễn.
- `VERIFIED_CODE`: đọc từ mã ARM64 `libgame.so` của APK C 8.1 (địa chỉ VA; pseudo-C chỉ là tham chiếu, không phải mã gốc).
- `VERIFIED_GAMEPLAY`: quan sát gameplay; phase này không chạy game nên không dùng nhãn này cho kết luận mới.
- `INFERRED`: suy ra từ mô tả kỹ năng/bảng dữ liệu; chưa xác nhận bằng công thức server.
- `UNKNOWN`: chưa có bằng chứng trong phạm vi đã phân tích.

## Nguồn chính

- APK C 8.1: `/home/hieu/Bản tải về/com.pn.web-8.1.apk` (chỉ đọc).
- `libgame.so` ARM64: `research/skill-effect-recovery-01/work/libgame.so`, SHA-256 `cdd88080fa3680c243db9353b4906e82a8a9a3f2ac56564cb09821b6e9191de0`. VA == file offset theo `readelf -SW`; pseudo-C của Ghidra dùng image base `0x100000` nên `UNK_00xxxxxx` phải trừ `0x100000`.
- Bảng dữ liệu giải mã từ cache AVD `staticEnc` bằng `research/collection/recovery02/scripts/decode_static.py` (XOR seed `0x213f0c9`), lưu ở `data/decoded_EN`, `data/decoded_VN`, `data/decoded_ID`.
- Không sửa APK, không mở khóa thẻ, không gửi request server, không trộn dữ liệu APK A/B.

# BATTLE FORMULA RECOVERY

## 1. Công thức đã xác minh (VERIFIED_CODE)

### 1.1 ATK / DEF theo cấp — `0x52a7b0`

```
atk  = floor(atkLevel1  + atkGrowth  * (level - 1))
def  = floor(defLevel1  + defGrowth  * (level - 1))
if rebirth > 0:
    coef = config.rebirth.rebirthBasisCoefficient[rebirth - 1]
    atk = floor(atk * coef)
    def = floor(def * coef)
```

### 1.2 Toughness theo cấp — `0x52accc`

```
tough = floor(toughLevel1 + toughGrowth * (level - 1))   // 0x52accc: no rebirth multiplier
```

- `config.rebirth`: `openlevel=60`, `rebirthUpper=3`, `rebirthBasisCoefficient=[1.5, 2, 2.5]`.
- Không dùng `toughMax` trong công thức đã xác minh (trường này tồn tại trong dữ liệu, ngữ nghĩa `UNKNOWN`).

### 1.3 Edge test đã chạy

- Level 1: Sakura commem `15143` → atk 133, def 170, tough 45; Sasuke `10117` → 170/133/35; Sasuke commem `15117` → 170/133/35.
- Level 2 Sakura `15143`: `floor(133+13.41)=146`, `floor(170+17.15)=187`, `floor(45+0.875)=45`.
- Level 60 Sasuke `10117`: `floor(170+17.15*59)=1181`, `floor(133+13.41*59)=924`, `floor(35+0.875*59)=86`.
- Rebirth 1: ATK/DEF `[floor(1181*1.5), floor(924*1.5)] = [1771, 1386]`; tough không đổi = 86.
- Rebirth 2: `[2362, 1848]`; tough = 86.
- Rebirth 4: ném lỗi vượt phạm vi cấu hình (3).
- Tất cả test `STAT-01`, `STAT-02` đạt.

### 1.4 Bond bonus — `0x50aa50`

Mỗi phần tử `bonus` được chia `100.0` trước khi cộng vào trường `NJHero` offset `+0xe0/+0xe8`; ngữ nghĩa từng offset/đội là INFERRED, xem `BOND_SYSTEM_REPORT.md`.

### 1.5 Hiển thị tham số — `0x5299dc`, `0x5299dc` gọi từ `0x858804`/`0x52b644`

- `getCardJsonByInt(7, skillId, field)` ép JSON real sang int (về 0); `CCString::createWithFormat("%i")` in phần nguyên.
- Hệ quả: 77 skill trực tiếp (125 trường) và 1,122 skill toàn bảng (1,487 trường) có số thập phân bị cắt khi hiển thị; **không được cắt trong engine chiến đấu**.
- `getSkill` thay chuỗi font `"9"` bằng `"14"` trong template trước khi vẽ.

## 2. Công thức chiến đấu của 26 loại kỹ năng

**Không phục hồi được công thức nào (0/26 loại VERIFIED_CODE).** Client chỉ nhận replay từ server; không có hàm tính toán hiệu ứng kỹ năng trong các nhánh đã phân tích. Bảng `skill_desc` và các trường `x,y,z,level,position,passive,effect,cycle` chỉ đủ để suy ra kế hoạch EXPERIMENTAL.

Xem `SKILL_TYPE_26_MATRIX.json` để biết từng loại: trigger/target/công thức đều gắn `INFERRED`; duration/cooldown/stack/priority/immunity/counter/rounding-combat/RNG gắn `UNKNOWN`.

## 3. RNG

Không tìm thấy RNG chiến đấu trong client. `DeterministicRNG` trong engine là LCG policy của bản remake (seed mặc định 1, công thức `state = 1664525*state + 1013904223 mod 2^32`, `chance(percent)` so với `draw(10000) < round(percent*100)`), **không phải RNG gốc**.
