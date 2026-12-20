# Báo cáo mô phỏng chiến đấu nhiều lượt (EXPERIMENTAL)

Ngày: 2026-12-19. Phạm vi: `engine/battle_sim.mjs` và các thay đổi trạng thái trong `engine/skill_engine.mjs`, `engine/buffs.mjs`. Chỉ chạy trong `EXPERIMENTAL`; `STRICT` là mặc định và từ chối toàn bộ mô phỏng.

## 1. Nguyên tắc và giới hạn

- Không có công thức hiệu ứng kỹ năng gốc nào được xác minh từ client C 8.1. Mọi luật nhiều lượt dưới đây là `EXPERIMENTAL_ONLY` (chính sách của bản remake), không phải `VERIFIED_CODE` hay `VERIFIED_GAMEPLAY`.
- Cùng trạng thái ban đầu và cùng seed phải cho cùng kết quả. RNG là LCG tất định của bản remake, không phải RNG gốc (UNKNOWN).
- Mô phỏng chạy theo vòng, có log bất biến (`structuredClone` khi ghi), lưu RNG, đầu vào, sự kiện từng bước, trạng thái cuối và bảng trigger.
- Mọi hành động/bị động đều phân biệt: `attempted`, `triggered`, `applied`/`didApply`, `blocked`, `skipped`, `unsupported`. Sự kiện `skill.action.result` mang các cờ này; bộ đếm `summary` tách `actionsAttempted`, `actionsTriggered`, `actionsApplied`, `actionsBlocked`, `actionsSkipped`, `actionsUnsupported`.

## 2. Vòng đời trạng thái đã định nghĩa (EXPERIMENTAL)

| Trạng thái / hiệu ứng | Nguồn | Thời điểm áp dụng | Tác động lên lượt sau | Hết hạn / tiêu thụ | Phân loại gốc |
|---|---|---|---|---|---|
| `seal` | type 38, 41 | Khi action `flag` được áp dụng | Chặn kích hoạt `during_battle` trước RNG | 2 tick cuối vòng; ghi đè khi áp lại | UNKNOWN |
| `silence` | type 34 | Khi action `flag` được áp dụng | Chặn kích hoạt `during_battle` trước RNG | 2 tick cuối vòng | UNKNOWN |
| `ninjutsuDisabled` | type 30 (on_death) | Khi trigger on_death chạy | Chặn kích hoạt `during_battle` | Bền đến hết trận (mảng theo target) | UNKNOWN |
| `ninjutsuNegated` | type 16 (reaction) | Khi phản ứng với đòn kỹ năng địch | Chặn kích hoạt `during_battle` | 2 tick cuối vòng hoặc bị tiêu thụ khi chặn một lần | UNKNOWN |
| `berserk` + `immuneNinjutsu` | type 42 | Khi Sasuke commem chết và Naruto hợp lệ còn sống | Miễn nhiễm hiệu ứng địch (subPct, set giảm, flag địch) | Bền đến hết trận | UNKNOWN |
| `copiedNinjutsu` | type 15 (passive) | Khi địch vừa kích hoạt kỹ năng | Chủ sở hữu dùng kỹ năng copy ở hành động kế | Tiêu thụ khi dùng; lưu `skillId` | UNKNOWN |
| `poison` | type 31 | Khi action `flag` trúng mục tiêu | Tăng `count`; chặn `revivePct`; không mô phỏng sát thương theo lượt | Bền trong trận theo chính sách hiện tại | UNKNOWN |
| `counter` | Đầu vào trạng thái mô phỏng | Có sẵn trên unit | Chặn một hiệu ứng địch rồi bị xóa | Tiêu thụ sau lần chặn đầu | UNKNOWN |
| `nextTurnDebtPct` | type 5 | Lưu sau khi tăng BP hiện tại | Đầu vòng kế: trừ `pct%` BP hiện tại rồi xóa | Áp dụng một lần | UNKNOWN |
| `revivedAfterVictory` | type 21 | Trong trigger `on_victory` | Đặt `alive=true` trước khi cộng BP | Tức thời trong trigger | UNKNOWN |
| Hồi sinh `revivePct` | type 19, 20 | Khi action trúng đồng minh đã chết | Đặt `alive=true`, BP = `%` BP ban đầu; ghi `unit.revive` | Tức thời | UNKNOWN |
| Chết do BP ≤ 0 | Mọi `addPct/subPct/set` | Sau action, đồng bộ `power=0`, `alive=false` | Thu vào hàng đợi death trigger một lần | Tức thời, ghi `unit.death` | UNKNOWN |

Thứ tự ưu tiên pha trong mô phỏng: `reaction` → `during_battle` → `passive` → `on_death` → `on_victory` → `after_battle`. Thứ tự này là chính sách thử nghiệm; thứ tự gốc của server/client là UNKNOWN.

## 3. Trình tự một vòng

1. Ghi `round.start`; áp dụng `nextTurnDebtPct` (nếu có); thu death trigger còn tồn; xử lý hàng đợi trigger.
2. Lấy hành động theo lịch (`schedule`) hoặc tự chọn kỹ năng chưa dùng (`autoSkillIndex`) cho từng bên.
3. Với mỗi hành động: bỏ qua nếu thiếu actor; kiểm tra phase; kiểm tra trạng thái chặn trước khi gọi engine/RNG; thực thi; thu death; cập nhật thắng/thua; xử lý trigger mới.
4. Cuối vòng: tick mọi trạng thái có thời hạn (`buff.tick`, hết hạn → `buff.expire`); ghi `round.end`.
5. Sau vòng lặp: nếu có bên thắng, chạy `on_victory` rồi `after_battle` cho bên thắng; ghi `battle.end`.

Kết quả tổng: `allies_win`, `enemies_win`, `draw`, `max_rounds` hoặc `unsupported` (STRICT). Không có kết quả nào được đánh dấu là hành vi gốc.

## 4. Chống lặp và chống trùng

- Khóa trigger gồm `sourceSeq:phase:skillId:unitId`; cùng khóa bị bỏ qua và ghi `duplicateTriggersSkipped`.
- Phản ứng/bị động không tự kích hoạt lại phản ứng/bị động khác trong cùng sự kiện (`isTrigger`).
- Giới hạn độ sâu trigger `maxTriggerDepth=4`, giới hạn hàng đợi 256; vượt giới hạn ghi `trigger.depth_exceeded` hoặc từ chối an toàn.
- `STRICT` trả `UNSUPPORTED` trước khi tạo trạng thái, không tiêu RNG, không sửa đầu vào (`mutated=false`).

## 5. Kiểm thử

`tests/phase02_multiturn.test.mjs` gồm 18 test, tất cả đạt (`logs/phase02_multiturn.txt`):

- SIM-01: cô lập STRICT, không sửa state, không tiêu RNG.
- SIM-02: cùng seed cho kết quả giống nhau; khác seed khác RNG.
- SIM-03: phân biệt kích hoạt thành công và trượt roll.
- SIM-04: thiếu actor/mục tiêu bị bỏ qua trước RNG, không đổi state.
- SIM-05: sai phase không chạy, không tiêu RNG.
- SIM-06/07: silence và seal chặn 2 lượt rồi hết hạn; BP/trạng thái đồng bộ.
- SIM-08: poison cộng dồn và chặn hồi sinh.
- SIM-09: death trigger type 30/type 10 và hồi sinh thường.
- SIM-10: type 42 chỉ kích hoạt cho Naruto được đánh dấu; Tsunade 10106 không kích hoạt; miễn nhiễm chặn hiệu ứng địch.
- SIM-11: nhiều hiệu ứng cùng lúc (type 41 tăng đồng minh + seal mục tiêu).
- SIM-12: next-turn debt trừ đúng một lần rồi xóa.
- SIM-13: log lịch sử bất biến; snapshot buff.tick/buff.expire đúng.
- SIM-14: BP 0 luôn `alive=false`; death event đồng bộ.
- SIM-15: on_victory và after_battle chạy đúng một lần.
- SIM-16: copy ninjutsu được lưu và tiêu thụ ở hành động sau.
- SIM-17: counter tiêu thụ một lần; immunity chặn hiệu ứng địch.
- SIM-18: phản ứng không đệ quy/không trùng; kỹ năng ngoài direct bị từ chối.

Log trận mẫu: `reports/sample_battle_logs.json`. So sánh trước/sau: `reports/before_after_comparisons.json`.

## 6. Giả định còn mở

Thời hạn gốc, thứ tự trigger gốc, stacking, cơ chế poison theo lượt, sát thương counter, quy tắc copy/negate, miễn nhiễm, thứ tự mục tiêu, RNG và làm tròn chiến đấu đều UNKNOWN. Không nâng bất kỳ mục nào lên `VERIFIED_CODE` hoặc `VERIFIED_GAMEPLAY`.
