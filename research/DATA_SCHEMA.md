# Bảng dữ liệu và kiểu trường

**VERIFIED** — [tables.tsv](evidence/tables.tsv) liệt kê kiểu, số mục cấp đầu và khóa mẫu của các bảng JSON đã đọc. Cột khóa dựa trên bản ghi đầu, không phải ràng buộc cho toàn bộ bảng. [Mẫu trích A](evidence/A-examples.json) bảo toàn kiểu chuỗi và số trong JSON. [Ánh xạ đường dẫn và hash](evidence/A-map.tsv).

## A · resource/json

| Bảng | Số mục cấp đầu | Trường có bằng chứng |
|---|---:|---|
| NinjiaInfo_En | 211 | nid, nstar, ntype, nattack, ndefense, các trường growing, nskill1/2, ngroupskill1…4 |
| EquipmentInfo_En | 94 | eid, etype, eattack, edefense, stonetype, stonepoint, actninja1id…4id |
| GroupSkill_En | 183 | khóa ninja → gskills → ID duyên → gstype, gsnid1…7, gsbeast1/2, gsequipid1/2, gsattadd, gsdefadd |
| NinjiaSkillInfo_En | 199 | khóa ninja → nname và các khóa ID skill → sname, slevel, stype, sinfo, seffect |
| Beast_En | 10 | bid, btype, binfo, blevel_1… là văn bản mô tả |
| Animation_En | 270 | ID → tên, uri, frame, kích thước, scale, âm thanh |
| StringResources_En | 1 243 | khóa → chuỗi bản địa hóa. [Trích hướng dẫn](evidence/A-text.json) |
| battleSample | 34 | khóa cấp đầu của một mẫu, không phải 34 trận |

**VERIFIED** — [JsonComment.txt](work/A-resolved/resource/json/JsonComment.txt) dòng 1–7, 41–50, 91–109 và 130–140. ntype ghi 1 Hỏa, 2 Phong, 3 Thủy, 4 Lôi, 5 Thổ, 6 Toàn. btype có 0 không hệ và 1–5 như trên. stonetype 0 không cộng, 1 công, 2 thủ, 3 xác suất nhẫn thuật. Đây là nghĩa trong tài liệu đóng gói. Không áp mã số này cho B.

**VERIFIED** — [BattleScreen.start 987643](evidence/A-battle.tsv) tách danh sách bằng dấu chấm phẩy và tách trường bằng gạch dưới. a và d lần lượt là đội công, thủ. Các chỉ số 0…6 lần lượt là NinjiaAutoId, NinjaId, NinjaLevel, NinjaAttribute, NinjaBlood, IsSuper, NinjaStarGradeLevel. Tên và số sao còn tra theo NinjaId. Ví dụ [mẫu](evidence/A-sample.json) `109358_21_39_3_1961_0_0` phân biệt ID bản sao 109358 với ID mẫu 21. ab/db dùng BeastId và BeastLevel. Không nhầm NinjaBlood dùng trong trình phát với một chỉ số HP độc lập đã được xác minh.

## B · Dữ liệu động và bảng tĩnh

**VERIFIED** — Theo [0x76d0b4](decompiled/76d0b4_ReturnWarsProcessData_getWarsProcessData.c) và [ánh xạ chuỗi](evidence/literals.tsv):

- `attacker_status[]` và `defender_status[]` cùng lưu card_id, card_index, card_style, card_level, **card_attack**, starStep, renewal_times, suitOn. Không đổi tên card_attack phía thủ thành card_defense.
- `attacker_pets[]`, `defender_pets[]` gồm monster_index, monster_level, monster_is_main. Buildings mỗi bên gồm building_index, building_level, building_mode.
- `process[]` có mảng và các nhóm tách khóa attacker/defender. Giữ chính tả heros_in_phass và chữ hoa thường của các khóa khi đối chiếu [protocol](BATTLE_PROTOCOL.md).

**VERIFIED** — [NJHero 0x5275d8](evidence/asm/5275d8.txt) và các dòng 5275d8 của [literals](evidence/literals.tsv) tham chiếu card_pos0…7, card_atk_plus, card_def_plus, activate_atk/def, trans_atk/def, renewal_times. [0x50d750–0x50d768](evidence/asm/50d664.txt) dùng bước 0x160 byte và chỉ số vị trí trừ 1. **INFERRED** — Đây là kích thước phần tử NJHero của vector tại đường truy cập ARM64 này. Không suy ra bố cục ARMv7 hoặc giới hạn 8 ninja từ số khóa card_pos.

**VERIFIED** — [0x4fb8d0](decompiled/4fb8d0_ReturnBaseData_getCurrentLevelMaxHeroSlots.c) lấy cấp người chơi, tra getLevelJson(level−1) rồi heroSlots. [gamebase.json](work/B/assets/metafile/gamebase.json) có heroStyleBaseOn, monsterStyle, heroCardForces, bossPetIndex. [106 dòng quan hệ](evidence/B-style.json) không lặp cặp đầu vào. **UNKNOWN** — Không tìm thấy bộ giá trị heroSlots, atkGrowth, rebirthBasisCoefficient, starStepEffect hoặc suitEffectInfo qua tìm khóa nguyên văn trong các JSON rời dưới assets B. Xem [kết quả dò](evidence/B-keys.tsv). Không kết luận chúng chắc chắn được tải từ mạng.
