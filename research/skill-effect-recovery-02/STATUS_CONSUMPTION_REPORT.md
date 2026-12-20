# Báo cáo thứ tự tiêu thụ trạng thái — Phase 02.1

Ngày: 2026-12-19. Phạm vi: `engine/battle_sim.mjs`, `engine/skill_engine.mjs`, `engine/buffs.mjs`. Mọi luật là chính sách mô phỏng `EXPERIMENTAL_ONLY`; hành vi gốc C 8.1 là `UNKNOWN`.

## 1. Thứ tự xử lý một hành động (chính sách thử nghiệm)

1. Phân giải định danh actor (`instanceId`, `side`, `heroId`, `rootId`).
2. Lấy dữ liệu kỹ năng chuẩn từ registry (không tin object do caller truyền).
3. Xác thực eligibility: chế độ, direct collection, loại có luật thử nghiệm.
4. Xác thực pha trigger.
5. Xác thực trạng thái actor (chết không kích hoạt kỹ năng `during_battle`; trigger `on_death`/`on_victory`/passive lifecycle được phép).
6. Đánh giá trạng thái chặn (`seal`, `silence`, `ninjutsuDisabled`, `ninjutsuNegated`) cho kỹ năng `during_battle`.
7. Xác thực mục tiêu bắt buộc (địch còn sống, đồng minh đã chết cho hồi sinh, Naruto được đánh dấu).
8. Đánh giá điều kiện kích hoạt.
9. Chạy RNG khi kỹ năng cần roll.
10. Ghi nhận thay đổi trạng thái/BP hợp lệ.
11. Ghi log sự kiện bất biến.

Skill không hỗ trợ hoặc bị chặn/bỏ qua trước bước thực thi không chạy RNG, không đổi trạng thái/BP và không tiêu thụ tài nguyên trạng thái.

## 2. Quy tắc cụ thể theo trạng thái

| Trạng thái | Khi nào tiêu thụ | Khi bị chặn/bỏ qua | Ghi chú |
|---|---|---|---|
| `seal` | Không tiêu thụ khi chặn; hết hạn theo tick cuối vòng | Giữ nguyên | Mặc định 2 tick (chính sách thử nghiệm) |
| `silence` | Không tiêu thụ khi chặn; hết hạn theo tick | Giữ nguyên | Mặc định 2 tick |
| `ninjutsuDisabled` | Không tiêu thụ; tồn tại hết trận trong mô phỏng | Giữ nguyên | Thời hạn gốc UNKNOWN |
| `ninjutsuNegated` | Bị tiêu thụ một lần khi một lượt `during_battle` hợp lệ bị chặn (sau eligibility/phase/actor/target-ban đầu) | Nếu kỹ năng không hỗ trợ, sai pha, thiếu mục tiêu: giữ nguyên | Mặc định 2 tick nếu không bị tiêu thụ |
| `copiedNinjutsu` | Chỉ khi kỹ năng copy thực sự thực thi (`triggered === true`) | Giữ nguyên khi bị `seal`/`silence`/`ninjutsuDisabled`/`ninjutsuNegated` chặn, sai pha, thiếu mục tiêu, roll thất bại, điều kiện không đạt, kỹ năng không hỗ trợ | Không còn bị xóa trong `_pickSkill` |
| `immuneNinjutsu` / `berserk` | Không tiêu thụ khi chặn hiệu ứng địch | Giữ nguyên | Tồn tại hết trận trong mô phỏng |
| `counter` | Tiêu thụ khi chặn một hiệu ứng địch | Nếu hiệu ứng không địch: giữ nguyên | Không tự kích hoạt đệ quy |
| `poison` | Không tiêu thụ; cộng dồn; chặn hồi sinh | Giữ nguyên | Sát thương theo lượt UNKNOWN |

## 3. Lỗi đã tái hiện và sửa

### 3.1 `copiedNinjutsu` bị tiêu thụ trước kiểm tra `seal`
- **Trước sửa:** `_pickSkill` gọi `buffs.remove(copiedNinjutsu)` rồi mới vào bước chặn; log có `copied_skill.use` dù kết quả `blocked by seal`.
- **Sau sửa:** `_pickSkill` chỉ chọn `skillId` và cờ `copied`; không mutate. Bước chặn chạy trước. `copied_skill.use` và `buff.remove copiedNinjutsu` chỉ xuất hiện khi `triggered === true`.
- **Test:** STATUS-01 — vòng 1, 2 bị `seal` chặn và giữ copy; vòng 3 hết seal mới dùng và tiêu thụ; power tăng đúng một lần.

### 3.2 Skill không hỗ trợ 21174 tiêu thụ `ninjutsuNegated`
- **Trước sửa:** simulator kiểm tra trạng thái chặn trước khi tra registry/eligibility, nên 21174 bị `blocked` và xóa `ninjutsuNegated`, dù lẽ ra `unsupported`.
- **Sau sửa:** 21174 trả `unsupported` (`outside direct collection`) trước bước chặn; không RNG, không đổi trạng thái/BP; không log `skill.experimental.start/roll/action`.
- **Test:** STATUS-02 (cả đường simulator và gọi trực tiếp engine), stress 10.000 seed.

### 3.3 Sai pha không được tiêu thụ trạng thái
- Ví dụ loại 30 (`on_death`) đặt lịch ở `during_battle`: trả `skipped` lý do `phase is not on_death` trước bước chặn; `ninjutsuNegated` còn nguyên, không RNG.
- **Test:** STATUS-03.

### 3.4 Roll thất bại / thiếu mục tiêu không tiêu thụ bản copy
- Copy loại 7 roll thất bại (`triggered: false`): `copiedNinjutsu` còn nguyên.
- Copy loại 20 khi không có đồng minh chết: `_missingRequiredTarget` trả `missing target` trước RNG; copy còn nguyên.
- **Test:** STATUS-04. Đây là lỗi do stress 10.000 seed phát hiện (seed 1631, 367, 1578... trước sửa) và đã sửa bằng bước xác thực mục tiêu bắt buộc trong engine.

### 3.5 Lượt hợp lệ bị chặn bởi `ninjutsuNegated` vẫn tiêu thụ đúng một lần
- Skill loại 0 hợp lệ khi có `ninjutsuNegated`: vòng 1 `blocked` bởi `ninjutsuNegated`, trạng thái bị xóa; vòng 2 `applied`, RNG chỉ được dùng ở vòng 2.
- **Test:** STATUS-05.

## 4. Sự kiện quan sát được

- `skill.action.attempted` và `skill.action.result` có `attempted`, `triggered`, `applied`, `executed`, `outcome`, `blockedBy`, `copied`, `roll`, `unitId`/`heroId`.
- `buff.remove` có `skillId`, `sourceSkillId`, `status`, `reason`; `buff.tick`/`buff.expire` có `sourceSkillId`.
- Ngoại lệ chính sách đã ghi trong `BattleSimulator.assumptions` và `STATUS_EFFECT_INTERACTION_MATRIX.json` (`processingOrder`, `orderingPolicy`).

## 5. Giới hạn / điều chưa xác minh

- Thời hạn, thứ tự ưu tiên, stack/refresh, quy tắc tiêu thụ copy/negate/counter/immunity gốc của server/client C 8.1 — `UNKNOWN`.
- Việc `copiedNinjutsu` bị giữ lại khi roll thất bại/thiếu mục tiêu là chính sách thử nghiệm; chưa có bằng chứng gameplay gốc.
- Không thay đổi STRICT: mọi lời gọi STRICT vẫn `UNSUPPORTED`, không RNG, không mutation.
