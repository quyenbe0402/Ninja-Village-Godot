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

# SKILL EFFECT RECOVERY 01 — Báo cáo tổng hợp

## 1. Kết luận điều hành

- Đã xác nhận **26 loại kỹ năng trực tiếp** từ **498 skill ID trực tiếp** (`skill1|skill2` của các form `isColl==1`), tất cả hiện diện trong `skill.enc` (6,477 bản ghi). Đây là **VERIFIED_DATA**. Phần ánh xạ tham số hiển thị x/y/z là **VERIFIED_CODE** (`ScreenSkillIntroduce::getSkill` `0x858804`, bảng nhảy `0xd97c88`).
- **Có 0 skill thực thi được ở STRICT** trong chiến đấu: client C 8.1 không chứa công thức mô phỏng trận đánh; trận đánh do server gửi replay, client chỉ hiển thị/animation (`NinjaWarsProcessLayer`, `returnWarsProcessDataSuccess` `0x780114`). Vì vậy mọi yêu cầu chạy skill trong STRICT trả `UNSUPPORTED` và ghi đầy đủ tham số + bằng chứng.
- **498 skill trực tiếp có kế hoạch EXPERIMENTAL** suy ra từ mô tả (`skill_desc`), được gắn nhãn `EXPERIMENTAL_ONLY`/`INFERRED`; không được coi là công thức chính xác. Các loại ngoài 26 loại trực tiếp (5,979 bản ghi còn lại của `skill.enc`) không có kế hoạch thực thi và trả `UNSUPPORTED` ngay cả ở EXPERIMENTAL.
- Các công thức số học **xác minh được**: ATK/DEF theo cấp và hệ số rebirth cho ATK/DEF (`0x52a7b0`, `config.rebirth.rebirthBasisCoefficient = [1.5, 2, 2.5]`), toughness theo cấp không nhân rebirth (`0x52accc`), cộng bond `/100.0` (`0x50aa50`), và việc hiển thị cắt số thập phân thành int (`0x5299dc` + `%i`).
- **Không có bằng chứng** cho công thức chiến đấu của bất kỳ loại kỹ năng nào; các trường duration/cooldown/stack/priority/immunity/counter/RNG/rounding-combat vẫn là `UNKNOWN`.

## 2. Số đếm xác nhận

| Hạng mục | Giá trị | Nhãn |
|---|---:|---|
| Form thẻ (`isColl==1`) | **873** | VERIFIED_DATA |
| Thẻ gốc (`pid=="0"`) | **436** | VERIFIED_DATA |
| Form tiến hóa (không phải gốc) | **437** | VERIFIED_DATA |
| Bước tiến hóa (`updateId>0`, đích tồn tại trong 873 form) | **437** | VERIFIED_DATA |
| Skill trực tiếp duy nhất (`skill1|skill2`) | **498** | VERIFIED_DATA |
| Bản ghi `skill.enc` | **6,477** | VERIFIED_DATA |
| Mẫu `skill_desc` | **161** (EN/VN/ID) | VERIFIED_DATA |
| Mẫu `base_skill_desc` | **10** | VERIFIED_DATA |
| Loại kỹ năng trực tiếp | **26** | VERIFIED_DATA |
| Cặp `updatedSkills` | **17,456** | VERIFIED_DATA |
| ID skill duy nhất trong `updatedSkills` | **2,378** (tất cả có trong `skill.enc`) | VERIFIED_DATA |
| Skill trực tiếp có tham số thập phân | **77 ID / 125 trường** | VERIFIED_DATA |
| Tất cả skill có tham số thập phân | **1,122 ID / 1,487 trường** | VERIFIED_DATA |
| Entry `skill0` (bond) trên 873 form | **3,415** | VERIFIED_DATA |
| Bước tiến hóa 4★→5★ / 5★→6★ | **60** (200,000 + 30×47145) / **377** (500,000 + 15×47146) | VERIFIED_DATA |

Phân bố sao của 873 form: 1★: 5, 2★: 8, 3★: 46, 4★: 60, 5★: 377, 6★: 377.

## 3. Cơ chế đã phục hồi

### 3.1 Đã xác minh bằng mã/dữ liệu

1. **Khung dữ liệu skill** (`skill.enc`): `name, description, type, anime, level, position, passive, effect[4], x, y, z, cycle`. `cycle` của toàn bộ skill trực tiếp là 0; `effect[4]` phần lớn bằng 0, có giá trị khác 0 nhưng ngữ nghĩa `UNKNOWN`.
2. **Ánh xạ tham số hiển thị** cho 161 loại: bảng nhảy tại `0xd97c88`, 161 halfword có dấu, đích = `0x8589f4 + value*4`. Các nhánh:
   - `0x8589f4`: x,y
   - `0x858a90`: x
   - `0x858ad8`: x,y,y
   - `0x858b28`: x,y,z
   - `0x858b58`: x,y,z,y
   - `0x858bac`: y,z
   - `0x858bf8`: none
   - `0x858c3c`: x,z
   - `0x858c54`: y
   - `0x858a3c`: kết thúc/rỗng
3. **Số học chỉ số** (`NJStatic::getHeroStaticAttackAndDefenseByLevel` `0x52a7b0`): `floor(atk + atkGrowth*(level-1))`, `floor(def + defGrowth*(level-1))`; sau đó nếu `rebirth>0`, chỉ ATK/DEF được nhân với `config.rebirth.rebirthBasisCoefficient[rebirth-1]` rồi `floor`. Toughness (`0x52accc`): `floor(tough + toughGrowth*(level-1))`, **không** nhân hệ số rebirth. Giới hạn cấu hình: mở ở level 60, tối đa 3, hệ số `[1.5, 2, 2.5]`.
4. **Hiển thị tham số thập phân bị cắt**: `getCardJsonByInt` (`0x5299dc`) ép JSON real sang int (về 0) và `getSkill`/`getSkillMeta` in bằng `%i`. Vì vậy bảng mô tả hiển thị có thể mất phần thập phân; engine chiến đấu giữ nguyên giá trị gốc.
5. **Bond `skill0`**: cấu trúc `[slotLabel,[condType,args...],[b0,b1,b2,b3]]`; `ReturnBaseData::performHeroSkillOnSquad` (`0x50aa50`) duyệt vector bonus, chia mỗi giá trị cho `100.0` rồi cộng vào các trường `NJHero` offset `+0xe0/+0xe8`; các hàm `isArmedHeroSkillActivated` (`0x50da94`), `isTeamHeroSkillActivated` (`0x50dc58`/`0x50ec68`), `isHeroSkillActivated` (`0x50c9ec`) đọc `skill0` và rẽ nhánh theo `cond[0]` 0..9. Ngữ nghĩa chính xác từng loại điều kiện và từng offset chưa được xác nhận đầy đủ → điều kiện nhóm `INFERRED`, áp dụng bond trong STRICT bị chặn.
6. **Luồng trận đấu client**: `returnWarsProcessDataSuccess` (`0x780114`) đọc gói server, gọi `getWarsProcessData` (`0x76d0b4`) với các trường `user_energy, user_stamina, user_is_win, result, attacker_status, defender_status, process, heros_skill_Times, ...`; `playWars` (`0x77acd0`) mở `NinjaWarsProcessLayer`; các hàm `skillFightState` (`0x75e844`), `attackerFight` (`0x75f148`), `defenderFight` (`0x75ef00`), `afterFight`, `showAfterSkills`, `showSkillTimes`, `checkWriteGroupBuff` (`0x77f6bc`) là UI/replay. Không tìm thấy hàm nào tính công thức kỹ năng trận đấu.

### 3.2 Ma trận 26 loại (cơ chế chiến đấu là INFERRED)

| Type | Số skill trực tiếp | Nhánh hiển thị | Tham số hiển thị | Trigger (suy ra) | Target (suy ra) | Công thức hiệu ứng (suy ra) |
|---:|---:|---|---|---|---|---|
| 0 | 52 | `0x8589f4` | x, y | during_battle (INFERRED) | self (INFERRED) | chance x% to increase own BP by y% (INFERRED) |
| 1 | 27 | `0x8589f4` | x, y | during_battle (INFERRED) | self (INFERRED) | chance x% to increase own BP by y% of current enemy BP (INFERRED) |
| 2 | 48 | `0x8589f4` | x, y | during_battle (INFERRED) | self (INFERRED) | chance x% to increase own BP by y% of Weapon+Armor stat (INFERRED) |
| 3 | 3 | `0x8589f4` | x, y | during_battle (INFERRED) | self (INFERRED) | chance x% to increase own BP by y% of a dead ally BP (INFERRED) |
| 4 | 17 | `0x858c54` | y | during_battle (INFERRED) | self (INFERRED) | if enemy team has duplicate Ninja, increase own BP by y% (INFERRED) |
| 5 | 42 | `0x858b28` | x, y, z | during_battle (INFERRED) | self+enemy (INFERRED) | chance x% to increase own BP by y%; next turn reduce own BP by z% of remainder (INFERRED) |
| 7 | 75 | `0x8589f4` | x, y | during_battle (INFERRED) | current_enemy (INFERRED) | chance x% to decrease current enemy BP by y% (INFERRED) |
| 10 | 24 | `0x8589f4` | x, y | on_death (INFERRED) | current_enemy (INFERRED) | if this Ninja dies, chance x% to deal damage capped at y% of initial BP (INFERRED) |
| 13 | 63 | `0x858ad8` | x, y, y | during_battle (INFERRED) | self+current_enemy (INFERRED) | chance x% to increase own BP by y% and decrease current enemy BP by y% (INFERRED) |
| 14 | 29 | `0x8589f4` | x, y | during_battle (INFERRED) | self+current_enemy (INFERRED) | if enemy BP higher, chance x% to add y% of difference to self (INFERRED) |
| 15 | 3 | `0x858a90` | x | passive (INFERRED) | current_enemy (INFERRED) | chance x% to copy current enemy activated Ninjutsu (INFERRED) |
| 16 | 29 | `0x858a90` | x | reaction (INFERRED) | enemy_skill (INFERRED) | if current enemy activates Ninjutsu, chance x% to negate other Ninjutsus (INFERRED) |
| 19 | 6 | `0x8589f4` | x, y | during_battle (INFERRED) | all_dead_allies (INFERRED) | chance x% to revive all dead allies at y% initial BP; chance decreases with revive count (INFERRED) |
| 20 | 9 | `0x8589f4` | x, y | during_battle (INFERRED) | one_dead_ally (INFERRED) | chance x% to revive one dead ally at y% initial BP (INFERRED) |
| 21 | 31 | `0x8589f4` | x, y | on_victory (INFERRED) | self (INFERRED) | after winning, chance x% to recover self by y% initial BP (INFERRED) |
| 22 | 23 | `0x8589f4` | x, y | during_battle (INFERRED) | current_enemy (INFERRED) | chance x% to decrease current enemy BP by y% of Weapon+Armor stat (INFERRED) |
| 30 | 1 | `0x858bf8` | none | on_death (INFERRED) | enemy_team (INFERRED) | if this Ninja dies, enemy Ninja cannot activate Ninjutsu (INFERRED) |
| 31 | 1 | `0x858a90` | x | during_battle (INFERRED) | enemy (INFERRED) | chance x% to poison enemy; poisoned cannot be revived (INFERRED) |
| 32 | 1 | `0x858c54` | y | after_battle (INFERRED) | self (INFERRED) | heal by y% of damage dealt BP (display uses y; x=0) (INFERRED) |
| 33 | 4 | `0x8589f4` | x, y | during_battle (INFERRED) | current_enemy (INFERRED) | chance x% to reduce enemy BP to 1 or y% initial BP when enemy BP lower (INFERRED) |
| 34 | 5 | `0x858a90` | x | during_battle (INFERRED) | enemy (INFERRED) | chance x% to prevent enemy Ninja from using Ninjutsu (INFERRED) |
| 35 | 1 | `0x858a90` | x | during_battle (INFERRED) | current_enemy (INFERRED) | chance x% to reduce enemy BP to 1 (INFERRED) |
| 37 | 1 | `0x858c54` | y | during_battle (INFERRED) | self (INFERRED) | if current enemy is male, increase own BP by y% (display uses y; x=0) (INFERRED) |
| 38 | 1 | `0x858c3c` | x, z | during_battle (INFERRED) | current_enemy (INFERRED) | chance x% to seal enemy; if own BP higher, inflict z% of difference (display uses x,z; y=100 not displayed) (INFERRED) |
| 41 | 1 | `0x8589f4` | x, y | during_battle (INFERRED) | allies+enemies (INFERRED) | chance x% to increase ally BP by y% initial and seal enemy; if higher only seal (INFERRED) |
| 42 | 1 | `0x858a90` | x | passive (INFERRED) | ally_naruto (INFERRED) | if commemorative Susanoo Sasuke dies before Naruto, chance x% for Naruto berserk: immune Ninjutsu and reduce enemy BP to 1 (INFERRED) |

Ghi chú: cột Trigger/Target/Công thức chỉ là diễn giải văn bản `skill_desc`; xem `SKILL_TYPE_26_MATRIX.json` cho trạng thái từng trường và ví dụ.

### 3.3 Các phát hiện mới quan trọng

- **Lỗi hiển thị loại 13**: nhánh `0x858ad8` truyền `x,y,y`; placeholder `{@3}` (mức giảm BP địch, đáng lẽ là `z`) bị hiển thị bằng `y`. Công thức EXPERIMENTAL dùng `z` gốc, nên mô tả hiển thị có thể lệch với tham số thật.
- **Loại 38** dùng `x,z` (bỏ qua `y`; các skill trực tiếp có `y=100`), **loại 4/32/37** dùng `y`, **loại 30** không có tham số hiển thị, **loại 42** dùng `x`.
- **Không phải mọi số thập phân là xác suất**: 17,456 trọng số `updatedSkills` đều là số thập phân (18 giá trị từ `0.005` đến `0.5`), tổng theo từng form từ `0` đến `1.45` (trung bình `0.9213`), không chuẩn hóa thành 1. `skillStep.refreshchance` là bảng trọng số nguyên cho 14 chỉ số (0..12,14), tổng 100 mỗi bước; `randomSkill.starStepAddSkillProbability = [1, 1, 0.3]`, `starStepMax=2`. Liên hệ giữa các bảng này và `updatedSkills` là `UNKNOWN`.
- **Lệch ngôn ngữ skill 25707**: EN `type=21, anime=49A, position=0`; VN/ID `type=7, anime=75A, position=1` (x=50,y=36 giống nhau). Không trộn VN/ID vào phân tích cơ chế khi chưa xác nhận.
- **VN localization có lỗi mẫu**: 5 dòng lệch thứ tự placeholder (44,46,51,52,91), 4 dòng lệch tập chỉ số (44,46,52,91); mẫu 38 có `ORA％NGE` và thiếu `％` sau placeholder; mẫu 52 lặp `{@2}` và có `％` trong style; mẫu 44 có `{{@ 3 |...}}` sai cú pháp. Xem `VIETNAMESE_LOCALIZATION_REPORT.md`.
- **Bond labels khác theo ngôn ngữ nhưng cấu trúc giống**: 791 hero VN và 753 hero ID khác nhãn `skill0`, nhưng 0 hero khác điều kiện/bonus.

## 4. Engine và kiểm thử

- Engine ESM tại `engine/`, dữ liệu nạp từ `SKILL_DATABASE_C81.json` (không hardcode theo từng ninja).
- Thành phần: `SkillRegistry`, `DescriptionResolver`, `TargetResolver`, `BuffManager`, `BondResolver`, `DeterministicRNG`, `TriggerSystem`, `BattleEventLog`, `SkillEngine`.
- Chế độ: `STRICT` (data/stat/display/replay xác minh; mọi thực thi kỹ năng chiến đấu trả `UNSUPPORTED` + log đầy đủ) và `EXPERIMENTAL` (kế hoạch suy ra từ mô tả, dùng tham số thập phân gốc, gắn nhãn `EXPERIMENTAL_ONLY`).
- RNG: LCG có seed/script để tái lập; đây là **chính sách của bản remake**, không phải RNG đã phục hồi từ C 8.1.
- Kết quả: **28/28 test mới đạt**; hồi quy phase03.1 đạt **42/42 core, 4/4 app, 273/273 hardening** (tổng 319). Chi tiết `TEST_RESULTS.md`.

## 5. Giới hạn và việc còn thiếu

- Không có server, không chạy battle thật → không thể xác nhận thứ tự kích hoạt, RNG, stack, duration, cooldown, immunity/counter, làm tròn chiến đấu.
- Không có bằng chứng code cho 26 công thức hiệu ứng; toàn bộ phần hiệu ứng chỉ ở mức INFERRED/EXPERIMENTAL.
- Bond condition type 3,4,5,7,8 chưa xác định đầy đủ; offset `+0xe0/+0xe8` và lan truyền đội cần phân tích thêm.
- Cần đối chiếu thêm với server/log replay thực tế (không thực hiện trong phase read-only này).
- Xem `UNKNOWN_MECHANICS.md` và `IMPLEMENTATION_COVERAGE.json`.

## 6. Danh mục file bắt buộc

`SKILL_EFFECT_RECOVERY_REPORT.md`, `SKILL_TYPE_26_MATRIX.json`, `SKILL_DATABASE_C81.json`, `SKILL_PARAMETER_MAPPING.json`, `SKILL_EXECUTION_ORDER.md`, `BOND_SYSTEM_REPORT.md`, `UPDATED_SKILLS_REPORT.md`, `BATTLE_FORMULA_RECOVERY.md`, `CLIENT_SERVER_RESPONSIBILITY.md`, `RESOURCE_INVENTORY.json`, `VIETNAMESE_LOCALIZATION_REPORT.md`, `UNKNOWN_MECHANICS.md`, `IMPLEMENTATION_COVERAGE.json`, `TEST_RESULTS.md`, `MANIFEST.sha256`, kèm `engine/`, `tests/`, `scripts/`, `evidence/`, `data/`.
