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

# UNKNOWN MECHANICS

Các mục dưới đây không có bằng chứng trong phạm vi đã phân tích; engine không được phép tự bịa trong STRICT.

## Công thức chiến đấu (26/26 loại)

- Không có công thức kích hoạt/tính hiệu ứng nào được xác minh từ client C 8.1. Toàn bộ chỉ ở mức INFERRED từ mô tả.
- Rounding trong chiến đấu (floor/round/truncate từng bước) — UNKNOWN; chỉ có rounding hiển thị (cắt int về 0) là VERIFIED_CODE.
- RNG gốc (kiểu RNG, seed, phân bố, thứ tự draw, xử lý phần trăm thập phân) — UNKNOWN.
- Duration, cooldown, stack rules, priority, điều kiện kích hoạt chính xác — UNKNOWN.
- Immunity/counter/negate (types 15, 16, 34, 41, 42) — UNKNOWN; chỉ có mô tả.
- Thời điểm chết/hồi sinh: type 10, 30, 19, 20; type 19 giảm xác suất khi hồi sinh nhiều người — công thức giảm UNKNOWN; thứ tự chọn đồng minh chết UNKNOWN.
- Type 33: nhánh "về 1 HOẶC về y% BP ban đầu" — điều kiện chọn nhánh UNKNOWN.
- Type 10: "DMG capped at y% of initial BP" — không rõ BP ban đầu của bên nào (self hay enemy).
- Type 41: phạm vi đồng minh được tăng BP (tất cả hay một số) UNKNOWN.
- Type 38: thời gian/ngưỡng seal và tương tác với các seal khác UNKNOWN.
- Type 13: hiển thị client dùng `x,y,y` thay vì `x,y,z` (VERIFIED_CODE); công thức thật dùng y hay z cho giảm BP địch là chưa xác minh.
- Type 4: "repeat Ninja" xác định theo form gốc, form hiện tại hay tên — UNKNOWN (engine dùng `rootId`/id).
- Type 15/16: cách copy/negate ninjutsu và thứ tự phản ứng — UNKNOWN.
- Type 30/34/35/38/41/42: thời gian hiệu lực và ảnh hưởng lên các lượt sau — UNKNOWN.
- `effect[4]`, `cycle`, `passive`, `position` (ngoài hiển thị) — ngữ nghĩa chiến đấu UNKNOWN; `cycle` của skill trực tiếp đều là 0.
- `heroStyleBaseOn` (`isDefendBeforeAttack` `0x52bdd4`) — chỉ biết đọc bộ ba và trả giá trị khác 0; hiệu ứng chiến đấu UNKNOWN.
- `toughMax`, `toughGrowth` ngoài công thức `tough` đã xác minh — UNKNOWN.

## Bond `skill0`

- condType 3,4,5,7,8 — UNKNOWN.
- Ý nghĩa từng slot bonus và cách lan truyền đội (self/team/extra) — INFERRED/UNKNOWN.
- Offset chính xác `+0xe0/+0xe8` trong `NJHero` và thứ tự cộng với gear/rebirth/Potential — INFERRED/UNKNOWN.
- `skill0` có được cộng trực tiếp vào chỉ số hiển thị hay chỉ trong trận — chưa xác minh đầy đủ.

## updatedSkills / skillStep / randomSkill

- Ý nghĩa weight (trọng số chọn hay xác suất có điều kiện), chuẩn hóa theo form hay theo nhóm, và thuật toán chọn — UNKNOWN.
- Quan hệ giữa `updatedSkills`, `skillStep.refreshchance`, `randomSkill.starStepAddSkillProbability` — UNKNOWN.
- `skillStep` mở ở level 30/star 6; `refreshcost=500`, `stepcost=[500k,1M,1.5M,2M]` là VERIFIED_DATA nhưng luồng sử dụng — UNKNOWN.
- `skillYCut`/`skillYraise` `k1..k4` — UNKNOWN.

## Server/replay

- Định dạng nhị phân đầy đủ của `process`; ý nghĩa từng bản ghi; `heros_skill_Times`, `attacker_status`, `defender_status`, `groupBuffJson`, `cardListJson` — UNKNOWN (chỉ biết tên trường client đọc).
- Công thức server, thứ tự xử lý, RNG server — UNKNOWN.

## Dữ liệu bản địa hóa

- Skill 25707 EN vs VN/ID lệch type/anime/position — chưa rõ bên nào đúng.
- Các mẫu lỗi VN/ID nêu trong `VIETNAMESE_LOCALIZATION_REPORT.md` — cần xác nhận với bản phát hành.

## Không nằm trong phạm vi

- Không mở khóa thẻ, không sửa APK, không gửi request server, không trộn APK A/B.
