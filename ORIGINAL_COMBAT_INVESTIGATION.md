# ĐIỀU TRA CƠ CHẾ CHIẾN ĐẤU GỐC (G1)

Ngày: 2026-12-20 · Không thay đổi engine trong Phase 03.2.

> **Nguồn gốc (G12):** trận mẫu 14 vòng là log của **APK A — Ninja Coming 1.0.6 (Egret/JS)**, không phải APK C 8.1. Video là bằng chứng **liên phiên bản** (`OBSERVED_LOW`), không phải xác minh trực tiếp C 8.1. Dữ liệu kỹ năng `SKILL_DATABASE_C81.json` đến từ APK C 8.1 nhưng client C 8.1 không có công thức mô phỏng trận và repo không có battle log C 8.1. Chi tiết: `COMBAT_EVIDENCE_PROVENANCE.md`.

## 1. Nguồn đã xem xét

- Video gameplay gốc cục bộ trong `00-nguon/` (8 file MP4, có SHA-256/kích thước/FPS trong `research/phase01/evidence/video/sources.tsv`):
  `- Ninja Village.mp4`, `Beautiful Mei Terumi...mp4`, `COME BACK IS NOT REAL...mp4`, `NINJA VILLAGE GAMEPLAY...mp4`, `NINJA VILLAGE WINDOWS PHONE - WTF SAKURA...mp4` (2 bản), `Pocket Ninja Gameplay - Naruto RPG Android.mp4`, `YTSave...Ninja-Village-UWP...mp4`.
- Bảng ghi chép thủ công từ các video: `research/phase01/VIDEO_EVIDENCE.tsv` — 105 quan sát, trong đó **84 cặp giao tranh đọc được** và 21 sự kiện khác (buff, steal, revival, restraint, post_zero, transfer, mixed).
- Log trận mẫu **APK A (Ninja Coming 1.0.6)**: `research/phase01/evidence/A/battleSample.json` — 7 ninja tấn công vs 8 ninja phòng thủ, **14 vòng, 39 hành động**; nguồn A được xác nhận bởi `research/phase01/evidence/sources.tsv` và `research/phase01/BATTLE_REPLAY_REPORT.md`; trace đã phân tích: `research/phase01/evidence/events.tsv`, `trace.json`, `research/phase02/evidence/trace.json`.
- APK B (`com.dygame.hzyz.apk`): chỉ dùng đối chiếu độc lập (`research/phase01/evidence/B/`), không phải nguồn trận mẫu.
- APK C 8.1 (`com.pn.web-8.1.apk`): nguồn dữ liệu kỹ năng/trang bị C 8.1 và mã client ARM64 (`libgame.so`); không có battle sample/log C 8.1 trong repo.
- Nghiên cứu trước: `research/phase01/COMBAT_FORMULA_VERIFICATION.md`, `BATTLE_REPLAY_REPORT.md`, `MASTER_GAME_SPEC.md`, `UNKNOWN_MECHANICS_UPDATED.md`; `research/phase02/MASTER_GAME_SPEC.md`, `COMBAT_SANDBOX_REPORT.md`, `evidence/sandbox.json`, `teams.json`, `tools/combat.py` (tất cả dựa trên APK A 1.0.6).
- Dữ liệu mô tả kỹ năng gốc `SKILL_DATABASE_C81.json` / bảng mô tả từ APK C 8.1 (không có công thức server).

Không mở/giải dịch lại APK, không liên hệ server ngoài. Video được đối chiếu qua bảng ghi chép thủ công có sẵn (không trích xuất lại toàn bộ video).

## 2. Kết luận theo từng câu hỏi

| Câu hỏi | Kết luận | Bằng chứng | Mức |
|---|---|---|---|
| Tuần tự 1v1 hay theo đội? | Tuần tự từng cặp đơn vị đầu hàng (front unit). Dự bị giữ nguyên BP đến khi vào hàng. | Trace vòng 1: 109358 (1961) vs 105203 (1373); các unit dự bị không đổi; `d:out:105203` → 144944 vào thay. | `VERIFIED_DATA` mẫu; `INFERRED` cho mọi chế độ |
| BP đối kháng trực tiếp? | Có. Mỗi va chạm opcode 4 trừ cùng một lượng `m = min(BP hiện tại bên công, BP hiện tại bên thủ)` cho cả hai. | 14/14 va chạm trong `contacts.tsv` (APK A 1.0.6) khớp sai số 0; 84/84 cặp video liên phiên bản khớp phép trừ đối xứng. | `INFERRED_VALIDATED` (mẫu APK A) + `OBSERVED` (video liên phiên bản); không phải xác minh trực tiếp C 8.1 |
| Ninja mạnh hơn giữ BP còn lại? | Có. Bên mạnh còn `BP_mạnh − BP_yếu`; bên yếu về 0 và bị loại. | Vòng 1: 2549 vs 1168 → 1381 vs 0. Vòng 10: 713 vs 712 → 1 vs 0. Vòng 14: 925 vs 916 → 9 vs 0. | `INFERRED_VALIDATED` |
| Hai bên đánh đồng thời? | Va chạm cơ bản là đối xứng/đồng thời: cả hai cùng mất `m`, không phải bên này đánh bên kia lần lượt. | Mọi token opcode 4 có hai delta âm bằng nhau, ví dụ `4_1_-1168_-1168_0`. | `INFERRED_VALIDATED` |
| Có pha ordinary attack riêng? | Trong mẫu không có opcode ordinary-attack riêng ngoài opcode 4; opcode 4 là va chạm cơ bản cuối vòng sau kỹ năng during-battle. Quy tắc `min` là ứng viên tốt nhất cho va chạm cơ bản; chưa tìm thấy công thức attack thường khác. | Opcode mẫu: 1=5, 2=12, 3=6, 4=14, 6=1, 7=1. Mỗi vòng có đúng một opcode 4. | `INFERRED` / `UNKNOWN` |
| Skill kích hoạt trước so BP? | Có với skill during-battle: opcode 2/3 (và 7 hồi sinh ở vòng 4) xảy ra trước opcode 4. | Cả 14 vòng: mọi opcode 2/3 trước opcode 4. Vòng 4: opcode 7 → 2 → 3 → 4. | `VERIFIED_DATA` mẫu |
| Skill kích hoạt sau so BP? | Chỉ thấy skill sau chết (opcode 6) sau va chạm ở vòng 4 bước 6. 13/14 vòng kết thúc ngay sau opcode 4. | `opsAfterClash`: 13 vòng rỗng, 1 vòng `[6]`. | `VERIFIED_DATA` mẫu |
| Ninja bị hạ được thay thế thế nào? | Rời hàng, unit kế tiếp trong hàng thành front. | d:out:105203 → 144944 (876); d:out:144944 → 80477 (1598); vòng 4 thay cả hai bên sau deferred death; vòng 14 bên thủ hết quân. | `VERIFIED_DATA` mẫu |
| BP còn lại chuyển sang trận kế? | Có với unit sống sót tại front. Unit mới vào nhận BP ban đầu trong danh sách, không bị trừ theo unit trước. | 109358 còn 1381 → vòng 2 bắt đầu 1381; còn 58 → vòng 3 bắt đầu 58. 144944 vào vòng 2 với 876. | `VERIFIED_DATA` mẫu |
| Hòa được xử lý thế nào? | `UNKNOWN` cho game gốc. Mẫu không có va chạm cuối cân bằng. Sandbox loại cả hai unit cùng về 0 và trả hòa nếu cả hai hàng rỗng — đây là `REMAKE_DECISION`. | `sandbox.json` vòng 2: 500 vs 500 → loại cả hai; không có log gốc cho hòa cuối. | `UNKNOWN` / `REMAKE_DECISION` |
| Xác định thắng thua? | Bên còn ít nhất một unit thắng. Mẫu `fr=1` (bên công thắng) còn instance 135188, BP 9; bên thủ rỗng. | `battleSample.fr=1`, Phase 01 JS context 983893 ánh xạ `fr` 1/2. Mã hòa cuối `UNKNOWN`. | `VERIFIED_DATA` mẫu |
| Game gốc có giới hạn vòng? | `UNKNOWN`. Trận mẫu kết thúc ở vòng 14 do hết quân thủ, không có dấu hiệu giới hạn vòng. `maxRounds=10` là policy harness `EXPERIMENTAL`, không phải dữ liệu gốc. | `battleSample` r1..r14, bên thủ bị loại ở r14. | `UNKNOWN` |

## 3. Đối chiếu giả thuyết

Chi tiết máy đọc được: `COMBAT_HYPOTHESES.json`.

| ID | Giả thuyết | Kết luận |
|---|---|---|
| H1 | Cộng BP cả đội rồi đối kháng theo đội | **BÁC BỎ** — mẫu chỉ tác động unit đầu hàng; dự bị giữ nguyên |
| H2 | Tuần tự 1v1, trừ `min(BP,BP)` cho cả hai, giữ BP dư, thay unit chết | **ỦNG HỘ** — 14/14 va chạm mẫu APK A 1.0.6, 84/84 cặp video liên phiên bản (không phải bằng chứng trực tiếp C 8.1) |
| H3 | Bên mạnh thắng mà không mất BP | **BÁC BỎ** — bên mạnh luôn mất BP của bên yếu |
| H4 | Bên yếu bị loại, bên mạnh giữ nguyên BP | **BÁC BỎ** — bên mạnh bị trừ `m` |
| H5 | Hai bên đánh đồng thời nhưng mỗi bên mất bằng BP đối phương | **BÁC BỎ** — cả hai mất `min`, không phải BP đối phương |
| H6 | Skill during-battle xảy ra trước va chạm | **ỦNG HỘ** — 14/14 vòng |
| H7 | Skill chỉ xảy ra sau so BP | **BÁC BỎ** cho during-battle; chỉ opcode 6 sau chết ở vòng 4 |
| H8 | Unit chết được thay kế tiếp; BP dư được mang sang trận kế | **ỦNG HỘ** |
| H9 | Cùng về 0 thì loại cả hai; hết cả hai đội là hòa | **CHƯA XÁC MINH GỐC** — `REMAKE_DECISION` trong sandbox |
| H10 | Game gốc có giới hạn số vòng | **KHÔNG RÕ** |
| H11 | Có công thức ordinary attack riêng ngoài va chạm opcode 4 | **CHƯA GIẢI QUYẾT** — không thấy trong mẫu |

## 4. Vì sao runtime hiện tại chạm `max_rounds` 100/100

Runtime `EXPERIMENTAL` chỉ mô phỏng các skill theo mô tả (phần trăm BP hiện tại + roll xác suất) và có giới hạn 10 vòng của harness; **không có bước va chạm cơ bản/ordinary attack**. Với đội 3v3 mặc định, các skill phần trăm không đủ hạ 6 unit trong 10 vòng → cả 100 seed kết thúc `max_rounds`, 0 `unit.death` (bằng chứng: `runtime_probe` G1 và `engine_tests._test_default_3v3_diagnostic`).

## 5. Quyết định triển khai và bằng chứng còn thiếu

- **Không thêm công thức ordinary attack suy đoán vào engine trong Phase 03.2.** Engine hiện tại được giữ nguyên; STRICT vẫn từ chối mô phỏng; kết quả G1 vẫn được ghi nhận trung thực.
- Quy tắc `min` đã có nhãn `INFERRED_VALIDATED` từ Phase 01/02 trên **mẫu APK A 1.0.6** và được 84 cặp video liên phiên bản quan sát củng cố; đây là ứng viên cho lần triển khai có review sau (Phase 03.3 dùng mô hình `SEQUENTIAL_BP_V1`, `EXPERIMENTAL_ONLY`), không phải luật gốc C 8.1 đã xác minh tuyệt đối.
- Bằng chứng còn thiếu: thuật toán sinh trận phía server/client (thứ tự skill, chance thực, chọn mục tiêu, giới hạn vòng), xử lý hòa và mã thắng/hòa, ánh xạ opcode cho video, danh tính nhân vật trong các cặp video, và **mọi battle log của chính APK C 8.1** (repo chỉ có dữ liệu kỹ năng C 8.1).
- Dữ liệu quan sát video: `VIDEO_BATTLE_OBSERVATIONS.json` (84 encounter + 21 sự kiện khác; ghi rõ tên nhân vật/skill là `UNKNOWN`/`NOT_RESOLVED`).
