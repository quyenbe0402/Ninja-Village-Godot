## 21/12/2026 · Tách dự án phục hồi khỏi BattleLab, giữ bằng chứng và mã nghiên cứu

> **Tài liệu lịch sử.** Các chỉ dẫn và trạng thái bên dưới thuộc bản cũ. Xem [phạm vi phục hồi hiện hành](../RESTORATION_BASELINE.md).

# CHANGELOG

## 2026-12-21 — Phục hồi file lưu BattleLab

- Thêm `godot/scripts/save_store.gd` để đọc từng mục, báo vị trí lỗi và lưu qua file tạm cùng thư mục. Kiểm tra số byte UTF-8 trước khi đổi tên.
- Đội hình và lịch sử giữ nguyên thứ tự các mục đọc được. Cài đặt sai kiểu dùng giá trị dự phòng. Ba màn hình báo khi dữ liệu cần phục hồi.
- Lần lưu tiếp theo giữ nguyên bản lỗi dưới đuôi `.corrupt` và so sánh SHA-256 trước khi thay thế. Bản sao trùng tên được đánh số. Lệnh xóa lịch sử có xác nhận không tạo thêm bản sao.
- Kiểm tra hồ sơ người chơi bỏ qua đúng file khóa tạm của Godot ở thư mục gốc. Bất kỳ lỗi script nào trong log đều làm bài kiểm tra thất bại, kể cả khi tiến trình trả về 0.
- Bổ sung 36 kiểm tra trong `godot/tests/app_state_tests.gd`, gồm hồ sơ lỗi một phần, trường lồng sai kiểu, trạng thái giao diện và đường dẫn tạm bị chặn.

## 2026-12-20 — Priority 2 rework round 1 (review findings)

- B1: người đã gục không còn quay lại sân. `BattleReplay.build_frames` ghi nhớ `unit.replaced` (bị loại → người vào thay) và cập nhật cặp active ngay ở frame thay người; các frame `active_pair`/`round.start` về sau có nhắc lại id cũ cũng được ánh xạ sang người vào thay. `battle_arena._view_for` thêm chốt chặn: frame còn ghi tên người đã gục không được kéo thẻ cũ trở lại.
- B2: mọi hiệu ứng (sát thương, kỹ năng, gục, hồi sinh) đi theo `instanceId` qua `_unit_node`/`_unit_center`; ninja không ở cặp active thì nháy chip dự bị của chính nó, không đụng thẻ của đấu sĩ khác. Đòn va chạm chỉ lao tới khi attacker thật sự đang trên sân.
- M1: thêm `tests/battle_playback_tests.tscn` (120 check) chạy vòng phát thật của `battle_screen._process` ở 1x/2x/4x trên V1 và V2, nút Bỏ qua, chuỗi thay người→hết vòng, định tuyến hiệu ứng và thứ tự dự bị.
- M2: danh sách dự bị lọc trước (bỏ người đang đấu và người đã gục) rồi mới đánh số từ 1 và gắn dấu ▶ cho người vào sân tiếp theo; huy hiệu người vào thay là ĐANG ĐẤU.
- M3: thẻ đấu sĩ rộng hơn (0,42 bề ngang, tối đa 310 px), portrait 98 px, chữ tên 17, cấp/sao/kiểu 13, % BP 16, BP số 13, kỹ năng 11, chip dự bị 13, log 13, tiêu đề và banner lớn hơn.
- M4/m4: bỏ loại trừ preview trong `.gitignore` và commit 7 ảnh + 1 MP4; ảnh PNG đúng 720x1280, video 480x854 dài 14,7 s, thêm ảnh thất bại.
- m1: số sát thương lấy mốc cố định lúc va chạm nên không trôi theo đòn lùi; m2: dấu GỤC chuyển xuống dưới portrait, không đè dấu chéo và chữ viết tắt; m3: tool ghi hình ghi thêm 1,8 s sau khi overlay thắng hiện ra.
- Tool ghi hình render vào `SubViewport` 720x1280 nên ảnh giữ đúng kích thước nền tảng dù cửa sổ desktop nhỏ hơn. Không đổi luật chiến đấu, RNG, seed, replay version, file engine hay save người chơi.

## 2026-12-20 — Phase 03.3 G19 rework: SEQUENTIAL_BP_V2 versioning

- Tách sửa lỗi G19 thành luật version mới: `SEQUENTIAL_BP_V2` (`combatModelVersion: "2"`) dùng thứ tự bên pre-contact ngẫu nhiên có seed khi cả hai bên cùng có kỹ năng during-battle; `SEQUENTIAL_BP_V1` (`"1"`) giữ nguyên thứ tự allies-first cũ để bản ghi cũ chạy lại đúng kết quả cũ.
- Replay dispatch theo trường `combatModelVersion` đã lưu (JS `createBattleSimulatorFromRecord`, Godot `EngineRoot.make_replay_simulator`, `AppState.run_battle` nhận thêm version override); chiến đấu mới mặc định dùng `SEQUENTIAL_BP_V2`.
- Thêm test hồi quy lịch sử (JS SEQ-22, Godot `_test_versioned_replay`) kiểm tra kết quả replay seeds 1..100 cho V1/V2, và test một bên không tốn thêm RNG (SEQ-23, `_test_one_sided_rng`).
- Cập nhật `G19_SIDE_BIAS_REPORT.md` (dịch chuỗi RNG dùng chung và ảnh hưởng replay cũ), `SEQUENTIAL_BP_COMBAT_SPEC.md`, `REPLAY_COMPATIBILITY_REPORT.md`.

## 2026-12-20 — Priority 2: visual battle screen

- Màn hình trận đấu có sân khấu thực sự: `battle_arena.gd` dựng hai đấu sĩ đối diện (trái/phải), thẻ nhân vật (`combat_card.gd`) với portrait (`ninja_portrait.gd`), tên, cấp, sao, kiểu, thanh BP có ghost bar tụt chậm, huy hiệu ĐANG ĐẤU/DỰ BỊ, hiệu ứng trạng thái.
- Danh sách dự bị hai bên theo đúng thứ tự roster; mục đầu tiên có dấu ▶ là người vào sân tiếp theo; khi thay người, danh sách cập nhật ngay.
- Hiệu ứng theo sự kiện engine: banner tên kỹ năng + vòng sáng trên người dùng kỹ năng, lao tới mục tiêu rồi lùi về, vòng va chạm + chớp sáng khi chạm, số sát thương bay lên và mờ dần (to + vàng khi đòn kết liễu), ngã xuống có dấu GỤC, người dự bị vào sân, màn hình thắng/thua với nút xem kết quả và đấu lại.
- Điều khiển tốc độ 1x/2x/4x đổi thời lượng tween và nhịp frame (`battle_presentation.gd`), thêm nút "Bỏ qua ⏭" chạy tới cuối trận; tốc độ không đổi kết quả trận vì view chỉ đọc frame replay dựng từ event log.
- Thêm `tests/battle_presentation_tests.gd` (96 check): map event → cue, thời lượng theo tốc độ, dữ liệu số sát thương, V1/V2 cùng hiển thị được, và tốc độ 1x/2x/4x chạy đúng thứ tự frame và giữ nguyên kết quả/finalState.
- Thêm tool ghi hình `tools/capture_battle_frames.tscn` (windowed, lưu viewport PNG) và bộ ảnh/MP4 trong `docs/visual-battle/` kèm README danh sách art còn thiếu.
- Log replay dịch tên pha của engine (`start`/`pre_contact`/`collision`) sang tiếng Việt; khung đầu trận hiển thị đúng ninja đang đấu thay vì để cả hai là dự bị.
- Không đổi luật chiến đấu, RNG, kết quả trận, dữ liệu gốc hay file lưu người chơi.

## 2026-12-20 — Phase 03.3 Stage B–J: SEQUENTIAL_BP_V1 experimental combat model

- Thêm mô hình chiến đấu tuần tự `SEQUENTIAL_BP_V1` (version `1`, `EXPERIMENTAL_ONLY`) ở cả JS (`engine/sequential_combat.mjs`) và GDScript (`godot/scripts/engine/sequential_combat.gd`); giữ nguyên `LEGACY_SKILL_SIM`, `STRICT` vẫn từ chối mô phỏng.
- Quy tắc: roster có thứ tự, chỉ cặp active (unit sống đầu tiên mỗi bên) va chạm; `damage = min(attackerBP, defenderBP)`, cập nhật đồng thời từ cùng trạng thái trước va chạm, không làm tròn/bịa công thức. Vòng đời: active pair, deferred effect, pre-contact skill, death/revival, collision, death/trigger, revival trước khi xác định thắng, replacement, hết status, kết thúc; safety limit `maxConfrontations` (mặc định 100) trả `safety_limit` không ép winner; `maxRevivesPerUnit` (mặc định 1) chặn hồi sinh vô hạn; poison chặn hồi sinh; reserve không phản ứng thường.
- Sự kiện mới: `active_pair`, `bp.collision`, `unit.replaced`, `battle.safety_limit`; kết quả có `combatModel`/`combatModelVersion`; thêm test JS 20 test và Godot 72 check (CASE 1–8 + tie/revive/poison/death-skill/deferred/safety-limit/revive-cap/reserve/invalid).
- Sửa lỗi GDScript phát hiện bởi stress: điều kiện `enemy_male` so sánh String với int 1 gây lỗi runtime khi enemy là nữ/không có gender; so sánh theo kiểu dữ liệu, sau đó 10.000/10.000 stress khớp tuyệt đối.
- BattleLab: thêm selector mô hình chiến đấu ở Team Formation và Settings; lưu `combatModel`/`combatModelVersion` vào `settings.json` và history record; BattleReplay hiển thị active/reserve/BP/collision/deaths/replacements/winner cùng sự kiện mới; record cũ thiếu trường mô hình tự chạy lại bằng `LEGACY_SKILL_SIM`.
- Kiểm thử: JS 108/108; Godot engine 200 check; sequential 72 check; AppState 207 check; UI smoke 53 check; legacy differential 1200/1200; sequential differential 1224/1224; stress 10.000/10.000; collision regression 84/84 video + 14/14 mẫu (JS + Godot); so sánh 3v3 mặc định seed 1–100 (legacy 100/100 `max_rounds`; sequential 98 allies_win, 2 enemies_win, trung bình 4,71 vòng).
- Thêm tài liệu gốc: `SEQUENTIAL_BP_COMBAT_SPEC.md`, `SEQUENTIAL_BATTLE_TEST_RESULTS.json`, `SEQUENTIAL_DIFFERENTIAL_RESULTS.json`, `SEQUENTIAL_STRESS_RESULTS.json`, `COLLISION_REGRESSION_RESULTS.json`, `DEFAULT_3V3_COMPARISON.md`, `REPLAY_COMPATIBILITY_REPORT.md`, `UNKNOWN_COMBAT_MECHANICS.md`.

## 2026-12-20 — Phase 03.3 Stage A: Review Corrections G12–G13

- G12: sửa định danh nguồn trận mẫu 14 vòng thành **APK A — Ninja Coming 1.0.6** (không phải C 8.1); tách riêng bằng chứng APK A / APK B / APK C 8.1 / video liên phiên bản; thêm `COMBAT_EVIDENCE_PROVENANCE.md`; cập nhật `ORIGINAL_COMBAT_INVESTIGATION.md`, `COMBAT_HYPOTHESES.json`, `VIDEO_BATTLE_OBSERVATIONS.json`, `README.md`.
- G13: harness `run_runtime_tests.py` kiểm tra rõ điều kiện kết thúc mong đợi — trên Linux bắt buộc exit `-9` (SIGKILL) **và** marker checkpoint `STORAGE_ABORT_CHECKPOINT_REACHED`; exit thường, crash khác hoặc thiếu marker đều FAIL. `storage_abort_test.gd` xác nhận 3 file đã ghi trước khi tự kill.
- Thêm `scripts/test_abort_validation.py` (7 test hồi quy âm: clean exit, crash exit 1, sai signal, thiếu checkpoint, lỗi parse script).

## 2026-12-20 — Phase 03.2 Runtime Corrections and Combat Research

- G9: cô lập storage test (`/tmp/ninja-village-test-storage/<pid>-<ticks>/`); `AppState` dùng đường dẫn động; sửa `ui_smoke.gd`, `runtime_probe.gd`, `engine_tests.gd`, `diff_runner.gd`; thêm harness sentinel `scripts/run_runtime_tests.py` kiểm tra byte-for-byte file người chơi thật + test kill bất thường.
- G10: tôn trọng override `isNaruto` và `isCommemSusanooSasuke` cả `true` lẫn `false`; bỏ suy diễn Naruto từ skill type 42; ghi rõ form chưa giải quyết.
- G11: thêm `validate_formation`/`validate_scenario` trả lỗi có cấu trúc; chặn hero thiếu/không tồn tại, tiến hoá/trang bị/level/entry/instanceId/maxRounds/formation lưu hỏng; `run_battle` từ chối trước RNG/log; UI chặn trận/không tải formation hỏng.
- Thêm `godot/tests/app_state_tests.gd` (194 check), `storage_abort_test.gd`, `equipment_effect_validation.gd`; mở rộng `runtime_probe.gd` G9–G11; UI smoke 30 check.
- Kiểm chứng hiệu ứng trang bị 71/71 skill (48 type 2, 23 type 22): tất cả phản ứng trang bị; runtime dùng trang bị attacker cho cả type 22 (INFERRED); thêm `EQUIPMENT_EFFECT_VALIDATION.md`.
- Điều tra combat gốc từ log mẫu 14 vòng + 84 cặp video: thêm `ORIGINAL_COMBAT_INVESTIGATION.md`, `COMBAT_HYPOTHESES.json`, `VIDEO_BATTLE_OBSERVATIONS.json`; không thêm công thức suy đoán vào engine.
- Thêm `SAVE_DATA_ISOLATION_REPORT.md`, `CHARACTER_VALIDATION_REPORT.md`; lưu bằng chứng trong `review/phase03-2-runtime-corrections/`.

## 2026-12-20 — Phase 03.1 Runtime Integration Rework

- Bỏ fallback skill bịa trong `AppState`; 5 thẻ Genin giữ `skills: []` (G2).
- Nạp bảng trang bị gốc `EQUIPMENT_DATA.json`; formation chọn trang bị; tính `gearPower` runtime (G3).
- Truyền `gender`, `isNaruto`, `isCommemSusanooSasuke` từ dữ liệu form vào unit scenario (G4).
- Đồng bộ replay với status khởi tạo, power/alive, statusesAfter và outcome theo event (G5).
- Formation UI hỗ trợ chọn bậc tiến hóa và tải formation đã lưu (G6, G7).
- Thêm probe G1–G7 và test hồi quy; mở rộng UI smoke thành end-to-end với formation thật từ UI.
- Đóng gói lại archive đầy đủ kèm kiểm tra completeness và SHA-256 (G8).
- Không đổi dữ liệu gốc, không thay đổi luật engine, không ép kết quả trận.
