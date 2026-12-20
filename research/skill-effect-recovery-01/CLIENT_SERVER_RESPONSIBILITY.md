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

# CLIENT/SERVER RESPONSIBILITY

## 1. Client C 8.1 làm gì (VERIFIED_CODE/VERIFIED_DATA)

| Việc | Bằng chứng |
|---|---|
| Nạp bảng dữ liệu `.enc` (hero, skill, skill_desc, config...) | `data/decoded_*` từ staticEnc; `NJStatic` shared |
| Lấy mô tả skill, ánh xạ x/y/z, cắt thập phân | `ScreenSkillIntroduce::getSkill` `0x858804`, bảng nhảy `0xd97c88`, `getCardJsonByInt` `0x5299dc`, `getSkillMeta` `0x52b644` |
| Tính ATK/DEF/tough theo cấp + rebirth để hiển thị | `getHeroStaticAttackAndDefenseByLevel` `0x52a7b0`, `tough` `0x52accc` |
| Hiển thị bond `skill0`, tô màu active | `performHeroSkillOnSquad` `0x50aa50`, `is*SkillActivated` `0x50da94`/`0x50dc58`/`0x50ec68`/`0x50c9ec`, `ThingSkillDescribe::init` `0x86bbd8` |
| Nhận gói trận đấu, đọc replay | `returnWarsProcessDataSuccess` `0x780114`, `getWarsProcessData` `0x76d0b4` |
| Phát lại trận đấu/animation/UI | `playWars` `0x77acd0`, `NinjaWarsProcessLayer::skillFightState` `0x75e844`, `attackerFight` `0x75f148`, `defenderFight` `0x75ef00`, `attackerAfterFight` `0x7579a4`, `defenderAfterFight` `0x7577f8`, `showAfterSkills` `0x757b38`, `showSkillTimes` `0x73b580` |
| Đọc cờ buff nhóm từ server | `checkWriteGroupBuff` `0x77f6bc` đọc `groupBuffJson` |

## 2. Server phụ trách (suy ra, chưa xác minh vì không gửi request)

- Mô phỏng trận đấu, quyết định kích hoạt skill, RNG, thứ tự, stack, duration, cooldown, sát thương/BP, hồi sinh, miễn nhiễm, phản đòn.
- Gửi gói replay; các trường client đọc: `user_energy`, `user_stamina`, `user_is_win`, `result`, `attacker_status`, `defender_status`, `process`, `heros_skill_Times`, và dữ liệu liên quan `groupBuffJson`, `cardListJson`, `card_index`.
- `ReturnWarsProcessData::getProcessUseful` `0x77ce90`, `setNextHeroBuffStatusForSelf` `0x77dae8`, `setNextHeroBuffStatusForEnemy` `0x77dc8c`, `getOneBuffStatus` `0x77e1cc`, `setOneBuffStatus` `0x77e2c4` là các hàm xử lý/ghi nhớ trạng thái buff phía client cho hiển thị, không phải công thức mô phỏng.

## 3. Phân loại phụ thuộc server

- **498/498 skill trực tiếp**: hiệu ứng chiến đấu phụ thuộc server/replay; client không tính.
- **5,979 bản ghi skill còn lại** trong `skill.enc`: không thuộc tập trực tiếp; không có kế hoạch thực thi, trả `UNSUPPORTED`.
- Dữ liệu tĩnh (bảng skill, mô tả, chỉ số cơ bản, chi phí tiến hóa, bond metadata, updatedSkills) là client-side load được và đã xuất sang `SKILL_DATABASE_C81.json`.

## 4. Giới hạn

Không thực hiện request server theo yêu cầu read-only; vì vậy định dạng nhị phân đầy đủ của `process`, ý nghĩa từng byte và quy tắc server là `UNKNOWN`. Engine chỉ ingest replay record như dữ liệu mờ (`SERVER_REPLAY_DATA_ONLY`) hoặc báo thiếu trường (`INCOMPLETE_SERVER_REPLAY`).
