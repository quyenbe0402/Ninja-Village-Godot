# Independent Review Findings — SKILL_EFFECT_RECOVERY_02.1

Ngày: 2026-12-19. Gói được review: `SKILL_EFFECT_RECOVERY_02-review.zip`, SHA-256 `cbbf23513b7348f9d2957e67c870e32c9a59358da1b98ec01586ccb1b38b854a`.
Kết luận review: **REWORK REQUIRED**. Toàn bộ hoạt động offline; không sửa APK, save, dữ liệu nguồn hay Godot; không gọi server.

## 1. Bảng phát hiện và trạng thái xử lý

| # | Phát hiện review | Tái hiện | Nguyên nhân gốc | Sửa trong 02.1 | Test |
|---|---|---|---|---|---|
| 1 | Coverage nhiều lượt báo 498/498 gây hiểu nhầm: 453 kỹ năng chỉ 1 vòng, 45 kỹ năng 2 vòng; `trigger.start` được tính như áp dụng hiệu ứng | `scripts/phase02_audit.mjs` cũ: `multiTurnTested = sawTrigger \|\| sawResult \|\| sawAppliedAction`; `multiTurnApplied` có nhánh chỉ dựa vào `trigger.start`; scenario `maxRounds` mặc định 1 | Định nghĩa coverage gộp "đã chạy" với "đã áp dụng"; kịch bản một vòng | Tách định nghĩa; scenario 3 vòng cho hiệu ứng bền, 2 vòng cho trigger kết thúc trận; yêu cầu `skill.action.result` thật; xuất `MULTI_TURN_COVERAGE_CORRECTED.json` | COVER-01, audit 498/498 |
| 2 | Trùng `id` đơn vị: hai đồng minh `id: x`, power 1000, skill 21031; địch `id: e`; RNG [0,0]; một vòng tự động | Tái hiện đúng: đồng minh đầu lên 2560, đồng minh hai 1000; kết quả action ghi `unitId: x` hai lần | Actor/target/death/trigger/log đều định danh bằng `id`; hai đơn vị trùng `id` bị gộp | Thêm `heroId`, `instanceId`, `side`, `rootId`; `instanceId` duy nhất; từ chối `instanceId` trùng tường minh và tham chiếu schedule mơ hồ; dùng `instanceId` cho actor/target/chết/trigger/log | ID-01..ID-04 |
| 3a | `copiedNinjutsu` bị tiêu thụ trước khi kiểm tra `seal` | Tái hiện: `copied_skill.use` và `buff.remove copiedNinjutsu` xuất hiện dù kết quả `blocked by seal` | `_pickSkill` xóa trạng thái trước bước kiểm tra trạng thái chặn | Chọn kỹ năng không mutate; chỉ tiêu thụ `copiedNinjutsu` khi kỹ năng copy thực sự thực thi (`triggered === true`); giữ khi bị chặn/bỏ qua/không hỗ trợ | STATUS-01, STATUS-04 |
| 3b | ID không hỗ trợ 21174 tiêu thụ `ninjutsuNegated` trước khi xác thực eligibility | Tái hiện: `buff.remove ninjutsuNegated` rồi `blocked` cho 21174 | Simulator kiểm tra trạng thái chặn trước khi tra cứu/kiểm tra registry | Thứ tự xử lý mới: actor → skill chuẩn → eligibility → phase → trạng thái actor → trạng thái chặn → mục tiêu → điều kiện → RNG → commit → log; skill không hỗ trợ không đổi trạng thái/RNG/state | STATUS-02, STATUS-03, STATUS-05 |
| 4 | Thiếu stress test diện rộng | Chạy 10.000 seed tất định | Chưa có harness kiểm tra bất biến | Thêm `scripts/phase02_1_stress.mjs`; 10.000 kịch bản/seed, kiểm tra 9 nhóm bất biến; lưu seed lỗi và ca thu gọn | STRESS-01, `STRESS_TEST_RESULTS.json`, `FAILED_SEEDS.json` |
| 5 | (Do stress phát hiện) kỹ năng revive/Naruto thiếu mục tiêu vẫn chạy RNG và có thể tiêu thụ `copiedNinjutsu` | Seed thất bại đầu tiên (trước sửa): seed 1631, 367, 1578... | Chỉ kiểm tra thiếu mục tiêu địch, chưa kiểm tra `one_dead_ally`, `all_dead_allies`, `ally_naruto` | Thêm `_missingRequiredTarget` trong `SkillEngine`; thiếu mục tiêu bỏ qua trước điều kiện/RNG, giữ `copiedNinjutsu` | STATUS-04, stress 10.000/10.000 |

## 2. Bằng chứng tái hiện

Các kịch bản tái hiện và log kết quả sau sửa nằm tại `reports/PHASE_02_1_REPRODUCTIONS.json` (sinh bởi `scripts/phase02_1_reproduce.mjs`).

- **Defect 2:** sau sửa, hai đồng minh cùng đạt 1600; `unitId` là `x` và `x#2`; mỗi đơn vị hành động đúng một lần.
- **Defect 3a:** vòng 1 và 2 `blocked` bởi `seal`, `copiedNinjutsu` còn nguyên; vòng 3 mới có `copied_skill.use` và tiêu thụ.
- **Defect 3b:** 21174 trả `unsupported` (`outside direct collection`), `ninjutsuNegated` còn nguyên, `rngLog` rỗng.

## 3. Ghi chú về tính trung thực của coverage

- `trigger.start` không còn được dùng để tính `tested`, `applied` hay `effectSuccessfullyApplied`.
- 498/498 kỹ năng trực tiếp có `skill.action.result` thật trong kịch bản nhiều vòng (≥2 vòng); 466/498 hoàn tất ≥3 vòng; 32 kỹ năng kết thúc trận (loại 21, 32) hoàn tất 2 vòng và có ngoại lệ `battle_ending_trigger` ghi rõ.
- Tương tác xuyên vòng chỉ được tính khi có bằng chứng sự kiện rõ ràng (99/498 kỹ năng, thuộc 11 loại); 399 kỹ năng còn lại ghi ngoại lệ `no_cross_round_state_interaction`, không phóng đại.
- 0/26 loại và 0/498 kỹ năng được thăng cấp lên hành vi gốc xác minh. Tất cả vẫn `EXPERIMENTAL_ONLY`; `STRICT` vẫn là mặc định và từ chối toàn bộ 6.477 bản ghi.

## 4. Kết quả kiểm thử xác nhận

- Bộ Phase 02 cũ: 69/69 PASS (giữ nguyên, không nới lỏng assertion).
- Bộ Phase 02.1 thêm 11 test: tổng **80/80 PASS**.
- Hồi quy Phase 03.1: core 42/42, app 4/4, hardening 273/273 — **319/319 PASS**.
- Stress: **10.000/10.000 kịch bản đạt**, 0 seed lỗi (`STRESS_TEST_RESULTS.json`, `FAILED_SEEDS.json`).
