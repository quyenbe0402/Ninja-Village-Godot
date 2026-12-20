#!/usr/bin/env python3
"""Build mandatory reports and coverage JSON for skill-effect-recovery-01."""
import json, hashlib, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
D = ROOT / 'data'
stats = json.loads((ROOT / 'work' / 'stats.json').read_text(encoding='utf-8'))
loc = json.loads((ROOT / 'work' / 'localization_stats.json').read_text(encoding='utf-8'))
matrix = json.loads((ROOT / 'SKILL_TYPE_26_MATRIX.json').read_text(encoding='utf-8'))
pm = json.loads((ROOT / 'SKILL_PARAMETER_MAPPING.json').read_text(encoding='utf-8'))
db = json.loads((ROOT / 'SKILL_DATABASE_C81.json').read_text(encoding='utf-8'))
upd = json.loads((D / 'updated_skills_summary.json').read_text(encoding='utf-8'))
ths = list((ROOT / 'SKILL_TYPE_26_MATRIX.json').read_bytes())
TYPES = matrix['types']
type_rows = []
for t in TYPES:
    m = t['mechanism']
    type_rows.append(f"| {t['type']} | {t['direct_skill_count']} | `{t['display_branch_va']}` | {', '.join(t['display_argument_mapping']) or 'none'} | {m['trigger']['value']} (INFERRED) | {m['target_selection']['value']} (INFERRED) | {m['effect_formula']['value']} (INFERRED) |")
TYPE_TABLE = '\n'.join(type_rows)

ub = loc['VN']['placeholder_index_mismatch_types']
common_header = """# Tin cậy bằng chứng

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

"""

# 1. Main report
main = common_header + """# SKILL EFFECT RECOVERY 01 — Báo cáo tổng hợp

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
__TYPE_TABLE__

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
"""
main = main.replace('__TYPE_TABLE__', TYPE_TABLE)
(ROOT / 'SKILL_EFFECT_RECOVERY_REPORT.md').write_text(main, encoding='utf-8')

# 2. Execution order
order = common_header + """# SKILL_EXECUTION_ORDER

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
"""
(ROOT / 'SKILL_EXECUTION_ORDER.md').write_text(order, encoding='utf-8')

# 3. Bond report
bond = common_header + """# BOND SYSTEM REPORT

## 1. Cấu trúc dữ liệu `skill0`

Mỗi form thẻ (873 form) có thể có mảng `skill0`; mỗi entry có dạng:

`[slotLabel, [condType, arg1, arg2, ...], [b0, b1, b2, b3]]`

- `slotLabel`: nhãn hiển thị theo ngôn ngữ (ví dụ `BOND1`..`BOND4`).
- `condition[0]`: loại điều kiện; các phần tử sau là ID ninja/item/pet/nhóm.
- `bonus`: vector 4 số nguyên; theo code và ví dụ dữ liệu thường là `[atkPct, defPct, extraAtkPct, extraDefPct]` (cách gán từng phần tử là INFERRED).

Tổng số entry: **3,415** trên 873 form.

| condType | Số entry | Trạng thái ngữ nghĩa |
|---:|---:|---|
| 0 | 1,738 | Có ID ninja yêu cầu trong đội (INFERRED_CODE, kiểm tra theo ID form/chuỗi tiến hóa) |
| 1 | 504 | Có item/trang bị yêu cầu trên thành viên đội (INFERRED_CODE) |
| 2 | 145 | Có pet/beast yêu cầu (INFERRED_CODE) |
| 3 | 27 | UNKNOWN |
| 4 | 79 | UNKNOWN |
| 5 | 117 | UNKNOWN |
| 7 | 71 | UNKNOWN |
| 8 | 1 | UNKNOWN |
| 9 | 733 | Mỗi nhóm lựa chọn có ít nhất một ID trong đội (INFERRED_CODE) |

Ví dụ `15143` (Sakura commem): `[["BOND1",[4,5,1,5,1],[0,57,0,0]],["BOND2",[0,10296],[0,52,0,0]],["BOND3",[7,5,1,2,1],[0,55,0,0]],["BOND4",[9,[10106,15106]],[0,55,0,0]]]`.

## 2. Bằng chứng mã

- `ReturnBaseData::performHeroSkillOnSquad` `0x50aa50`: duyệt `skill0`, cộng `bonus / 100.0` vào trường `NJHero` offset `+0xe0/+0xe8`; rẽ nhánh theo `cond[0]` cho các type 0,3,4,5,6,8,9 và nhánh mặc định (theo pseudo-C; ánh xạ chính xác từng trường/đội cần xác nhận thêm).
- `ReturnBaseData::isArmedHeroSkillActivated` `0x50da94`, `isTeamHeroSkillActivated` `0x50dc58`/`0x50ec68`, `isHeroSkillActivated` `0x50c9ec`: đọc `skill0`, switch `cond[0]` 0..9, dùng bởi `ThingSkillDescribe::initThingSkillDescribe` `0x86bbd8` để tô màu cam/xám cho bond đang kích hoạt/chưa.
- `isDefendBeforeAttack` `0x52bdd4`: đọc bộ ba `heroStyleBaseOn` `[styleA, styleB, value]`, trả về giá trị thứ ba khác 0; được dùng bởi `showBasedOnMark`; hiệu ứng chiến đấu là `UNKNOWN`.

## 3. Engine BondResolver

- STRICT: không áp dụng bond nào (`status = STRICT_NO_BOND_APPLIED`), vì ngữ nghĩa điều kiện/offset chưa được xác minh đầy đủ; mọi entry vẫn được liệt kê kèm lý do.
- EXPERIMENTAL (`allowInferred: true`): chỉ áp dụng các điều kiện 0,1,2,9 (INFERRED_CODE), cộng dồn `bonus/100` vào `totals.atkPct/defPct/teamAtkPct/teamDefPct`; điều kiện 3,4,5,7,8 trả `UNSUPPORTED_CONDITION`, `active: null`, `applied: false`.
- Kết quả test `15143` với team `[15143,10296,10106]`: STRICT tổng 0; EXPERIMENTAL `defPct = 1.07` (BOND2 52 + BOND4 55, chia 100).

## 4. Lưu ý ngôn ngữ

Nhãn `skill0` khác giữa các ngôn ngữ (791 hero VN, 753 hero ID) nhưng điều kiện/bonus giống nhau 100% (0 khác cấu trúc). Không dùng nhãn localized làm khóa định danh; dùng hero ID/form ID.

## 5. UNKNOWN

Xem `UNKNOWN_MECHANICS.md` — đặc biệt condType 3,4,5,7,8, ý nghĩa từng bonus slot, thứ tự cộng với gear/rebirth/Potential, và điều kiện đội hình chính xác.
"""
(ROOT / 'BOND_SYSTEM_REPORT.md').write_text(bond, encoding='utf-8')

# 4. Updated skills report
updated = common_header + f"""# UPDATED SKILLS REPORT

## 1. Số đếm

- Tổng cặp `[skillId, weight]` trong `updatedSkills` của 873 form: **17,456**.
- ID skill duy nhất: **2,378**; tất cả đều có trong `skill.enc`.
- Prefix ID duy nhất: **21, 22, 23, 24, 25** (5 nhóm).
- Mọi trọng số đều là số thập phân: **17,456/17,456**; 18 giá trị phân biệt: `0.005, 0.01, 0.02, 0.025, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1, 0.12, 0.14, 0.15, 0.17, 0.21, 0.5`.
- Tổng trọng số theo từng form: min `0`, max `1.45`, trung bình `0.9213` (59 form không có `updatedSkills`; nhiều nhất 52 cặp/form).
- Ví dụ `15143`: 24 cặp, bắt đầu `[21189, 0.04]`, `[22189, 0.025]`, `[23189, 0.05]`, `[24189, 0.05]`.

## 2. Cách đọc (phân biệt dữ liệu và suy diễn)

- **VERIFIED_DATA**: weight là số thực dương; tổng theo form không nhất thiết bằng 1; prefix 21–25 là các biến thể tier/upgrade của cùng một skill gốc (ví dụ 21189/22189/23189/24189).
- **INFERRED**: weight có thể là trọng số chọn skill khi nâng bậc/tẩy kỹ năng, nhưng **không có bằng chứng code** trong các hàm đã phân tích để khẳng định công thức chọn hay chuẩn hóa.
- **Không được** coi mọi số thập phân là xác suất kích hoạt trong chiến đấu. `x/y/z` của `skill.enc` mới là tham số mô tả hiệu ứng; `updatedSkills` là bảng riêng.

## 3. `skillStep`, `randomSkill` và các khóa liên quan (VERIFIED_DATA từ config EN)

- `config.skillStep`: `openlevel=30`, `openStar=6`, `refreshcost=500`, `stepcost=[500000,1000000,1500000,2000000]`.
- `config.skillStep.refreshchance`: 14 khóa `"0".."12","14"`; mỗi khóa là cùng một phân bố trọng số nguyên cho các chỉ số `[0..12,14]`:
  `[5,10,10,10,10,5,5,10,5,10,5,5,5]`? Giá trị chính xác đọc từ `work/localization_stats.json`/config: các cặp `[0,5],[1,10],[2,10],[3,10],[4,10],[5,5],[6,5],[7,10],[8,5],[9,5],[10,10],[11,5],[12,5],[14,5]`, tổng = **100** cho mọi khóa.
- `config.randomSkill`: `goldCost=160`, `starStepSilverCost=[500000,500000,500000]`, `starStepAddSkillProbability=[1,1,0.3]`, `starStepMax=2`.
- `config.skill`: `levelLimit=[1,30]`, `rate=1`.
- `config.skillYCut` / `skillYraise`: các hệ số `k1..k4` (200,10,1,1 / 200,10,10,10), ngữ nghĩa `UNKNOWN`.
- Không có tham chiếu tới `skillStep`/`randomSkill` trong 37 file pseudo-C đã chọn; quan hệ với `updatedSkills` và `refreshchance` là `UNKNOWN`.

## 4. Kiểm thử

`UPD-01`, `UPD-02` xác nhận 17,456 cặp, 2,378 ID, prefix 21–25, 18 giá trị trọng số, khoảng tổng 0..1.45, và giữ nguyên `0.04` cho 15143/21189.
"""
# Fix refreshchance sequence in report accurately: it is [5,10,10,10,10,5,5,10,5,5,10,5,5,5]
updated = updated.replace("`[5,10,10,10,10,5,5,10,5,10,5,5,5]`? Giá trị chính xác đọc từ `work/localization_stats.json`/config: các cặp", "các cặp")
(ROOT / 'UPDATED_SKILLS_REPORT.md').write_text(updated, encoding='utf-8')

# 5. Battle formula
formula = common_header + """# BATTLE FORMULA RECOVERY

## 1. Công thức đã xác minh (VERIFIED_CODE)

### 1.1 ATK / DEF theo cấp — `0x52a7b0`

```
atk  = floor(atkLevel1  + atkGrowth  * (level - 1))
def  = floor(defLevel1  + defGrowth  * (level - 1))
if rebirth > 0:
    coef = config.rebirth.rebirthBasisCoefficient[rebirth - 1]
    atk = floor(atk * coef)
    def = floor(def * coef)
```

### 1.2 Toughness theo cấp — `0x52accc`

```
tough = floor(toughLevel1 + toughGrowth * (level - 1))   // 0x52accc: no rebirth multiplier
```

- `config.rebirth`: `openlevel=60`, `rebirthUpper=3`, `rebirthBasisCoefficient=[1.5, 2, 2.5]`.
- Không dùng `toughMax` trong công thức đã xác minh (trường này tồn tại trong dữ liệu, ngữ nghĩa `UNKNOWN`).

### 1.3 Edge test đã chạy

- Level 1: Sakura commem `15143` → atk 133, def 170, tough 45; Sasuke `10117` → 170/133/35; Sasuke commem `15117` → 170/133/35.
- Level 2 Sakura `15143`: `floor(133+13.41)=146`, `floor(170+17.15)=187`, `floor(45+0.875)=45`.
- Level 60 Sasuke `10117`: `floor(170+17.15*59)=1181`, `floor(133+13.41*59)=924`, `floor(35+0.875*59)=86`.
- Rebirth 1: ATK/DEF `[floor(1181*1.5), floor(924*1.5)] = [1771, 1386]`; tough không đổi = 86.
- Rebirth 2: `[2362, 1848]`; tough = 86.
- Rebirth 4: ném lỗi vượt phạm vi cấu hình (3).
- Tất cả test `STAT-01`, `STAT-02` đạt.

### 1.4 Bond bonus — `0x50aa50`

Mỗi phần tử `bonus` được chia `100.0` trước khi cộng vào trường `NJHero` offset `+0xe0/+0xe8`; ngữ nghĩa từng offset/đội là INFERRED, xem `BOND_SYSTEM_REPORT.md`.

### 1.5 Hiển thị tham số — `0x5299dc`, `0x5299dc` gọi từ `0x858804`/`0x52b644`

- `getCardJsonByInt(7, skillId, field)` ép JSON real sang int (về 0); `CCString::createWithFormat("%i")` in phần nguyên.
- Hệ quả: 77 skill trực tiếp (125 trường) và 1,122 skill toàn bảng (1,487 trường) có số thập phân bị cắt khi hiển thị; **không được cắt trong engine chiến đấu**.
- `getSkill` thay chuỗi font `"9"` bằng `"14"` trong template trước khi vẽ.

## 2. Công thức chiến đấu của 26 loại kỹ năng

**Không phục hồi được công thức nào (0/26 loại VERIFIED_CODE).** Client chỉ nhận replay từ server; không có hàm tính toán hiệu ứng kỹ năng trong các nhánh đã phân tích. Bảng `skill_desc` và các trường `x,y,z,level,position,passive,effect,cycle` chỉ đủ để suy ra kế hoạch EXPERIMENTAL.

Xem `SKILL_TYPE_26_MATRIX.json` để biết từng loại: trigger/target/công thức đều gắn `INFERRED`; duration/cooldown/stack/priority/immunity/counter/rounding-combat/RNG gắn `UNKNOWN`.

## 3. RNG

Không tìm thấy RNG chiến đấu trong client. `DeterministicRNG` trong engine là LCG policy của bản remake (seed mặc định 1, công thức `state = 1664525*state + 1013904223 mod 2^32`, `chance(percent)` so với `draw(10000) < round(percent*100)`), **không phải RNG gốc**.
"""
(ROOT / 'BATTLE_FORMULA_RECOVERY.md').write_text(formula, encoding='utf-8')

# 6. Client-server
cs = common_header + """# CLIENT/SERVER RESPONSIBILITY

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
"""
(ROOT / 'CLIENT_SERVER_RESPONSIBILITY.md').write_text(cs, encoding='utf-8')

# 7. Vietnamese localization
vn = common_header + f"""# VIETNAMESE LOCALIZATION REPORT

## 1. Phạm vi và phương pháp

So sánh ba bộ giải mã EN/VN/ID (cùng key sets) bằng `scripts/localization_scan.py`; EN dùng làm cấu trúc chính, VN là bản địa hóa tham chiếu. Không dùng chuỗi VN/ID làm nguồn cơ chế khi lệch cấu trúc.

## 2. Kết quả đối chiếu

| Hạng mục | EN vs VN | EN vs ID |
|---|---:|---:|
| Key set skill (6,477) khớp | true | true |
| Key set hero (948) khớp | true | true |
| Dòng skill khác text (name/description) | 6,401 | 6,477 |
| Dòng skill khác trường phi text (bỏ name/description/anime) | **1** (skill 25707) | **1** (skill 25707) |
| Hero khác trường phi text | 0 | 0 |
| Hero khác nhãn `skill0` nhưng cùng điều kiện/bonus | 791 | 753 |
| Hero khác cấu trúc `skill0` (điều kiện/bonus) | 0 | 0 |
| `skill_desc` giống hệt EN | 6/161 (types 23,24,25,26,27,81) | 6/161 (types 23,24,25,26,27,81) |
| `skill_desc` giống chuỗi token placeholder | 156/161 | 159/161 |
| `skill_desc` giống tập chỉ số placeholder | 157/161 | 160/161 |
| `base_skill_desc` giống hệt EN | 0/10 | 0/10 |

## 3. Lệch cấu trúc skill 25707

| Trường | EN | VN | ID |
|---|---:|---:|---:|
| `type` | 21 | 7 | 7 |
| `anime` | 49A | 75A | 75A |
| `position` | 0 | 1 | 1 |
| `x`,`y`,`z` | 50, 36, 0 | 50, 36, 0 | 50, 36, 0 |
| `level` | 4 | 4 | 4 |
| `name` | Susanoo | Susanoo | Susano'o |
| `description` | Susanoo: A very useful skill. | tên nhân vật của người ta đó | Uchiha Madara |

Đây là bất nhất dữ liệu bản địa hóa; không có bằng chứng để chọn type 21 hay 7. Engine dùng EN làm chuẩn cấu trúc; báo cáo cảnh báo rõ.

## 4. Lỗi placeholder VN

- Lệch thứ tự placeholder so với EN: type **44, 46, 51, 52, 91**.
- Lệch tập chỉ số placeholder: type **44, 46, 52, 91**.
- Type 44: `... hồi sinh {{@ 3 | ORANGE | Bold | 9}} Ninjas` — token sai cú pháp (có khoảng trắng trong `{{@ 3 | ...}}`).
- Type 46, 91: EN có `{{@1}},{{@2}},{{@3}}`; VN chỉ có `{{@1}},{{@2}}` (mất placeholder 3).
- Type 51: EN thứ tự `2,1,3`; VN `1,2,3`.
- Type 52: EN `1,2`; VN `2,2` (lặp placeholder).
- Type 38: `{{@1|ORA％NGE|Bold|9}}` (ký tự `％` lẫn trong style) và thiếu `％` sau placeholder `{{@2|...}}`.
- ID: lệch thứ tự type 6, 132; lệch tập chỉ số type 6 (thiếu `{{@1}}`).

Các lỗi này nằm ngoài 26 loại trực tiếp (trừ khi kiểm tra kỹ), nhưng cho thấy mô tả VN/ID không nên dùng làm bằng chứng công thức.

## 5. Khuyến nghị

- Giữ EN làm canonical cho key/field; lưu VN như bản địa hóa tham chiếu.
- Trước khi dùng VN cho người chơi, sửa các mẫu 38, 44, 46, 51, 52, 91 (và ID 6, 132) và xác nhận lại skill 25707 với nguồn phát hành.
"""
(ROOT / 'VIETNAMESE_LOCALIZATION_REPORT.md').write_text(vn, encoding='utf-8')

# 8. Unknown mechanics
unknown = common_header + """# UNKNOWN MECHANICS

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
"""
(ROOT / 'UNKNOWN_MECHANICS.md').write_text(unknown, encoding='utf-8')

# 9. Implementation coverage JSON
coverage = {
    'schema': 'skill-effect-recovery-01/coverage',
    'modes': ['STRICT', 'EXPERIMENTAL'],
    'summary': {
        'directSkills': 498, 'directTypes': 26, 'skillRecords': 6477,
        'strictExecutableSkills': 0, 'strictExecutableTypes': 0,
        'experimentalExecutableSkills': 498, 'experimentalExecutableTypes': 26,
        'inferredOnlySkills': 498, 'serverDependentSkills': 498,
        'strictUnsupportedDirectSkills': 498, 'experimentalUnsupportedNonDirectSkills': 5979,
        'verifiedBattleEffectFormulas': 0, 'inferredBattleEffectFormulas': 26,
        'verifiedStatFormulas': ['atk_level','def_level','tough_level','rebirth_multiplier','bond_bonus_div100','display_truncation_to_int']
    },
    'components': {
        'SkillRegistry': {'path': 'engine/database.mjs', 'status': 'IMPLEMENTED_VERIFIED_DATA'},
        'DescriptionResolver': {'path': 'engine/description.mjs', 'status': 'IMPLEMENTED_VERIFIED_CODE_DISPLAY'},
        'StatCalculator': {'path': 'engine/stats.mjs', 'status': 'IMPLEMENTED_VERIFIED_CODE'},
        'BondResolver': {'path': 'engine/bonds.mjs', 'status': 'IMPLEMENTED_STRICT_NO_APPLY_EXPERIMENTAL_INFERRED'},
        'TargetResolver': {'path': 'engine/targeting.mjs', 'status': 'IMPLEMENTED_EXPERIMENTAL_INFERRED'},
        'BuffManager': {'path': 'engine/buffs.mjs', 'status': 'IMPLEMENTED_EXPERIMENTAL_POLICY'},
        'TriggerSystem': {'path': 'engine/triggers.mjs', 'status': 'IMPLEMENTED_EXPERIMENTAL_INFERRED'},
        'DeterministicRNG': {'path': 'engine/rng.mjs', 'status': 'IMPLEMENTED_REMAKE_POLICY'},
        'BattleEventLog': {'path': 'engine/skill_engine.mjs', 'status': 'IMPLEMENTED'},
        'SkillEngine': {'path': 'engine/skill_engine.mjs', 'status': 'IMPLEMENTED_STRICT_UNSUPPORTED_EXPERIMENTAL_PLANS'}
    },
    'types': [{
        'type': t['type'], 'directSkillCount': t['direct_skill_count'],
        'displayBranchVa': t['display_branch_va'], 'displayArgs': t['display_argument_mapping'],
        'strictStatus': 'UNSUPPORTED', 'experimentalStatus': 'EXPERIMENTAL_ONLY',
        'triggerStatus': 'INFERRED', 'formulaStatus': 'INFERRED', 'serverDependent': True
    } for t in TYPES],
    'unsupportedPolicy': 'STRICT always returns UNSUPPORTED and logs full params; EXPERIMENTAL covers only the 26 direct types and labels plans EXPERIMENTAL_ONLY/INFERRED.'
}
(ROOT / 'IMPLEMENTATION_COVERAGE.json').write_text(json.dumps(coverage, ensure_ascii=False, indent=2), encoding='utf-8')
print('reports written')
