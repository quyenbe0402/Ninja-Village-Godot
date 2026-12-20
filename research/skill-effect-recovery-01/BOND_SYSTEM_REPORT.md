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

# BOND SYSTEM REPORT

## 1. Cấu trúc dữ liệu `skill0`

Mỗi form thẻ (873 form) có thể có mảng `skill0`; mỗi entry có dạng:

`[slotLabel, [condType, arg1, arg2, ...], [b0, b1, b2, b3]]`

- `slotLabel`: nhãn hiển thị theo ngôn ngữ (ví dụ `BOND1`..`BOND4`).
- `condition[0]`: loại điều kiện; các phần tử sau là ID ninja/item/pet/nhóm.
- `bonus`: vector 4 số nguyên; theo code và ví dụ dữ liệu thường là `[atkPct, defPct, extraAtkPct, extraDefPct]` (cách gán từng phần tử là INFERRED).

Tổng số entry: **3,415** trên 873 form.

| condType | Số entry | Trạng thái ngữ nghĩa |
|---:|---:|---|
| 0 | 1,738 | Có ID ninja yêu cầu trong đội (INFERRED_CODE, kiểm tra theo ID form/chuỗi tiến hóa) |
| 1 | 504 | Có item/trang bị yêu cầu trên thành viên đội (INFERRED_CODE) |
| 2 | 145 | Có pet/beast yêu cầu (INFERRED_CODE) |
| 3 | 27 | UNKNOWN |
| 4 | 79 | UNKNOWN |
| 5 | 117 | UNKNOWN |
| 7 | 71 | UNKNOWN |
| 8 | 1 | UNKNOWN |
| 9 | 733 | Mỗi nhóm lựa chọn có ít nhất một ID trong đội (INFERRED_CODE) |

Ví dụ `15143` (Sakura commem): `[["BOND1",[4,5,1,5,1],[0,57,0,0]],["BOND2",[0,10296],[0,52,0,0]],["BOND3",[7,5,1,2,1],[0,55,0,0]],["BOND4",[9,[10106,15106]],[0,55,0,0]]]`.

## 2. Bằng chứng mã

- `ReturnBaseData::performHeroSkillOnSquad` `0x50aa50`: duyệt `skill0`, cộng `bonus / 100.0` vào trường `NJHero` offset `+0xe0/+0xe8`; rẽ nhánh theo `cond[0]` cho các type 0,3,4,5,6,8,9 và nhánh mặc định (theo pseudo-C; ánh xạ chính xác từng trường/đội cần xác nhận thêm).
- `ReturnBaseData::isArmedHeroSkillActivated` `0x50da94`, `isTeamHeroSkillActivated` `0x50dc58`/`0x50ec68`, `isHeroSkillActivated` `0x50c9ec`: đọc `skill0`, switch `cond[0]` 0..9, dùng bởi `ThingSkillDescribe::initThingSkillDescribe` `0x86bbd8` để tô màu cam/xám cho bond đang kích hoạt/chưa.
- `isDefendBeforeAttack` `0x52bdd4`: đọc bộ ba `heroStyleBaseOn` `[styleA, styleB, value]`, trả về giá trị thứ ba khác 0; được dùng bởi `showBasedOnMark`; hiệu ứng chiến đấu là `UNKNOWN`.

## 3. Engine BondResolver

- STRICT: không áp dụng bond nào (`status = STRICT_NO_BOND_APPLIED`), vì ngữ nghĩa điều kiện/offset chưa được xác minh đầy đủ; mọi entry vẫn được liệt kê kèm lý do.
- EXPERIMENTAL (`allowInferred: true`): chỉ áp dụng các điều kiện 0,1,2,9 (INFERRED_CODE), cộng dồn `bonus/100` vào `totals.atkPct/defPct/teamAtkPct/teamDefPct`; điều kiện 3,4,5,7,8 trả `UNSUPPORTED_CONDITION`, `active: null`, `applied: false`.
- Kết quả test `15143` với team `[15143,10296,10106]`: STRICT tổng 0; EXPERIMENTAL `defPct = 1.07` (BOND2 52 + BOND4 55, chia 100).

## 4. Lưu ý ngôn ngữ

Nhãn `skill0` khác giữa các ngôn ngữ (791 hero VN, 753 hero ID) nhưng điều kiện/bonus giống nhau 100% (0 khác cấu trúc). Không dùng nhãn localized làm khóa định danh; dùng hero ID/form ID.

## 5. UNKNOWN

Xem `UNKNOWN_MECHANICS.md` — đặc biệt condType 3,4,5,7,8, ý nghĩa từng bonus slot, thứ tự cộng với gear/rebirth/Potential, và điều kiện đội hình chính xác.
