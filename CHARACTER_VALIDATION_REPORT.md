# BÁO CÁO G10/G11 — ĐIỀU KIỆN NHÂN VẬT, OVERRIDE RÕ RÀNG VÀ KIỂM TRA DỮ LIỆU ĐỘI HÌNH

Ngày: 2026-12-20 · Phạm vi: `research/phase03-c81/godot/`

## 1. G10 — Override boolean rõ ràng

### 1.1 Lỗi baseline
`AppState._unit_from_entry()` chỉ làm:
```gdscript
if entry.get("isNaruto") == true: unit["isNaruto"] = true
if entry.get("isCommemSusanooSasuke") == true: unit["isCommemSusanooSasuke"] = true
```
Vì vậy giá trị `false` bị bỏ qua: hero `10142` với `isNaruto=false` vẫn trả `true`; hero `15117` với `isCommemSusanooSasuke=false` vẫn trả `true`.

### 1.2 Đã sửa
Mọi cờ boolean rõ ràng (`true` **và** `false`) được ưu tiên hơn giá trị suy diễn:
- `isNaruto`: dùng `entry["isNaruto"]` nếu có; nếu không có mới suy diễn.
- `isCommemSusanooSasuke`: dùng `entry["isCommemSusanooSasuke"]` nếu có; nếu không có mới suy diễn.
- `gender`: dùng `entry["gender"]` nếu có (`"M"`/`"F"`); nếu không có mới lấy từ dữ liệu form.
- Giá trị override sai kiểu bị từ chối bằng lỗi có cấu trúc `invalid_identity_override` / `invalid_gender_override`; không tự động ép kiểu.

Kết quả kiểm thử:
| Ca | Kỳ vọng | Thực tế |
|---|---|---|
| Hero 10142, `isNaruto=false` | `false` | `false` |
| Hero 10142, không override | `true` (tên "Naruto") | `true` |
| Hero 15117, `isCommemSusanooSasuke=false` | `false` | `false` |
| Hero 15117, không override | `true` | `true` |
| Hero 10100, `isNaruto=true` | `true` | `true` |
| Hero 10100, `gender="F"` | `false` (override) | `F` |

### 1.3 Rà soát suy diễn danh tính — nhãn `INFERRED`, có phần chưa giải quyết
- **Naruto**: chỉ suy diễn từ `name` của form có chứa `"naruto"` (không phân biệt hoa thường). Có 22 form như vậy: 10142, 10218, 10301, 10315, 10321, 11142, 11218, 11301, 11315, 11321, 12142, 15142, 15218, 15376, 15416, 15468, 16142, 16218, 16376, 16416, 16468, 17142.
- **Đã bỏ suy diễn theo skill type 42.** Sở hữu skill type 42 không chứng minh là Naruto. Có 4 form sở hữu type 42 nhưng **không** phải Naruto theo tên:
  - `15343` Father&Son (skill 21409, 21410)
  - `15346` Fire&Wind (skill 21410, 21068)
  - `16343` Father&Son (tiến hoá của 15343)
  - `16346` Fire&Wind (tiến hoá của 15346)
  - Hiện các form này nhận `isNaruto=false` trừ khi có override `true`. **UNRESOLVED**: ngữ nghĩa gốc của điều kiện "Naruto" trong game chưa được xác minh; các form này cần review thủ công nếu điều kiện gốc áp dụng cho "Father&Son"/"Fire&Wind".
- **Commemorative Susanoo Sasuke**: suy diễn khi form dùng skill `22348` hoặc thuộc chuỗi tiến hoá gốc `15117` (`15117 -> 16117 -> 17117`). Có đúng 3 form dùng skill 22348: 15117, 16117, 17117. **UNRESOLVED**: các form Sasuke khác (S. Sasuke, 6P Sasuke, K. Sasuke, C.S. Sasuke, ...) không được đánh dấu vì không có bằng chứng skill/chuỗi 15117; điều kiện gốc chưa xác minh.
- **Gender**: dữ liệu form có `gender=1` (729 form) → `"M"`, `gender=0` (144 form) → `"F"`; không có form thiếu/sai giá trị. Đây là đọc trực tiếp dữ liệu gốc (`VERIFIED_DATA` cho trường, ánh xạ nhãn là `INFERRED`).

## 2. G11 — Kiểm tra dữ liệu nhân vật không hợp lệ

### 2.1 Nguyên nhân baseline
Hero `999999` không có trong `CardDatabase` nhưng `_unit_from_entry()` vẫn tạo unit với `power = 100.0` (fallback bịa), `name = "999999"`, không skill. Không có kiểm tra cấp độ, trang bị, tiến hoá, formation hỏng.

### 2.2 Đã triển khai
- `AppState.validate_formation(formation) -> {ok, errors}` trả danh sách lỗi có cấu trúc `{code, path, message, value?}`. Hàm thuần, không đụng RNG/log/state.
- `AppState.scenario_from_formation()` từ chối formation lỗi: trả `status="INVALID_FORMATION"`, `allies=[]`, `enemies=[]`, `validationErrors=[...]`; không tạo unit giả, không tạo BP giả.
- `AppState.run_battle()` kiểm tra `validate_scenario()` **trước** `engine_root.reset()`, trước mọi thao tác RNG/log; trả `status="INVALID_FORMATION"` + `errors`.
- `team_formation.gd`: chặn `_start_battle()` và `load_formation()` nếu dữ liệu không hợp lệ; hiển thị mã lỗi trên status label. `battle_screen.gd` hiển thị mã lỗi nếu nhận scenario lỗi.
- `load_formations()` / `load_history()` / `load_settings()`: JSON hỏng được ghi nhận bằng lỗi có cấu trúc trong `storage_errors` (ví dụ `corrupted_saved_formations`), không crash.
- Form đã lưu hỏng (ví dụ entry hero 999999) vẫn nạp được để kiểm tra nhưng bị `validate_formation()` từ chối khi dùng hoặc khi bắt đầu trận.

### 2.3 Các mã lỗi và quy tắc
| Mã lỗi | Điều kiện |
|---|---|
| `corrupted_formation` | Formation không phải object. |
| `missing_side` / `invalid_side` / `empty_side` / `too_many_units` | Thiếu phe, sai kiểu, rỗng, hoặc >32 unit/phe. |
| `corrupted_formation_entry` | Entry không phải object. |
| `missing_hero_id` | Thiếu/để trống `heroId`. |
| `unknown_hero_id` | `heroId` không có trong 873 form gốc (ví dụ `999999`). |
| `invalid_evolution_reference` | `rootHeroId` không tồn tại/không khớp gốc tiến hoá, hoặc `stageIndex` âm/ngoài chuỗi/không trỏ đúng `heroId`. |
| `invalid_equipment_list` | `equipment` không phải array. |
| `invalid_equipment_reference` | ID trang bị không phải số nguyên dương hoặc không có trong 94 item gốc (ví dụ `999999`). |
| `invalid_level` | Thiếu, không phải số nguyên, <1 hoặc >99 (giới hạn UI hiện tại; chưa có bằng chứng max level gốc khác). |
| `invalid_instance_id` / `duplicate_instance_id` | `instanceId` rỗng hoặc trùng. |
| `invalid_max_rounds` | `maxRounds` không phải số nguyên 1..100. |
| `invalid_identity_override` / `invalid_gender_override` | Override sai kiểu/giá trị. |
| `corrupted_saved_formations` / `corrupted_history` / `corrupted_settings` | File lưu trữ hỏng. |

### 2.4 Kiểm thử
`godot/tests/app_state_tests.gd` (194 check, 0 lỗi) phủ:
- 17 ca formation không hợp lệ (missing/unknown hero, evolution root/stage/negative, equipment reference/list, level 0/100/chữ/thiếu, side rỗng/sai kiểu, entry hỏng, trùng instanceId, maxRounds 0): mỗi ca đều trả mã lỗi đúng, scenario rỗng, battle `INVALID_FORMATION`, **RNG draws, event log và seed không đổi**.
- Scenario tự dựng có `heroId=999999` cũng bị từ chối, RNG/log không đổi.
- Formation đã lưu bị hỏng: `load_formations()` ghi `corrupted_saved_formations`; entry hero 999999 bị `validate_formation()` từ chối.
- Formation hợp lệ (10100 + 11100 stage 1 level 17 equipment 60 vs 10101) qua kiểm tra, giữ đúng hero/stage/level/gearPower/BP.
- Runtime probe: G10 resolved, G11 resolved (`999999` → `unknown_hero_id`, rỗng → `missing_hero_id`, `unitsBuilt=0`, RNG/log unchanged).

## 3. Giới hạn
- Giới hạn level 99 theo UI hiện tại; chưa xác minh giới hạn level gốc của C 8.1.
- Danh sách form Naruto / Sasuke ở mục 1.3 là suy diễn từ dữ liệu hiện có và cần đối chiếu thêm nếu có bằng chứng client/server gốc.
