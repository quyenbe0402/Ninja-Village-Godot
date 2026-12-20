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

# SKILL_EXECUTION_ORDER

## Kết luận

**Thứ tự thực thi kỹ năng trong chiến đấu: UNKNOWN.** Không có hàm mô phỏng trận đấu trong các nhánh client C 8.1 đã phân tích; client nhận `process`/`heros_skill_Times` từ server và phát lại. Không có bằng chứng để xếp thứ tự ưu tiên, cooldown, stack hoặc duration.

## Bằng chứng liên quan

- `ReturnWarsProcessData::returnWarsProcessDataSuccess` `0x780114` đọc gói server, gọi `getWarsProcessData` `0x76d0b4`; các trường gồm `process`, `heros_skill_Times`, `attacker_status`, `defender_status`.
- `NinjaWarsProcessLayer::skillFightState` `0x75e844` là trạng thái UI; `attackerFight`/`defenderFight`/`afterFight`/`showAfterSkills`/`showSkillTimes` là các bước phát lại, không tính công thức.
- `ScreenSkillIntroduce::getSkill` `0x858804` chỉ dùng để dựng mô tả, không thực thi.

## Thứ tự chính sách chỉ dùng cho EXPERIMENTAL

`reaction` → `during_battle` → `passive` → `on_death` → `on_victory` → `after_battle`

Thứ tự này là **chính sách của engine remake**, không phải quy tắc đã phục hồi. Trong `SkillEngine.executeSkill`, mỗi lần gọi chỉ xử lý một skill; `TriggerSystem.order(types)` sắp xếp theo chính sách trên rồi theo type tăng dần. Không có cơ chế tự động chạy nhiều vòng/lượt.

## Phân loại trigger theo mô tả (INFERRED)

| Trigger | Types |
|---|---|
| `during_battle` | 0, 1, 2, 3, 4, 5, 7, 13, 14, 19, 20, 22, 31, 33, 34, 35, 37, 38, 41 |
| `on_death` | 10, 30 |
| `passive` | 15, 42 |
| `reaction` | 16 |
| `on_victory` | 21 |
| `after_battle` | 32 |

## Ghi log

`BattleEventLog` gán `seq` tăng dần 1,2,3... cho từng sự kiện (`skill.unsupported`, `skill.experimental.start`, `skill.experimental.roll`, `skill.experimental.roll_fail`, `skill.experimental.action`, `skill.experimental.action_skip`, `buff.apply`, `buff.remove`, `server.replay.record`). Trong STRICT, mọi lần gọi skill chiến đấu đều ghi 1 sự kiện `skill.unsupported` với đầy đủ `x,y,z,cycle,passive,position,effect`.
