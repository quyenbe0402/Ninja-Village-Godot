# Báo cáo thứ tự ưu tiên trigger

Ngày: 2026-12-19. Thứ tự dưới đây là chính sách của mô phỏng `EXPERIMENTAL`; không phải thứ tự gốc đã xác minh của C 8.1.

## 1. Pha trigger theo loại (INFERRED từ mô tả)

| Pha | Loại |
|---|---|
| `reaction` | 16 |
| `during_battle` | 0, 1, 2, 3, 4, 5, 7, 13, 14, 19, 20, 22, 31, 33, 34, 35, 37, 38, 41 |
| `passive` | 15, 42 |
| `on_death` | 10, 30 |
| `on_victory` | 21 |
| `after_battle` | 32 |

`TriggerSystem` định nghĩa `TRIGGER_BY_TYPE` và `PHASE_ORDER = ['reaction', 'during_battle', 'passive', 'on_death', 'on_victory', 'after_battle']`. Đây là suy luận từ văn bản mô tả; không có mã chiến đấu C 8.1 xác nhận.

## 2. Thứ tự trong mô phỏng nhiều lượt

1. Đầu vòng: `round.start` → next-turn debt → thu death trigger → xử lý hàng đợi trigger hiện có.
2. Hành động theo thứ tự lịch/auto của từng bên; trong một hành động, các action của kế hoạch chạy theo thứ tự khai báo (ví dụ type 38: flag seal trước, subPct sau; type 41: tăng đồng minh trước, seal địch sau; type 42: berserk/immune trước, set BP địch sau).
3. Sau hành động: ghi nhận chết → nếu có trigger mới, đưa vào hàng đợi và xử lý theo độ sâu; kiểm tra kết thúc trận.
4. Cuối vòng: tick trạng thái có thời hạn theo thứ tự key trạng thái trên từng unit; hết hạn ghi `buff.expire`.
5. Sau khi trận kết thúc bởi thắng/thua: chạy `on_victory` của bên thắng trước, rồi `after_battle` của bên thắng.

Trong cùng đợt trigger, hàng đợi FIFO theo thứ tự enqueue; mỗi enqueue lưu `sourceSeq` (số thứ tự sự kiện nguồn), `phase`, `skillId`, `unitId`.

## 3. Chống trùng và đệ quy

- Khóa `sourceSeq:phase:skillId:unitId`: một nguồn sự kiện chỉ kích hoạt một kỹ năng một lần cho một unit; trùng bị ghi `duplicateTriggersSkipped`.
- `isTrigger=true` cho hành động do trigger sinh ra: không kích hoạt lại reaction/passive khác. Vì vậy hai bên cùng có type 16 không tạo vòng lặp vô hạn; test SIM-18 xác nhận chỉ một trigger.
- `maxTriggerDepth = 4`: quá độ sâu ghi `trigger.depth_exceeded` và dừng nhánh.
- Hàng đợi tối đa 256; vượt quá ghi `trigger.queue_overflow` và từ chối enqueue.

## 4. Chặn theo trạng thái trước RNG

- `seal`, `silence`, `ninjutsuDisabled`, `ninjutsuNegated` chỉ chặn hành động `during_battle`. Ghi `skill.action.result` với `outcome='blocked'`, `blockedBy`, `triggered=false`, `applied=false`.
- `ninjutsuNegated` bị tiêu thụ khi chặn; các trạng thái khác giữ nguyên đến khi hết hạn/bị xóa.
- Hành động sai phase bị từ chối (`phase mismatch`) trước khi thực thi/RNG.
- Trigger `on_death`, `on_victory`, `after_battle` vẫn được phép chạy dù actor đã chết hoặc trận đã kết thúc, để hoàn tất vòng đời.

## 5. Bằng chứng và mức tin cậy

- **VERIFIED_CODE (chỉ replay/định dạng):** Phase 01 APK A JS/replay cho thấy bảng opcode và cờ miễn nhiễm 40001/40003 trong replay A; không phải thứ tự sinh trigger của C 8.1.
- **INFERRED:** pha trigger theo mô tả kỹ năng.
- **EXPERIMENTAL_ONLY:** thứ tự thực thi, FIFO trigger, giới hạn độ sâu, tiêu thụ negate, thời hạn trạng thái.
- **UNKNOWN:** thứ tự ưu tiên gốc của server C 8.1, thứ tự giữa nhiều kỹ năng cùng pha, thứ tự mục tiêu, cách xử lý đồng thời death/victory/after-battle.
