# Chỉ mục hàm · Phase 00

## Cách tra cứu

**VERIFIED · A** — [main.min.js](work/A-code/main.min.js) nằm trong ZIP lồng. [Chỉ mục](evidence/A-methods.tsv) có start, end và tên ngữ cảnh suy ra từ phép gán hàm. Khoảng [start, end) tính bằng đơn vị UTF-16 của Node, không phải byte. [Trích đoạn chiến đấu](evidence/A-battle.tsv) thêm thân hàm, thay ký tự tab và xuống dòng bằng dấu cách. [Ngữ cảnh constructor](evidence/A-context.tsv) dùng offset khớp, start, end, đoạn trích. Công cụ [Acorn](tools/js.cjs) chỉ phân tích cú pháp. Chỉ mục này không bao quát mọi hàm ẩn danh.

**VERIFIED · B** — [Kết quả đếm](evidence/symbol-counts.txt) và bảng .dynsym. Đã duyệt mọi mục, kể cả mục 0, bí danh, import và object. Đã phân loại, giữ nguyên tên, kích thước, binding, visibility ở bản raw, lập thêm chỉ mục tên C++ đã giải và thống kê theo phạm vi. Việc phân tích ngữ nghĩa tập trung vào nhóm chiến đấu.

| ABI | Mục | FUNC định nghĩa / import | VA hàm duy nhất | Tệp |
|---|---:|---:|---:|---|
| arm64-v8a | 30 000 | 25 928 / 357 | 24 556 | [ELF](evidence/arm64-v8a-elf.txt) · [raw](evidence/arm64-v8a-raw.txt) · [index](evidence/arm64-v8a-index.tsv) · [scope](evidence/arm64-v8a-scope.tsv) |
| armeabi-v7a | 30 984 | 26 908 / 370 | 25 290 | [ELF](evidence/armeabi-v7a-elf.txt) · [raw](evidence/armeabi-v7a-raw.txt) · [index](evidence/armeabi-v7a-index.tsv) · [scope](evidence/armeabi-v7a-scope.tsv) |

ARM64 là bản được dịch ngược. VA trong bảng là st_value, không phải địa chỉ runtime. Với B ARM64, cộng 0x100000 để tra địa chỉ Ghidra theo [log](evidence/refine.log). ARMv7 giữ nguyên bit Thumb của st_value. Khớp tên hai ABI không chứng minh hai thân hàm tương đương.

- [calls.tsv](evidence/calls.tsv) liệt kê cạnh B/BL trực tiếp từ các hàm đã chọn. [incoming.tsv](evidence/incoming.tsv) quét word 32 bit trong phạm vi symbol .text để tìm nhánh trực tiếp hướng vào chúng. Các cột theo thứ tự là VA gốc, tên gốc, VA lệnh, loại nhánh, VA đích, tên đích đối với calls. Với incoming, hai đầu đổi chỗ. Đây là ứng viên tĩnh có thể lẫn dữ liệu, không bao gồm mọi lời gọi ảo.
- [literals.tsv](evidence/literals.tsv) đối chiếu con trỏ trong mã giả với byte .rodata. [jumps.tsv](evidence/jumps.tsv) ghi VA lệnh nhảy, giá trị nhánh, đích, bảng, độ lệch. [Phương pháp](tools/jumps.py) dùng số có dấu và nhân 4 theo lệnh ARM64.
- **VERIFIED** — Ba hàm calculateAttackAndDefense, checkHeroSuitEffect và isArmedHeroSkillActivated thuộc **ReturnBaseData**. Không thấy bản NJStatic cùng tên trong hai chỉ mục trên. Có hai overload calculateAttackAndDefense và hai lớp có getWarsProcessData. [Chữ ký đầy đủ](evidence/targets.tsv).

## Hàm ưu tiên và hàm trùng tên

Tên liên kết dẫn tới mã giả, VA ARM64 dẫn tới lệnh máy. Cột cuối là số điểm gọi ứng viên theo incoming.tsv. Mã giả không phải mã nguồn gốc. Tham số ẩn, nhánh đuôi, bảng nhảy và kiểu số cần đối chiếu lệnh máy.

| Lớp và hàm | ARM64 | Byte | ARMv7 | Điểm gọi |
|---|---|---:|---|---:|
| [ReturnBaseData::checkHeroSuitEffect](decompiled/4fb298_ReturnBaseData_checkHeroSuitEffect.c) | [0x4fb298](evidence/asm/4fb298.txt) | 1092 | 0x2d6589 | 1 |
| [ReturnBaseData::getCurrentLevelMaxHeroSlots](decompiled/4fb8d0_ReturnBaseData_getCurrentLevelMaxHeroSlots.c) | [0x4fb8d0](evidence/asm/4fb8d0.txt) | 196 | 0x2d67f1 | 1 |
| [ReturnBaseData::performHeroSkillOnSquad](decompiled/50a620_ReturnBaseData_performHeroSkillOnSquad.c) | [0x50a620](evidence/asm/50a620.txt) | 3528 | 0x2dbe91 | 1 |
| [ReturnBaseData::isHeroSkillActivated](decompiled/50c5bc_ReturnBaseData_isHeroSkillActivated.c) | [0x50c5bc](evidence/asm/50c5bc.txt) | 4264 | 0x2dd8dd | 3 |
| [ReturnBaseData::isArmedHeroSkillActivated](decompiled/50d664_ReturnBaseData_isArmedHeroSkillActivated.c) | [0x50d664](evidence/asm/50d664.txt) | 452 | 0x2de03d | 4 |
| [ReturnBaseData::calculateAttackAndDefense](decompiled/5126f8_ReturnBaseData_calculateAttackAndDefense.c) | [0x5126f8](evidence/asm/5126f8.txt) | 6644 | 0x2de9e9 | 5 |
| [ReturnBaseData::calculateAttackAndDefense](decompiled/5140f8_ReturnBaseData_calculateAttackAndDefense.c) | [0x5140f8](evidence/asm/5140f8.txt) | 648 | 0x2df4b1 | 37 |
| [NJStatic::getHeroStaticAttackAndDefenseByLevel](decompiled/52a03c_NJStatic_getHeroStaticAttackAndDefenseByLevel.c) | [0x52a03c](evidence/asm/52a03c.txt) | 348 | 0x2ec745 | 15 |
| [NJStatic::getEquipmentStaticAttackAndDefenseByLevel](decompiled/52a198_NJStatic_getEquipmentStaticAttackAndDefenseByLevel.c) | [0x52a198](evidence/asm/52a198.txt) | 956 | 0x2ec845 | 3 |
| [NJStatic::isDefendBeforeAttack](decompiled/52b660_NJStatic_isDefendBeforeAttack.c) | [0x52b660](evidence/asm/52b660.txt) | 268 | 0x2eaf39 | 3 |
| [ReturnQuickGrabData::getWarsProcessData](decompiled/769064_ReturnQuickGrabData_getWarsProcessData.c) | [0x769064](evidence/asm/769064.txt) | 9040 | 0x405715 | 1 |
| [ReturnWarsProcessData::getWarsProcessData](decompiled/76d0b4_ReturnWarsProcessData_getWarsProcessData.c) | [0x76d0b4](evidence/asm/76d0b4.txt) | 9040 | 0x409ed5 | 13 |
| [ReturnWarsProcessData::playWars](decompiled/76f404_ReturnWarsProcessData_playWars.c) | [0x76f404](evidence/asm/76f404.txt) | 68 | 0x4081a7 | 15 |
| [ReturnWarsProcessData::getProcessUseful](decompiled/7715c4_ReturnWarsProcessData_getProcessUseful.c) | [0x7715c4](evidence/asm/7715c4.txt) | 2208 | 0x408201 | 6 |
| [ReturnWarsProcessData::checkWriteGroupBuff](decompiled/773df0_ReturnWarsProcessData_checkWriteGroupBuff.c) | [0x773df0](evidence/asm/773df0.txt) | 1972 | 0x4094f9 | 1 |

## Hàm phụ thuộc và hàm đối chiếu

| Lớp và hàm | ARM64 | Byte | ARMv7 | Điểm gọi |
|---|---|---:|---|---:|
| [ReturnWarsProcessData::shared](decompiled/4d0828_ReturnWarsProcessData_shared.c) | [0x4d0828](evidence/asm/4d0828.txt) | 356 | 0x2bfa05 | 76 |
| [ReturnBaseData::set_bodySkillTrainTimes](decompiled/4f3ad0_ReturnBaseData_set_bodySkillTrainTimes.c) | [0x4f3ad0](evidence/asm/4f3ad0.txt) | 156 | 0x2d1591 | 0 |
| [ReturnBaseData::set_bodySkillVipTrainTimes](decompiled/4f3b6c_ReturnBaseData_set_bodySkillVipTrainTimes.c) | [0x4f3b6c](evidence/asm/4f3b6c.txt) | 156 | 0x2d15c9 | 0 |
| [ReturnBaseData::get_bodySkillVipTrainTimes](decompiled/4f5108_ReturnBaseData_get_bodySkillVipTrainTimes.c) | [0x4f5108](evidence/asm/4f5108.txt) | 36 | 0x2d0cf1 | 0 |
| [ReturnBaseData::get_bodySkillTrainTimes](decompiled/4f512c_ReturnBaseData_get_bodySkillTrainTimes.c) | [0x4f512c](evidence/asm/4f512c.txt) | 36 | 0x2d0cd9 | 0 |
| [ReturnBaseData::updateSuitPos](decompiled/4f5e88_ReturnBaseData_updateSuitPos.c) | [0x4f5e88](evidence/asm/4f5e88.txt) | 348 | 0x2d1b45 | 1 |
| [ReturnBaseData::getSuitCardDataByGroupAndPieceType](decompiled/4f7e98_ReturnBaseData_getSuitCardDataByGroupAndPieceType.c) | [0x4f7e98](evidence/asm/4f7e98.txt) | 628 | 0x2d53d1 | 1 |
| [ReturnBaseData::getCardJson](decompiled/4fa2e0_ReturnBaseData_getCardJson.c) | [0x4fa2e0](evidence/asm/4fa2e0.txt) | 320 | 0x2d379d | 137 |
| [ReturnBaseData::getTotalAttack](decompiled/4facc0_ReturnBaseData_getTotalAttack.c) | [0x4facc0](evidence/asm/4facc0.txt) | 8 | 0x2d3cd9 | 12 |
| [ReturnBaseData::getTotalDefense](decompiled/4facc8_ReturnBaseData_getTotalDefense.c) | [0x4facc8](evidence/asm/4facc8.txt) | 8 | 0x2d3cdf | 12 |
| [ReturnBaseData::getHeroTotalAttackAndDefense](decompiled/4facd0_ReturnBaseData_getHeroTotalAttackAndDefense.c) | [0x4facd0](evidence/asm/4facd0.txt) | 224 | 0x2d3ce5 | 1 |
| [ReturnBaseData::returnSuitLvUpData](decompiled/503e2c_ReturnBaseData_returnSuitLvUpData.c) | [0x503e2c](evidence/asm/503e2c.txt) | 712 | 0x2d8a99 | 1 |
| [ReturnBaseData::getArmedHeroTotalAttackAndDefense](decompiled/5040f4_ReturnBaseData_getArmedHeroTotalAttackAndDefense.c) | [0x5040f4](evidence/asm/5040f4.txt) | 212 | 0x2d8b91 | 6 |
| [ReturnBaseData::getInsetEquipTotalAttackAndDefense](decompiled/504268_ReturnBaseData_getInsetEquipTotalAttackAndDefense.c) | [0x504268](evidence/asm/504268.txt) | 1924 | 0x2d8c41 | 5 |
| [ReturnBaseData::getInsetEquipTotalAttackAndDefenseFromFightTeam](decompiled/5049f8_ReturnBaseData_getInsetEquipTotalAttackAndDefenseFromFightTeam.c) | [0x5049f8](evidence/asm/5049f8.txt) | 1376 | 0x2d8fe1 | 5 |
| [ReturnBaseData::calculateBuildingCDTime](decompiled/506b88_ReturnBaseData_calculateBuildingCDTime.c) | [0x506b88](evidence/asm/506b88.txt) | 912 | 0x2da169 | 4 |
| [ReturnBaseData::calculateBuildBuff](decompiled/506f18_ReturnBaseData_calculateBuildBuff.c) | [0x506f18](evidence/asm/506f18.txt) | 612 | 0x2da3b9 | 5 |
| [ReturnBaseData::calculateBuildBuffByIndex](decompiled/507188_ReturnBaseData_calculateBuildBuffByIndex.c) | [0x507188](evidence/asm/507188.txt) | 268 | 0x2da529 | 6 |
| [ReturnBaseData::getSuitCardData](decompiled/5099ac_ReturnBaseData_getSuitCardData.c) | [0x5099ac](evidence/asm/5099ac.txt) | 316 | 0x2db919 | 2 |
| [ReturnBaseData::calculateMonsterBuff](decompiled/50bc08_ReturnBaseData_calculateMonsterBuff.c) | [0x50bc08](evidence/asm/50bc08.txt) | 2264 | 0x2dca11 | 2 |
| [ReturnBaseData::isTeamHeroSkillActivated](decompiled/50d828_ReturnBaseData_isTeamHeroSkillActivated.c) | [0x50d828](evidence/asm/50d828.txt) | 4112 | 0x2de11d | 3 |
| [ReturnBaseData::isTeamHeroSkillActivated](decompiled/50e838_ReturnBaseData_isTeamHeroSkillActivated.c) | [0x50e838](evidence/asm/50e838.txt) | 1816 | 0x2de889 | 3 |
| [ReturnBaseData::getTotalAttackAndDefenseByChangingHeroForTeam](decompiled/5153e8_ReturnBaseData_getTotalAttackAndDefenseByChangingHeroForTeam.c) | [0x5153e8](evidence/asm/5153e8.txt) | 1160 | 0x2dffcd | 1 |
| [ReturnBaseData::getTotalAttackAndDefenseByChangingHero](decompiled/515870_ReturnBaseData_getTotalAttackAndDefenseByChangingHero.c) | [0x515870](evidence/asm/515870.txt) | 1020 | 0x2e020d | 1 |
| [ReturnBaseData::getTotalAttackAndDefenseByChangingEquipment](decompiled/515c6c_ReturnBaseData_getTotalAttackAndDefenseByChangingEquipment.c) | [0x515c6c](evidence/asm/515c6c.txt) | 1232 | 0x2e040d | 1 |
| [NJHero::setArmedWeapon](decompiled/527044_NJHero_setArmedWeapon.c) | [0x527044](evidence/asm/527044.txt) | 300 | 0x2e9a51 | 1 |
| [NJHero::setArmedArmor](decompiled/527170_NJHero_setArmedArmor.c) | [0x527170](evidence/asm/527170.txt) | 300 | 0x2e9ab9 | 1 |
| [NJHero::setArmedCowry](decompiled/52729c_NJHero_setArmedCowry.c) | [0x52729c](evidence/asm/52729c.txt) | 300 | 0x2e9b21 | 1 |
| [NJHero::getHeroPos](decompiled/5273c8_NJHero_getHeroPos.c) | [0x5273c8](evidence/asm/5273c8.txt) | 208 | 0x2e9999 | 2 |
| [NJHero::NJHero](decompiled/5275d8_NJHero_NJHero.c) | [0x5275d8](evidence/asm/5275d8.txt) | 1308 | 0x2e9b89 | 4 |
| [NJStatic::getItemJson](decompiled/5299bc_NJStatic_getItemJson.c) | [0x5299bc](evidence/asm/5299bc.txt) | 48 | 0x2ea82d | 65 |
| [NJStatic::getHeroJson](decompiled/529a1c_NJStatic_getHeroJson.c) | [0x529a1c](evidence/asm/529a1c.txt) | 48 | 0x2ea875 | 120 |
| [NJStatic::getPetJson](decompiled/529a5c_NJStatic_getPetJson.c) | [0x529a5c](evidence/asm/529a5c.txt) | 48 | 0x2ea8a5 | 27 |
| [NJStatic::getGameBaseJson](decompiled/529a8c_NJStatic_getGameBaseJson.c) | [0x529a8c](evidence/asm/529a8c.txt) | 8 | 0x2ea8c9 | 38 |
| [NJStatic::getLevelJson](decompiled/529a94_NJStatic_getLevelJson.c) | [0x529a94](evidence/asm/529a94.txt) | 8 | 0x2ea8d1 | 22 |
| [NJStatic::getConfigJson](decompiled/529a9c_NJStatic_getConfigJson.c) | [0x529a9c](evidence/asm/529a9c.txt) | 8 | 0x2ea8d9 | 756 |
| [NJStatic::isTaskPhaseTypeAttack](decompiled/529f7c_NJStatic_isTaskPhaseTypeAttack.c) | [0x529f7c](evidence/asm/529f7c.txt) | 124 | 0x2eaccd | 1 |
| [NJStatic::getBodySkillByLevel](decompiled/52a558_NJStatic_getBodySkillByLevel.c) | [0x52a558](evidence/asm/52a558.txt) | 104 | 0x2ead6d | 2 |
| [NJStatic::getEquipSkillEffectValue](decompiled/52a5c0_NJStatic_getEquipSkillEffectValue.c) | [0x52a5c0](evidence/asm/52a5c0.txt) | 896 | 0x2ecab1 | 2 |
| [NJStatic::getSkillMeta](decompiled/52aed0_NJStatic_getSkillMeta.c) | [0x52aed0](evidence/asm/52aed0.txt) | 48 | 0x2eae05 | 103 |
| [NJStatic::getSlotUnlockLevel](decompiled/52ca94_NJStatic_getSlotUnlockLevel.c) | [0x52ca94](evidence/asm/52ca94.txt) | 140 | 0x2ebb31 | 1 |
| [NJStatic::get_bb_HoneBuffJson](decompiled/52ce14_NJStatic_get_bb_HoneBuffJson.c) | [0x52ce14](evidence/asm/52ce14.txt) | 556 | 0x2ec2f1 | 1 |
| [NJStatic::getHaveLastBuffLevel](decompiled/52d040_NJStatic_getHaveLastBuffLevel.c) | [0x52d040](evidence/asm/52d040.txt) | 196 | 0x2ec35d | 1 |
| [NJStatic::getNextDayBuff](decompiled/52d104_NJStatic_getNextDayBuff.c) | [0x52d104](evidence/asm/52d104.txt) | 856 | 0x2ebb71 | 1 |
| [NJStatic::getSuitPieceGroupByIndex](decompiled/52e5b4_NJStatic_getSuitPieceGroupByIndex.c) | [0x52e5b4](evidence/asm/52e5b4.txt) | 20 | 0x2ec079 | 17 |
| [NJStatic::getSuitPieceTypeByIndex](decompiled/52e5c8_NJStatic_getSuitPieceTypeByIndex.c) | [0x52e5c8](evidence/asm/52e5c8.txt) | 108 | 0x2ec089 | 27 |
| [NJStatic::init](decompiled/52eda8_NJStatic_init.c) | [0x52eda8](evidence/asm/52eda8.txt) | 11192 | 0x2ed861 | 0 |
| [NinjaWarsProcessLayer::delaySkillState_1](decompiled/72de24_NinjaWarsProcessLayer_delaySkillState_1.c) | [0x72de24](evidence/asm/72de24.txt) | 116 | 0x3e82b9 | 0 |
| [ReturnWarsProcessData::get_deadUserJson](decompiled/72e5ec_ReturnWarsProcessData_get_deadUserJson.c) | [0x72e5ec](evidence/asm/72e5ec.txt) | 44 | 0x408197 | 0 |
| [NinjaWarsProcessLayer::removeSelfAfterAction](decompiled/72e618_NinjaWarsProcessLayer_removeSelfAfterAction.c) | [0x72e618](evidence/asm/72e618.txt) | 68 | 0x3e87f9 | 0 |
| [NinjaWarsProcessLayer::delaySkillState_3](decompiled/72e748_NinjaWarsProcessLayer_delaySkillState_3.c) | [0x72e748](evidence/asm/72e748.txt) | 148 | 0x3e889d | 0 |
| [NinjaWarsProcessLayer::petSkillFightState](decompiled/72f7bc_NinjaWarsProcessLayer_petSkillFightState.c) | [0x72f7bc](evidence/asm/72f7bc.txt) | 1112 | 0x3eb211 | 2 |
| [NinjaWarsProcessLayer::showSkillTimes](decompiled/72fcf0_NinjaWarsProcessLayer_showSkillTimes.c) | [0x72fcf0](evidence/asm/72fcf0.txt) | 540 | 0x3e907d | 3 |
| [NinjaWarsProcessLayer::afterSkillFightState](decompiled/730bf0_NinjaWarsProcessLayer_afterSkillFightState.c) | [0x730bf0](evidence/asm/730bf0.txt) | 416 | 0x3e9545 | 2 |
| [NinjaWarsProcessLayer::delaySkillState_2](decompiled/730ed8_NinjaWarsProcessLayer_delaySkillState_2.c) | [0x730ed8](evidence/asm/730ed8.txt) | 4 | 0x3e9715 | 0 |
| [NinjaWarsProcessLayer::delaySkillState_4](decompiled/730edc_NinjaWarsProcessLayer_delaySkillState_4.c) | [0x730edc](evidence/asm/730edc.txt) | 4 | 0x3e9717 | 0 |
| [NinjaWarsProcessLayer::writeGroupBuff](decompiled/73676c_NinjaWarsProcessLayer_writeGroupBuff.c) | [0x73676c](evidence/asm/73676c.txt) | 516 | 0x3ea919 | 0 |
| [NinjaWarsProcessLayer::delayAfterEquipSkill_0](decompiled/7370bc_NinjaWarsProcessLayer_delayAfterEquipSkill_0.c) | [0x7370bc](evidence/asm/7370bc.txt) | 2196 | 0x3eb34d | 0 |
| [NinjaWarsProcessLayer::checkUserBuffIcon0_1](decompiled/738024_NinjaWarsProcessLayer_checkUserBuffIcon0_1.c) | [0x738024](evidence/asm/738024.txt) | 252 | 0x3eaf81 | 0 |
| [NinjaWarsProcessLayer::checkUserBuffIcon2_3](decompiled/738120_NinjaWarsProcessLayer_checkUserBuffIcon2_3.c) | [0x738120](evidence/asm/738120.txt) | 240 | 0x3eaff5 | 0 |
| [NinjaWarsProcessLayer::petFightLogic](decompiled/738290_NinjaWarsProcessLayer_petFightLogic.c) | [0x738290](evidence/asm/738290.txt) | 184 | 0x3eb0ad | 0 |
| [NinjaWarsProcessLayer::afterEquipSkillFightState](decompiled/7460ec_NinjaWarsProcessLayer_afterEquipSkillFightState.c) | [0x7460ec](evidence/asm/7460ec.txt) | 792 | 0x40505d | 2 |
| [NinjaWarsProcessLayer::equipDefenderAfterFight](decompiled/746410_NinjaWarsProcessLayer_equipDefenderAfterFight.c) | [0x746410](evidence/asm/746410.txt) | 400 | 0x40517d | 1 |
| [NinjaWarsProcessLayer::equipAttackerAfterFight](decompiled/7465a0_NinjaWarsProcessLayer_equipAttackerAfterFight.c) | [0x7465a0](evidence/asm/7465a0.txt) | 400 | 0x405201 | 1 |
| [NinjaWarsProcessLayer::petAfterBuffFlash02](decompiled/746fe0_NinjaWarsProcessLayer_petAfterBuffFlash02.c) | [0x746fe0](evidence/asm/746fe0.txt) | 2576 | 0x3ede5d | 2 |
| [NinjaWarsProcessLayer::petAfterBuffFlash](decompiled/7479f0_NinjaWarsProcessLayer_petAfterBuffFlash.c) | [0x7479f0](evidence/asm/7479f0.txt) | 188 | 0x3ee1c5 | 5 |
| [NinjaWarsProcessLayer::showEquipSkills](decompiled/748040_NinjaWarsProcessLayer_showEquipSkills.c) | [0x748040](evidence/asm/748040.txt) | 5044 | 0x405285 | 0 |
| [NinjaWarsProcessLayer::showBasedOnMark](decompiled/7493f4_NinjaWarsProcessLayer_showBasedOnMark.c) | [0x7493f4](evidence/asm/7493f4.txt) | 1060 | 0x3ef3b1 | 2 |
| [NinjaWarsProcessLayer::resultOfWars](decompiled/749820_NinjaWarsProcessLayer_resultOfWars.c) | [0x749820](evidence/asm/749820.txt) | 10044 | 0x3ee3bd | 4 |
| [NinjaWarsProcessLayer::defenderAfterFight](decompiled/74bf68_NinjaWarsProcessLayer_defenderAfterFight.c) | [0x74bf68](evidence/asm/74bf68.txt) | 428 | 0x3efc7d | 2 |
| [NinjaWarsProcessLayer::attackerAfterFight](decompiled/74c114_NinjaWarsProcessLayer_attackerAfterFight.c) | [0x74c114](evidence/asm/74c114.txt) | 404 | 0x3f0fc1 | 1 |
| [NinjaWarsProcessLayer::showAfterSkills](decompiled/74c2a8_NinjaWarsProcessLayer_showAfterSkills.c) | [0x74c2a8](evidence/asm/74c2a8.txt) | 2428 | 0x3f1049 | 0 |
| [NinjaWarsProcessLayer::continueAfterSkillFrames2](decompiled/74cc24_NinjaWarsProcessLayer_continueAfterSkillFrames2.c) | [0x74cc24](evidence/asm/74cc24.txt) | 1864 | 0x3efd19 | 1 |
| [NinjaWarsProcessLayer::delayAfterSkill_0](decompiled/74ece8_NinjaWarsProcessLayer_delayAfterSkill_0.c) | [0x74ece8](evidence/asm/74ece8.txt) | 16420 | 0x3f11e1 | 0 |
| [NinjaWarsProcessLayer::skillFightState](decompiled/752fb4_NinjaWarsProcessLayer_skillFightState.c) | [0x752fb4](evidence/asm/752fb4.txt) | 1712 | 0x3f4651 | 2 |
| [NinjaWarsProcessLayer::defenderFight](decompiled/753670_NinjaWarsProcessLayer_defenderFight.c) | [0x753670](evidence/asm/753670.txt) | 584 | 0x3f4941 | 2 |
| [NinjaWarsProcessLayer::attackerFight](decompiled/7538b8_NinjaWarsProcessLayer_attackerFight.c) | [0x7538b8](evidence/asm/7538b8.txt) | 584 | 0x3f4a11 | 2 |
| [NinjaWarsProcessLayer::petDefenderFight](decompiled/754d40_NinjaWarsProcessLayer_petDefenderFight.c) | [0x754d40](evidence/asm/754d40.txt) | 420 | 0x3fa665 | 1 |
| [NinjaWarsProcessLayer::petAttackerFight](decompiled/754ee4_NinjaWarsProcessLayer_petAttackerFight.c) | [0x754ee4](evidence/asm/754ee4.txt) | 420 | 0x3fa6ed | 1 |
| [NinjaWarsProcessLayer::continueAfterSkillFrames](decompiled/755b28_NinjaWarsProcessLayer_continueAfterSkillFrames.c) | [0x755b28](evidence/asm/755b28.txt) | 15472 | 0x3f4ae1 | 1 |
| [NinjaWarsProcessLayer::delaySkillState_0](decompiled/75da60_NinjaWarsProcessLayer_delaySkillState_0.c) | [0x75da60](evidence/asm/75da60.txt) | 37196 | 0x3fa949 | 0 |
| [NinjaWarsProcessLayer::getPetSkillBuffId](decompiled/766c70_NinjaWarsProcessLayer_getPetSkillBuffId.c) | [0x766c70](evidence/asm/766c70.txt) | 548 | 0x3eb139 | 2 |
| [NinjaWarsProcessLayer::petSkillAfter](decompiled/766e94_NinjaWarsProcessLayer_petSkillAfter.c) | [0x766e94](evidence/asm/766e94.txt) | 2756 | 0x3ef609 | 0 |
| [ReturnWarsProcessData::init](decompiled/76c99c_ReturnWarsProcessData_init.c) | [0x76c99c](evidence/asm/76c99c.txt) | 28 | 0x408171 | 0 |
| [ReturnWarsProcessData::get_warsReplayMeta](decompiled/76ca68_ReturnWarsProcessData_get_warsReplayMeta.c) | [0x76ca68](evidence/asm/76ca68.txt) | 44 | 0x408187 | 0 |
| [ReturnWarsProcessData::playTeamWars](decompiled/76f448_ReturnWarsProcessData_playTeamWars.c) | [0x76f448](evidence/asm/76f448.txt) | 84 | 0x4081cd | 2 |
| [ReturnWarsProcessData::returnWarsProcessBossData](decompiled/76f49c_ReturnWarsProcessData_returnWarsProcessBossData.c) | [0x76f49c](evidence/asm/76f49c.txt) | 428 | 0x40c865 | 1 |
| [ReturnWarsProcessData::returnWarsProcessUnionBossData](decompiled/76f648_ReturnWarsProcessData_returnWarsProcessUnionBossData.c) | [0x76f648](evidence/asm/76f648.txt) | 284 | 0x40c929 | 1 |
| [ReturnWarsProcessData::returnWarsProcessCrossData](decompiled/76f764_ReturnWarsProcessData_returnWarsProcessCrossData.c) | [0x76f764](evidence/asm/76f764.txt) | 840 | 0x40c989 | 3 |
| [ReturnWarsProcessData::returnWarsNucleareWarData](decompiled/76faac_ReturnWarsProcessData_returnWarsNucleareWarData.c) | [0x76faac](evidence/asm/76faac.txt) | 372 | 0x40cb69 | 1 |
| [ReturnWarsProcessData::returnWarsWorldWarPVPData](decompiled/76fc20_ReturnWarsProcessData_returnWarsWorldWarPVPData.c) | [0x76fc20](evidence/asm/76fc20.txt) | 1880 | 0x40cc01 | 3 |
| [ReturnWarsProcessData::returnXManSeatBattlePVPData](decompiled/770378_ReturnWarsProcessData_returnXManSeatBattlePVPData.c) | [0x770378](evidence/asm/770378.txt) | 988 | 0x40cdb5 | 3 |
| [ReturnWarsProcessData::returnXManVideoBattleData](decompiled/770754_ReturnWarsProcessData_returnXManVideoBattleData.c) | [0x770754](evidence/asm/770754.txt) | 900 | 0x40cee1 | 1 |
| [ReturnWarsProcessData::returnInfoWarPVPData](decompiled/770ad8_ReturnWarsProcessData_returnInfoWarPVPData.c) | [0x770ad8](evidence/asm/770ad8.txt) | 1192 | 0x40cfcd | 3 |
| [ReturnWarsProcessData::returnWarsProcessCountryData](decompiled/770f80_ReturnWarsProcessData_returnWarsProcessCountryData.c) | [0x770f80](evidence/asm/770f80.txt) | 368 | 0x40d125 | 2 |
| [ReturnWarsProcessData::returnWarsPracticeTaskData](decompiled/7710f0_ReturnWarsProcessData_returnWarsPracticeTaskData.c) | [0x7710f0](evidence/asm/7710f0.txt) | 596 | 0x40d1b9 | 1 |
| [ReturnWarsProcessData::getProcessKeyName](decompiled/771344_ReturnWarsProcessData_getProcessKeyName.c) | [0x771344](evidence/asm/771344.txt) | 640 | 0x40dda9 | 21 |
| [ReturnWarsProcessData::demotionEnemy](decompiled/771e64_ReturnWarsProcessData_demotionEnemy.c) | [0x771e64](evidence/asm/771e64.txt) | 452 | 0x4082b5 | 1 |
| [ReturnWarsProcessData::demotionEnemy2](decompiled/772028_ReturnWarsProcessData_demotionEnemy2.c) | [0x772028](evidence/asm/772028.txt) | 500 | 0x4083b1 | 1 |
| [ReturnWarsProcessData::setNextHeroBuffStatusForSelf](decompiled/77221c_ReturnWarsProcessData_setNextHeroBuffStatusForSelf.c) | [0x77221c](evidence/asm/77221c.txt) | 420 | 0x4084c9 | 0 |
| [ReturnWarsProcessData::setNextHeroBuffStatusForEnemy](decompiled/7723c0_ReturnWarsProcessData_setNextHeroBuffStatusForEnemy.c) | [0x7723c0](evidence/asm/7723c0.txt) | 424 | 0x4085b9 | 0 |
| [ReturnWarsProcessData::setTargetsBuffStatusForSelf](decompiled/772568_ReturnWarsProcessData_setTargetsBuffStatusForSelf.c) | [0x772568](evidence/asm/772568.txt) | 460 | 0x4086ad | 17 |
| [ReturnWarsProcessData::setTargetsBuffStatusForEnemy](decompiled/772734_ReturnWarsProcessData_setTargetsBuffStatusForEnemy.c) | [0x772734](evidence/asm/772734.txt) | 460 | 0x4087a5 | 9 |
| [ReturnWarsProcessData::getOneBuffStatus](decompiled/772900_ReturnWarsProcessData_getOneBuffStatus.c) | [0x772900](evidence/asm/772900.txt) | 248 | 0x40889d | 38 |
| [ReturnWarsProcessData::setOneBuffStatus](decompiled/7729f8_ReturnWarsProcessData_setOneBuffStatus.c) | [0x7729f8](evidence/asm/7729f8.txt) | 332 | 0x408925 | 36 |
| [ReturnWarsProcessData::setHeroDataWithIntValue](decompiled/772b44_ReturnWarsProcessData_setHeroDataWithIntValue.c) | [0x772b44](evidence/asm/772b44.txt) | 332 | 0x4089cd | 2 |
| [ReturnWarsProcessData::getSuitOnStatus](decompiled/772c90_ReturnWarsProcessData_getSuitOnStatus.c) | [0x772c90](evidence/asm/772c90.txt) | 248 | 0x408a71 | 2 |
| [ReturnWarsProcessData::checkDeadUserJson](decompiled/772d88_ReturnWarsProcessData_checkDeadUserJson.c) | [0x772d88](evidence/asm/772d88.txt) | 612 | 0x408afd | 2 |
| [ReturnWarsProcessData::setUserSquad_EquipSkill](decompiled/772fec_ReturnWarsProcessData_setUserSquad_EquipSkill.c) | [0x772fec](evidence/asm/772fec.txt) | 1800 | 0x408c41 | 1 |
| [ReturnWarsProcessData::setUserSquad](decompiled/7736f4_ReturnWarsProcessData_setUserSquad.c) | [0x7736f4](evidence/asm/7736f4.txt) | 1788 | 0x4090a5 | 1 |
| [ReturnWarsProcessData::getUserSquadValueInt](decompiled/7745a4_ReturnWarsProcessData_getUserSquadValueInt.c) | [0x7745a4](evidence/asm/7745a4.txt) | 304 | 0x409a01 | 4 |
| [ReturnWarsProcessData::getUserAllAttack](decompiled/7746d4_ReturnWarsProcessData_getUserAllAttack.c) | [0x7746d4](evidence/asm/7746d4.txt) | 268 | 0x409a99 | 2 |
| [ReturnWarsProcessData::isLastFightWin](decompiled/7747e0_ReturnWarsProcessData_isLastFightWin.c) | [0x7747e0](evidence/asm/7747e0.txt) | 104 | 0x409b11 | 16 |
| [ReturnWarsProcessData::returnWarsProcessDataSuccess](decompiled/774848_ReturnWarsProcessData_returnWarsProcessDataSuccess.c) | [0x774848](evidence/asm/774848.txt) | 5016 | 0x40ba21 | 4 |
| [ReturnWarsProcessData::isCanFightAgain](decompiled/775be0_ReturnWarsProcessData_isCanFightAgain.c) | [0x775be0](evidence/asm/775be0.txt) | 60 | 0x409b55 | 3 |
| [ReturnWarsProcessData::returnBloodBattleData](decompiled/775c1c_ReturnWarsProcessData_returnBloodBattleData.c) | [0x775c1c](evidence/asm/775c1c.txt) | 4344 | 0x40d2f1 | 2 |
| [ReturnWarsProcessData::isHaveRewards](decompiled/776d14_ReturnWarsProcessData_isHaveRewards.c) | [0x776d14](evidence/asm/776d14.txt) | 124 | 0x409b81 | 2 |
| [ReturnWarsProcessData::getRewardCards](decompiled/776d90_ReturnWarsProcessData_getRewardCards.c) | [0x776d90](evidence/asm/776d90.txt) | 532 | 0x409bc9 | 1 |
| [ReturnWarsProcessData::updateEnemyPetPos](decompiled/776fa4_ReturnWarsProcessData_updateEnemyPetPos.c) | [0x776fa4](evidence/asm/776fa4.txt) | 468 | 0x409d15 | 1 |
| [ReturnWarsProcessData::getWarsPetSquad](decompiled/777178_ReturnWarsProcessData_getWarsPetSquad.c) | [0x777178](evidence/asm/777178.txt) | 836 | 0x40d9a5 | 8 |
| [ReturnWarsProcessData::getWarsPetSeat](decompiled/7774bc_ReturnWarsProcessData_getWarsPetSeat.c) | [0x7774bc](evidence/asm/7774bc.txt) | 372 | 0x40db2d | 10 |
| [ReturnWarsProcessData::getPetLevelNum](decompiled/777630_ReturnWarsProcessData_getPetLevelNum.c) | [0x777630](evidence/asm/777630.txt) | 316 | 0x409e2d | 1 |
| [ReturnWarsProcessData::getPetBossIndex](decompiled/77776c_ReturnWarsProcessData_getPetBossIndex.c) | [0x77776c](evidence/asm/77776c.txt) | 248 | 0x40dbf1 | 7 |
| [ReturnWarsProcessData::returnWarsProcessTeamData](decompiled/777864_ReturnWarsProcessData_returnWarsProcessTeamData.c) | [0x777864](evidence/asm/777864.txt) | 448 | 0x40dcd9 | 1 |
| [BSInputStream::readChar](decompiled/97d978_BSInputStream_readChar.c) | [0x97d978](evidence/asm/97d978.txt) | 24 | 0x50eb71 | 9 |
| [BSInputStream::readShort](decompiled/97d990_BSInputStream_readShort.c) | [0x97d990](evidence/asm/97d990.txt) | 56 | 0x50eb7d | 0 |
| [BSInputStream::readInt](decompiled/97d9c8_BSInputStream_readInt.c) | [0x97d9c8](evidence/asm/97d9c8.txt) | 96 | 0x50eb95 | 2618 |
| [BSInputStream::readUTF](decompiled/97da28_BSInputStream_readUTF.c) | [0x97da28](evidence/asm/97da28.txt) | 56 | 0x50ebc3 | 171 |
| [BSInputStream::readCCString](decompiled/97da60_BSInputStream_readCCString.c) | [0x97da60](evidence/asm/97da60.txt) | 256 | 0x50ebe3 | 57 |
