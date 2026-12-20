# REVIEW_FIXES — Phase 02.2

Đối chiếu từng mục reviewer yêu cầu. Tất cả thay đổi nằm trong mô phỏng `EXPERIMENTAL_ONLY`; không có công thức gốc nào được xác minh.

## P0 — Instance ID collisions

**Lỗi trước:** ID ngầm sinh ngay khi quét đơn vị, nên ID tường minh xuất hiện sau (hoặc ở phe kia) có thể trùng. Ca review `[{id:'x'}, {heroId:'y', instanceId:'x'}]` cho cả hai `instanceId = x`.

**Sửa:**
- `reserveExplicitIds()` quét và kiểm tra toàn bộ `instanceId` tường minh của cả hai phe trước khi tạo bất kỳ ID ngầm nào.
- `usedIds` được nạp sẵn ID tường minh của cả hai phe; `makeUniqueInstanceId()` chỉ cấp ID còn trống.
- Trùng ID tường minh bị từ chối với `ambiguous duplicate instanceId`.

**Kiểm chứng:** `HARD-01`; `reports/PHASE_02_2_REPRODUCTIONS.json` mục `P0-INSTANCE-ID-COLLISION` (nhận scenario, `instanceIds` cuối là `x#2`, `x`); stress có 1.670 ca trộn ID và 1.669 ca đặt trước ID khác phe.

## P0 — Duplicate scheduled actions

**Lỗi trước:** hai mục lịch giống nhau cho cùng đơn vị/vòng đều được thi hành.

**Sửa:**
- `validateSchedule()` kiểm tra toàn bộ lịch trước khi chạy.
- Từ chối `side` ngoài `allies`/`enemies`, `round` ngoài `1..maxRounds`, `unitId` không tồn tại/mơ hồ, `skillId` không nguyên dương.
- Từ chối mục trùng cho cùng `round + side + unitId` với `duplicate scheduled action`.
- Hành động thêm chủ ý phải có `extraAction: true` và `extraActionReason` không rỗng; tối đa 4 mục thêm/đơn vị/vòng. Log `skill.action.attempted` ghi rõ hai trường này.

**Kiểm chứng:** `HARD-02`; reproductions `P0-DUPLICATE-SCHEDULE` (bị từ chối) và `P0-INTENTIONAL-EXTRA-ACTION` (được nhận, chạy hai lần, log đánh dấu); stress 926 ca hành động thêm hợp lệ.

## P1 — Input validation

**Lỗi trước:** nhận power âm, đơn vị chết còn power dương, `maxRounds` 0/thập phân, side lịch sai; các lỗi này có thể đổi log/RNG/state trước khi phát hiện.

**Sửa:**
- Xác thực scenario, đơn vị, định danh, số, trạng thái, kỹ năng và lịch **trước** khi ghi log, tiêu thụ RNG hay tạo state trận.
- Chặn số không hữu hạn/âm/quá lớn; `alive:false` với power dương; `maxRounds` không nguyên hoặc ngoài `1..100`; `maxTriggerDepth` ngoài `0..16`; `nextTurnDebtPct` ngoài `0..100`; định danh rỗng/sai kiểu/quá dài; sai kiểu mảng/object.
- Giới hạn hữu hạn: 100 vòng, 32 đơn vị/phe, 2.000 mục lịch, 4 hành động thêm/đơn vị/vòng, độ sâu trigger 16, guard hàng đợi trigger.

**Kiểm chứng:** `HARD-03` (12 ca cộng constructor); reproductions `P1-*`; stress 40.000 scenario sai đều bị từ chối, 0 thay đổi log/RNG/input.

## P1 — Cross-round audit

**Lỗi trước:** `hasCrossRoundEvidence()` có thể trả `true` khi áp dụng trạng thái và hệ quả cùng một vòng; không kiểm tra target/nguồn/thứ tự.

**Sửa:** yêu cầu đồng thời:
- đúng `sourceSkillId` của kỹ năng;
- đúng `instanceId` mục tiêu;
- hệ quả sau áp dụng theo `seq`;
- vòng hệ quả **lớn hơn** vòng áp dụng;
- trạng thái còn hiệu lực tại thời điểm hệ quả;
- khẳng định trạng thái cuối khi áp dụng được (poison còn stack, `ninjutsuDisabled` còn hiệu lực, đơn vị hồi sinh còn sống ở vòng sau, việc gỡ copy/negate đúng nguồn).

Thêm nguồn gốc vào log: `unit.next_turn_debt` có `sourceSkillId`/`sourceRound`; `copied_skill.use` có `sourceSkillId`.

**Kiểm chứng:** `HARD-04` (cùng vòng, sai target, sai nguồn, sai thứ tự, vòng trước, thiếu tiêu thụ, thiếu trạng thái cuối đều `false`); `HARD-04B` (11 loại thật đều `true`); reproduction `P1-CROSS-ROUND-AUDIT`.

## Stress test improvements

| Yêu cầu | Cách đáp ứng |
|---|---|
| Trộn ID ngầm + tường minh | 1.670 scenario |
| Trùng ID khác phe | 1.664 scenario |
| Lịch trùng | Bị từ chối trước chạy; 40.000 ca sai gồm `duplicateScheduledAction` |
| Input sai | 23 loại lỗi, 40.000 ca |
| Đội hình lớn | Tới 12v12; 5.557 ca ≥8 đơn vị/phe |
| Chạy lại cùng engine | 10.000 ca; log lịch sử bất biến, không rò state |
| Uniqueness/state chính xác | Mỗi ca kiểm tra `instanceId` duy nhất, `heroId/side/rootId`, alive/power, tham chiếu sự kiện |

**Kết quả:** 10.000/10.000 đạt, 0 seed lỗi. `STRESS_TEST_RESULTS.json`, `FAILED_SEEDS.json`.

## Test cũ và thay đổi hợp đồng

- 80 test cũ vẫn đạt; thêm 6 test `tests/phase02_2_hardening.test.mjs` → **86/86 PASS**.
- Hai fixture cũ được cập nhật theo hợp đồng mới, không nới assertion:
  - `SIM-04`: tham chiếu lịch tới `ghost` nay là scenario sai, phải bị từ chối trước log/RNG; phần kiểm tra thiếu target (hợp lệ) vẫn giữ.
  - `SIM-08`: hai lần xếp poison và một lần seal trong cùng vòng nay khai báo `extraAction: true` + lý do, đúng cơ chế hành động thêm có chủ ý.

## Giới hạn

- Chưa chạy tích hợp Godot, chơi thật Android/UWP, server thật hay trận C 8.1 mới.
- 26/26 loại vẫn `EXPERIMENTAL_ONLY`; 0/498 công thức gốc được xác minh.
- Stress chỉ chứng minh bất biến nội bộ, không chứng minh luật gốc.
