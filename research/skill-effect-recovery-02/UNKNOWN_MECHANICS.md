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

# UNKNOWN_MECHANICS — bổ sung Phase 02

Phần dưới đây bổ sung cho các mục Phase 01 ở trên; không thay thế hoặc xóa mục cũ. Mọi cơ chế mô phỏng mới đều là `EXPERIMENTAL_ONLY`, không phải `VERIFIED_CODE` hay `VERIFIED_GAMEPLAY`.

## Vòng đời trạng thái và nhiều lượt
- Thời hạn gốc của `seal`, `silence`, `ninjutsuNegated`, `ninjutsuDisabled`, `berserk`, `immuneNinjutsu`, `copiedNinjutsu` — UNKNOWN. Chính sách mô phỏng dùng 2 tick cuối vòng cho seal/silence/ninjutsuNegated; bền đến hết trận cho các trạng thái còn lại.
- Stack/refresh/xóa trạng thái, thứ tự tick cuối vòng, thứ tự ưu tiên khi nhiều trạng thái cùng tồn tại — UNKNOWN.
- Poison có gây sát thương theo lượt, giảm BP hay chỉ chặn hồi sinh — UNKNOWN; mô phỏng chỉ mô hình hóa cộng dồn và chặn hồi sinh.
- Counter: nguồn gốc, số lần chặn, phản đòn, tương tác với miễn nhiễm — UNKNOWN; mô phỏng chỉ có trạng thái đầu vào thử nghiệm chặn một hiệu ứng địch.
- Copy/negate Ninjutsu: thời điểm, phạm vi, kỹ năng nào được copy/negate, thứ tự phản ứng, tiêu thụ — UNKNOWN.
- Type 42: danh sách biến thể Naruto/Sasuke hợp lệ ngoài `isNaruto === true`/`isCommemSusanooSasuke` — UNKNOWN; chưa mở rộng sang biến thể khác.
- Next-turn debt: thời điểm trừ, làm tròn, tương tác buff/giảm BP, áp dụng một lần hay nhiều lần — UNKNOWN.
- Đồng bộ chết/hồi sinh: thứ tự chọn đồng minh chết, xử lý nhiều trigger cùng lúc, giới hạn hàng đợi và độ sâu trigger gốc — UNKNOWN.
- Kết quả thắng/thua khi cả hai bên cùng chết hoặc BP về 0 cùng lúc — UNKNOWN; mô phỏng quy ước `draw`.

## Loại 13
- Công thức giảm BP địch dùng `y` (MODEL A) hay `z` (MODEL B) — UNKNOWN. Cả 63 ID có `y>0`, `z=0`; client chỉ hiển thị `x,y,y`. Không chọn mô hình nào là công thức gốc.
- Nguyên nhân `z=0` và đơn vị/làm tròn của phần giảm BP — UNKNOWN.

## Trigger và RNG
- Thứ tự ưu tiên trigger gốc của server/client C 8.1, thứ tự giữa nhiều kỹ năng cùng pha, thứ tự chọn mục tiêu — UNKNOWN.
- RNG gốc (thuật toán, seed, phân bố, draw, phần trăm thập phân) — UNKNOWN; RNG hiện tại là LCG của bản remake.
- Làm tròn trong chiến đấu (floor/truncate từng bước) — UNKNOWN; chỉ có làm tròn hiển thị là VERIFIED_CODE.

## Bằng chứng gameplay
- Không có trận chơi C 8.1 trực tiếp; video/replay cục bộ thuộc phiên bản/nền tảng khác hoặc được chọn thủ công. Không dùng chúng để nâng bất kỳ công thức nào lên VERIFIED_GAMEPLAY.
- Định dạng đầy đủ của replay/process server, công thức server, thứ tự xử lý server — UNKNOWN.

# UNKNOWN_MECHANICS — bổ sung Phase 02.1

Các mục dưới đây bổ sung cho Phase 01/02; không xóa nội dung cũ. Mọi chính sách mới vẫn là `EXPERIMENTAL_ONLY`, không phải `VERIFIED_CODE`/`VERIFIED_GAMEPLAY`.

## Định danh đơn vị
- Cách server C 8.1 cấp định danh người tham chiến và xử lý nhiều bản sao cùng nhân vật trong một trận — UNKNOWN. Quy ước `heroId`/`instanceId`/`side`/`rootId` và hậu tố `#2`, `#3` chỉ là chính sách mô phỏng remake.
- Thứ tự server chọn actor khi trùng tên/ID hoặc nhiều bản sao cùng nhân vật — UNKNOWN.
- Phạm vi nhận diện dòng gốc `rootId` cho điều kiện trùng nhân vật (loại 4) và biến thể tiến hóa — UNKNOWN.

## Thứ tự tiêu thụ trạng thái
- Thời điểm gốc kiểm tra `seal`/`silence`/`ninjutsuDisabled`/`ninjutsuNegated` so với kiểm tra phase, mục tiêu, điều kiện và RNG — UNKNOWN. Thứ tự 11 bước hiện tại là chính sách thử nghiệm.
- Việc `copiedNinjutsu` có bị giữ lại khi roll thất bại, thiếu mục tiêu hay bị chặn bởi `seal`/`silence` hay không — UNKNOWN; mô phỏng hiện giữ lại và chỉ tiêu thụ khi kỹ năng copy thực sự thực thi.
- Hành vi gốc khi kỹ năng không hỗ trợ / không nằm trong direct collection — UNKNOWN; mô phỏng từ chối trước mọi thay đổi trạng thái/RNG.
- Việc `ninjutsuNegated` bị tiêu thụ bởi lượt hợp lệ bị chặn hay có thời hạn riêng — UNKNOWN.

## Bất biến stress chưa chứng minh hành vi gốc
- Việc mô phỏng giữ được 9 nhóm bất biến nội bộ qua 10.000 kịch bản không chứng minh các công thức, thời hạn, thứ tự trigger hay RNG của C 8.1.
- Các trường hợp biên chưa có bằng chứng gốc: nhiều bản sao cùng chết/hồi sinh cùng lúc, counter/passive dây chuyền giữa bản sao trùng định danh, thứ tự áp dụng nhiều debuff chồng lấp, giới hạn vòng tối đa của server.
- Quy tắc chọn mục tiêu hồi sinh khi nhiều đồng minh chết (loại 19/20) và mục tiêu Naruto hợp lệ (loại 42) — UNKNOWN.
- Bất kỳ nâng cấp nào lên `VERIFIED_GAMEPLAY`/`VERIFIED_CODE` vẫn cần trận C 8.1 thật hoặc mã/bằng chứng độc lập; hiện 0/26 loại, 0/498 kỹ năng được xác minh gốc.
