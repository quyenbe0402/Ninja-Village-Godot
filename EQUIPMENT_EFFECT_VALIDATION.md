# BÁO CÁO KIỂM CHỨNG HIỆU ỨNG TRANG BỊ CHO 71 KỸ NĂNG

Ngày: 2026-12-20 · Phạm vi: `research/phase03-c81/godot/`

## 1. Phạm vi và phương pháp

- 71 kỹ năng trực tiếp phụ thuộc trang bị: **Type 2 = 48 kỹ năng**, **Type 22 = 23 kỹ năng** (lọc `inDirectCollection = true` trong `SKILL_DATABASE_C81.json`).
- Dữ liệu trang bị thật: `godot/data/EQUIPMENT_DATA.json` (94 item, lấy nguyên từ `03-godot/data/EquipmentInfo_En.json`).
- Test: `godot/tests/equipment_effect_validation.gd`, chạy trực tiếp engine GDScript `EXPERIMENTAL`, 1 vòng, `BASE_POWER = 10000`, RNG scripted = 0 để mọi roll xác suất đều thành công (kiểm tra cả hiệu ứng khi chắc chắn kích hoạt).
- Kết quả thô: `review/phase03-2-runtime-corrections/logs/EQUIPMENT_EFFECT_RESULTS.json` (71 bản ghi, mỗi kỹ năng có 5 kịch bản).

### Trang bị dùng trong kiểm thử
| Mức | Item | `eattack + edefense` |
|---|---|---:|
| Không trang bị | `[]` | 0 |
| Thấp | #32 Golden Armguard | 1 |
| Cao | #88 Truth-Seeking Balls | 713 |

### 5 kịch bản so sánh
1. `none`: attacker `[]`, defender `[]`.
2. `low`: attacker `[32]`, defender `[]`.
3. `high`: attacker `[88]`, defender `[]`.
4. `attacker_low_defender_high`: attacker `[32]`, defender `[88]`.
5. `attacker_high_defender_low`: attacker `[88]`, defender `[32]`.

Đo BP sau 1 vòng từ `skill.experimental.action` và `finalState`.

## 2. Kết quả tổng hợp

- **71/71 kỹ năng phản ứng với trang bị** (`respondsToEquipment = true`).
- **Không có trang bị**: cả 71 kỹ năng thay đổi BP = 0 (vì `gearPower = 0`).
- **Type 2 (48/48)**: tăng BP của chính người dùng.
  - Low (gearPower 1): delta `+0.32` đến `+0.80`.
  - High (gearPower 713): delta `+228.16` đến `+570.40`.
  - Enemy BP không đổi trong mọi kịch bản.
- **Type 22 (23/23)**: giảm BP của địch hiện tại.
  - Low (gearPower 1): delta `-0.30` đến `-0.90`.
  - High (gearPower 713): delta `-213.90` đến `-641.70`.
  - BP của người dùng không đổi trong mọi kịch bản.

Ví dụ:
| Skill | Type | `y` | None (ally / enemy delta) | High (ally / enemy delta) |
|---|---|---:|---|---|
| 21043 Kaze n. Y. | 2 | 50 | 0 / 0 | +356.5 / 0 |
| 21011 Goemon | 22 | 64 | 0 / 0 | 0 / -456.32 |

Công thức quan sát được trong runtime hiện tại: `delta = ± floor/float(y% × gearPower)` theo policy hiện có; dữ liệu `y` là `VERIFIED_DATA`, cách áp dụng là `EXPERIMENTAL/INFERRED` (đã ghi nhãn trong code và báo cáo từ Phase 03.1).

## 3. Type 22 dùng trang bị của ai?

Kết quả đo có đối chứng:
- So `none` (không ai có trang bị) với `high` (chỉ attacker có item #88): cả 23/23 skill Type 22 đổi kết quả → **attacker gearPower có ảnh hưởng**.
- So `high` (attacker #88, defender không có) với `attacker_high_defender_low` (attacker #88, defender #32): **không skill nào thay đổi** → **defender gearPower không ảnh hưởng** trong runtime hiện tại.
- Tổng hợp: `attackerOnly = 71/71` (Type 2: 48, Type 22: 23), `defenderOnly = 0`, `both = 0`, `neither = 0`.

Nguyên nhân mã: `SkillEngine._basis_value("gear_power")` đọc `ctx.get("gearPower")`; `BattleSimulator._ctx_for()` gán `gearPower` từ **actor** (`actor.get("gearPower")`). Vì vậy cả Type 2 và Type 22 đều dùng trang bị của người kích hoạt skill.

**Nhãn bằng chứng:** kết quả đo runtime là `VERIFIED_CODE/EXPERIMENTAL` cho hành vi hiện tại; nhưng **quyền sở hữu trang bị (attacker hay defender) và công thức gốc của game chưa được xác minh** → giữ nhãn `INFERRED`. Không thay đổi engine trong Phase 03.2.

## 4. Hồi quy
- Không sửa logic engine; differential JS↔GDScript vẫn `1200/1200` khớp (26/26 type, 498/498 skill).
- 71/71 kỹ năng chạy không lỗi, không có trường hợp nào không phản ứng trang bị.

## 5. Giới hạn
- Chỉ kiểm tra 1 vòng, 1 attacker vs 1 defender, `gearPower` truyền trực tiếp (không qua UI) và roll xác suất luôn thành công.
- Một số kỹ năng có xác suất <100%; test cố định roll thành công để đo hiệu ứng, không đo tần suất kích hoạt thực tế.
- `gearPower = sum(eattack + edefense)` vẫn là policy `INFERRED` từ Phase 03.1, không phải công thức gốc đã xác minh.
