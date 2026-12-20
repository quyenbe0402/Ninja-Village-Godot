# Báo cáo định danh đơn vị — Phase 02.1

Ngày: 2026-12-19. Phạm vi: `engine/battle_sim.mjs`, `engine/skill_engine.mjs`, `engine/buffs.mjs`. Tất cả luật mô phỏng là `EXPERIMENTAL_ONLY`; công thức gốc C 8.1 vẫn `UNKNOWN`.

## 1. Mô hình định danh

Mỗi đơn vị tham chiến có bốn trường định danh tách biệt:

| Trường | Ý nghĩa | Quy tắc |
|---|---|---|
| `heroId` | ID định nghĩa nhân vật | Lấy từ `heroId`/`characterId`/`cardId`/`id` đầu vào; giữ kiểu chuỗi |
| `instanceId` | ID duy nhất của người tham chiến trong trận | Nếu khai báo tường minh phải duy nhất toàn trận; nếu không, tự cấp từ `id`, trùng thì thêm `#2`, `#3`... |
| `side` | Phe sở hữu | `allies` hoặc `enemies` |
| `rootId` | Dòng gốc chung của nhân vật | Mặc định bằng `heroId`; dùng cho điều kiện trùng nhân vật (loại 4) |

Trường `id` cũ được giữ như bí danh tương thích Phase 02. Log và sự kiện chiến đấu dùng `instanceId` cho actor, target, chết, hồi sinh, trigger, buff và next-turn debt.

## 2. Quy tắc từ chối tham chiếu mơ hồ

- Hai đơn vị (cùng phe hoặc khác phe) khai báo cùng `instanceId` tường minh → ném lỗi `ambiguous duplicate instanceId` trước RNG/log/mutation.
- Schedule dùng `unitId` trùng `id` cũ của nhiều đơn vị → ném lỗi `ambiguous actor reference`; phải dùng `instanceId` duy nhất (ví dụ `x#2`).
- Schedule dùng `instanceId` duy nhất hợp lệ → chạy đúng một đơn vị.
- Bộ lập lịch tự động tạo `unitId` nội bộ bằng `instanceId`, nên nhiều bản sao cùng nhân vật cùng hành động độc lập.

## 3. Các đường dữ liệu đã chuyển sang `instanceId`

- `prepareUnits`: gán `heroId`, `instanceId`, `side`, `rootId`; kiểm tra trùng tường minh; chuẩn hóa power hữu hạn, BP 0 là chết.
- `_actionsForRound`, `_resolveActor`: actor theo `instanceId`; từ chối tham chiếu mơ hồ.
- `_collectDeath`, `_drainDeaths`, `_enqueueTrigger`: chết/trigger theo `targetInstanceId`/`instanceId`; khóa chống trigger trùng dùng `instanceId`.
- `BuffManager`: log `buff.apply/remove/tick/expire` dùng `unit.instanceId`.
- `SkillEngine._applyAction`: target/action/death/revive log dùng `instanceId` (có cả `targetUnitId`, `targetInstanceId`).

## 4. Phạm vi kiểm thử

| Tình huống | Test | Kết quả |
|---|---|---|
| Hai bản sao cùng phe, lập lịch tự động | ID-01 | Mỗi đơn vị hành động một lần; `unitId` là `x`, `x#2`; power 1600/1600 |
| Hai bản sao khác phe, chết/ngắn | ID-02 | Chỉ đơn vị đúng chết; `targetInstanceId` là `x`; đơn vị khác còn sống |
| Hai bản sao cùng phe, hồi sinh | ID-02 | `x#2` hồi sinh đúng `x`; không nhầm bản sao |
| Cùng `rootId`/`heroId`, khác giai đoạn tiến hóa | ID-03 | Hai đơn vị độc lập, power khác nhau |
| Passive loại 42 trên hai Naruto trùng `id` | ID-03 | Cả hai nhận trigger với `unitId` `naruto`, `naruto#2`; cả hai có berserk/immune |
| `instanceId` tường minh trùng | ID-04 | Ném lỗi trước mutation/RNG |
| Schedule dùng `id` trùng | ID-04 | Ném lỗi `ambiguous actor reference` |
| Schedule dùng `instanceId` duy nhất `x#2` | ID-04 | Chỉ `x#2` hành động; `x` giữ nguyên power |
| Stress 10.000 seed | `scripts/phase02_1_stress.mjs` | 1.112 ca trùng cùng phe, 1.110 ca trùng khác phe, 1.113 ca khác giai đoạn tiến hóa; 0 lỗi |

## 5. Giới hạn / điều chưa xác minh

- Thứ tự chọn actor/target và cách server C 8.1 cấp ID đơn vị trong trận là `UNKNOWN`.
- Quy ước tự sinh `#2`, `#3` là chính sách mô phỏng, không phải quy tắc gốc.
- Stress không tạo `instanceId` tường minh trùng (đã kiểm riêng bằng test ID-04); không có trận C 8.1 thật để đối chiếu.
