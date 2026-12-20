# KNOWN_BUGS — Lỗi đã biết và trạng thái

Ngày: 2026-12-20. Không có test nào fail trong lần chạy lại; các mục dưới đây là lỗi lịch sử đã sửa, lỗi tiềm ẩn và giới hạn đã biết.

## 1. Lỗi P0/P1 đã sửa (theo hồ sơ review)

| ID | Lỗi | Phase sửa | Trạng thái | Bằng chứng |
|---|---|---|---|---|
| P0-1 | Trùng `instanceId` giữa ID ngầm và ID tường minh (ví dụ `{id:"x"}` và `{heroId:"y", instanceId:"x"}`) | 02.2 | ĐÃ SỬA — đặt trước ID tường minh 2 phe rồi mới sinh ID ngầm | `HARD-01`, `REVIEW_FIXES.md` |
| P0-2 | Hai hành động lịch trùng cùng unit/round đều chạy | 02.2 | ĐÃ SỬA — validate toàn bộ schedule; từ chối trùng; extra action phải khai báo `extraAction:true` + lý do | `HARD-02` |
| P1-1 | Nhận power âm, unit chết còn power dương, maxRounds 0/thập phân, side sai | 02.2 | ĐÃ SỬA — validate input trước log/RNG/state | `HARD-03`, `P1-*` |
| P1-2 | Audit xuyên vòng báo dương tính giả | 02.2 | ĐÃ SỬA — yêu cầu đúng nguồn/mục tiêu/thứ tự/vòng hệ quả; thêm `sourceSkillId`, `sourceRound` | `HARD-04`, `HARD-04B` |
| R-1 | Coverage nhiều lượt gộp `trigger.start` với áp dụng thật (498/498 gây hiểu nhầm) | 02.1 | ĐÃ SỬA — tách định nghĩa; yêu cầu `skill.action.result` thật; `MULTI_TURN_COVERAGE_CORRECTED.json` | COVER-01 |
| R-2 | Trùng `id` đơn vị làm 1 unit hành động 2 lần | 02.1 | ĐÃ SỬA — thêm `heroId/instanceId/side/rootId`, dùng `instanceId` | ID-01..04 |
| R-3 | `copiedNinjutsu` bị tiêu thụ trước khi kiểm tra `seal` | 02.1 | ĐÃ SỬA — chọn skill không mutate; chỉ tiêu thụ khi thực thi | STATUS-01, STATUS-04 |
| R-4 | Skill 21174 không hỗ trợ vẫn tiêu thụ `ninjutsuNegated` | 02.1 | ĐÃ SỬA — kiểm tra eligibility trước trạng thái chặn | STATUS-02/03/05 |
| R-5 | Skill revive/Naruto thiếu mục tiêu vẫn chạy RNG, tiêu thụ copiedNinjutsu | 02.1 (do stress) | ĐÃ SỬA — `_missingRequiredTarget` chặn trước điều kiện/RNG | STATUS-04, stress 10k |
| R-6 | 1.737 ID ngoài direct lọt nhánh thử nghiệm | 02 | ĐÃ SỬA — chặn theo registry trước RNG/state | R01–R03, R14, audit 5.979 |
| R-7 | Tsunade 10106/15106 nhận nhầm là Naruto | 02 | ĐÃ SỬA — chỉ `isNaruto === true` | R04, R05, SIM-10 |
| R-8 | Object đầu vào ghi đè dữ liệu chuẩn | 02 | ĐÃ SỬA — luôn tra canonical ID | R03 |
| R-9 | Log lịch sử bị sửa khi poison/buff đổi | 02 | ĐÃ SỬA — `structuredClone` snapshot | R06, R07 |
| R-10 | Replay/phase/thiếu skill/hiển thị VN 38 | 02 | ĐÃ SỬA — validate đầu vào, chặn sai phase, giữ 2 dấu `%`, log ID thiếu | R08–R12 |
| R-11 | Tham chiếu skill / RNG > 2^32 | 02 | ĐÃ SỬA — kiểm tra hai chiều, giới hạn an toàn | R15, R16 |
| R-12 | Thiếu phân biệt blocked/applied/triggered | 02 | ĐÃ SỬA — thêm outcome/didApply/bộ đếm, giữ mảng `applied` tương thích | SIM-03..18 |

## 2. Lỗi/giới hạn tiềm ẩn còn mở (không phải regression)

1. **0/498 kỹ năng có hành vi gốc xác minh** — mọi luật hiệu ứng là mô phỏng `EXPERIMENTAL_ONLY`; có thể sai khác game gốc. Đây là giới hạn cốt lõi, không thể "sửa" nếu không có server/công thức gốc.
2. **Type 13 A/B**: 63 ID loại 13 có `y>0, z=0`; chưa xác định công thức nào đúng; mặc định mô hình B (`z`).
3. **Type 42**: chỉ nhận Naruto đánh dấu `isNaruto === true` / Sasuke commem; các biến thể khác UNKNOWN.
4. **Thứ tự trigger/death/simultaneous elimination**: policy mô phỏng, chưa xác minh; hòa khi hai bên cùng chết quy ước `draw`.
5. **Differential test chỉ so JS reference với GDScript port** (cùng logic) — không chứng minh đúng game gốc.
6. **Chưa có Android integration test cho BattleLab hiện tại** — UI smoke chạy headless trên PC.
7. **Legacy 03-godot/export_presets.cfg** dùng package `com.ninjavillage.rebuild`, ký debug; APK legacy 1.0.6 không phải bản BattleLab.
8. **Docs phân mảnh**: README gốc mô tả nhánh remake 03-godot, không mô tả runtime BattleLab hiện tại; dễ gây hiểu nhầm khi review.
9. **Dữ liệu trùng bản copy**: `godot/data/*.json` và `research/phase03-c81/*.json` trùng nội dung; nếu sửa một bên dễ lệch.
10. **Không có package.json/requirements/version pin** — khó tái lập môi trường Node/Python chính xác (chỉ ghi trong báo cáo: Node 24.22.3, Python 3.14.4, Godot 4.8).
11. **Không kiểm tra hiệu năng** với trận lớn (32v32) hoặc tải dữ liệu trên thiết bị Android yếu.
12. **Không có save/load trận dở**, không replay lại từ file lưu; history chỉ lưu tóm tắt/frames.

## 3. Ghi chú

- `research/phase03-c81/FAILED_SEEDS.json`: failedCount = 0 (10.000 seed).
- `research/phase03-c81/EXPANDED_FAILED_SEEDS.json`: failedCount = 0 (12.000 seed).
- Nếu review phát hiện lỗi mới, nên ghi vào phase kế tiếp và giữ nguyên mốc hiện tại theo đúng nguyên tắc dự án.
