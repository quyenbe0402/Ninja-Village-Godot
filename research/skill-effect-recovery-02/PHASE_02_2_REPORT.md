# PHASE 02.2 — FINAL ENGINE HARDENING REPORT

Ngày: 2026-12-19. Thư mục: `research/skill-effect-recovery-02/`. Làm offline; không sửa APK, save, dữ liệu nguồn hay mã Godot; không gọi server. Giữ nguyên Phase 01, gói 02 và gói 02.1 làm mốc độc lập. Toàn bộ luật chiến đấu vẫn là `EXPERIMENTAL_ONLY`; không có công thức gốc nào được thăng cấp.

## 1. Kết quả theo yêu cầu review

| Hạng mục | Trạng thái | Bằng chứng |
|---|---|---|
| P0 — trùng `instanceId` giữa ID ngầm và ID tường minh | **Đã sửa** | `HARD-01`, `reports/PHASE_02_2_REPRODUCTIONS.json` |
| P0 — hai hành động theo lịch trùng nhau đều chạy | **Đã sửa** | `HARD-02`, engine `validateSchedule` |
| P1 — nhận power âm, đơn vị chết còn power dương, maxRounds 0/thập phân, side sai | **Đã sửa** | `HARD-03`, `P1-*` reproductions |
| P1 — audit xuyên vòng báo dương tính giả khi áp dụng và hệ quả cùng vòng | **Đã sửa** | `HARD-04` (10 nhóm âm), `HARD-04B` |
| Cải thiện stress test | **Đã làm** | `scripts/phase02_2_stress.mjs`, `STRESS_TEST_RESULTS.json` |
| Giữ test cũ | **Đã giữ** | 80 test cũ vẫn đạt; 6 test mới |

## 2. Sửa lỗi P0

### 2.1. Định danh toàn cục

- Hai lượt quét trước khi tạo đơn vị: lượt 1 thu và kiểm tra **mọi** `instanceId` tường minh của cả hai phe; lượt 2 mới sinh ID ngầm.
- Tập ID đã dùng được nạp sẵn bằng ID tường minh của cả hai phe, nên ID ngầm không thể chiếm trước ID tường minh xuất hiện sau.
- Ca review: `[{id:'x'}, {heroId:'y', instanceId:'x'}]` nay cho `instanceId` là `x#2` và `x`; toàn bộ đơn vị có `instanceId` duy nhất.
- Trùng `instanceId` tường minh (trong phe hoặc khác phe) bị từ chối với `ambiguous duplicate instanceId`.
- Mọi đơn vị cuối trận có `instanceId`, `heroId`, `side`, `rootId`.

### 2.2. Lịch hành động

- Xác thực **toàn bộ** lịch trước khi chạy: `side` chỉ nhận `allies`/`enemies`; `round` là số nguyên trong `1..maxRounds`; `unitId` phải là `instanceId` duy nhất của đúng phe; `skillId` là số nguyên dương.
- Mỗi đơn vị mặc định chỉ có một hành động mỗi vòng. Bản ghi trùng cho cùng `round + side + unitId` bị từ chối với `duplicate scheduled action`.
- Cơ chế hành động thêm phải khai báo rõ: `extraAction: true` **và** `extraActionReason` không rỗng. Tối đa 4 hành động thêm cho một đơn vị trong một vòng. Log `skill.action.attempted` ghi `extraAction`/`extraActionReason` để phân biệt.
- Tham chiếu legacy mơ hồ vẫn bị từ chối (`ambiguous actor reference`) khi không phải ID tường minh.

## 3. Sửa lỗi P1

### 3.1. Xác thực đầu vào trước mọi thay đổi

Thứ tự mới: kiểm tra scenario → thu ID tường minh → tạo đơn vị → kiểm tra lịch → mới ghi log/tiêu thụ RNG/chạy trận. Vì vậy scenario sai không đổi log, RNG hay state.

Đã chặn:

- `power`/`initialPower`/`gearPower`/`damageDealt` không hữu hạn, âm, hoặc > 1e15.
- Đơn vị `alive: false` mà `power > 0`.
- `maxRounds` 0, âm, thập phân, hoặc > 100; `maxTriggerDepth` ngoài `0..16`.
- `allies`/`enemies`/`skills`/`statuses` sai kiểu.
- Định danh rỗng, sai kiểu, có ký tự điều khiển, hoặc dài quá 128 ký tự.
- `nextTurnDebtPct` ngoài `0..100`; `skillId` lịch không phải số nguyên dương.
- `side` lịch sai; `round` lịch ngoài giới hạn; `unitId` lịch không tồn tại hoặc mơ hồ.

Giới hạn hữu hạn cho một trận: tối đa 100 vòng, 32 đơn vị mỗi phe, 2.000 mục lịch, 4 hành động thêm/đơn vị/vòng, độ sâu trigger 16; guard hàng đợi trigger vẫn giữ.

Chính sách giữ tương thích: đơn vị `alive: true` với power 0 vẫn được chuẩn hóa thành chết (test `SIM-14` cũ). Đơn vị chết còn power dương thì bị từ chối.

### 3.2. Audit xuyên vòng

`hasCrossRoundEvidence()` nay yêu cầu đủ:

1. Hiệu ứng được gán đúng `sourceSkillId` của kỹ năng.
2. Hệ quả nhắm đúng `instanceId` của đối tượng nhận hiệu ứng.
3. Thứ tự sự kiện: hệ quả sau khi áp dụng (`seq` lớn hơn).
4. **Vòng hệ quả lớn hơn vòng áp dụng** (cùng vòng không tính).
5. Trạng thái còn hiệu lực tại thời điểm hệ quả (không bị gỡ/hết hạn trước đó).
6. Khẳng định trạng thái cuối khi áp dụng được: `ninjutsuDisabled` còn trên đơn vị, `poison` còn stack, đơn vị hồi sinh còn sống ở vòng sau, việc gỡ `copiedNinjutsu`/`ninjutsuNegated` có đúng nguồn.

Đã thêm nguồn gốc vào log: `unit.next_turn_debt` có `sourceSkillId`/`sourceRound`; `copied_skill.use` có `sourceSkillId`.

Test âm `HARD-04` phủ: cùng vòng, sai target, sai nguồn, sai thứ tự, vòng trước, thiếu sự kiện tiêu thụ, thiếu trạng thái cuối. Test dương `HARD-04B` chạy lại 11 loại có bằng chứng thật.

## 4. Stress test 02.2

`scripts/phase02_2_stress.mjs` sinh 10.000 scenario hợp lệ (seed 1..10000), mỗi seed:

- chạy hai engine mới để kiểm tra tất định;
- chạy lại cùng một engine để kiểm tra log lịch sử bất biến và không rò state;
- chạy 4 scenario sai (tổng 40.000 ca) và yêu cầu bị từ chối trước log/RNG/state;
- kiểm tra uniqueness toàn cục, state alive/power, tham chiếu sự kiện, lịch và tiêu thụ trạng thái.

| Hạng mục | Kết quả |
|---|---:|
| Scenario hợp lệ đạt | **10.000/10.000**, 0 lỗi |
| Scenario sai bị từ chối đúng | **40.000/40.000** |
| Vi phạm uniqueness / input / duplicate action | 0 / 0 / 0 |
| Trùng ID cùng phe / khác phe | 1.663 / 1.664 |
| Trộn ID ngầm + tường minh / đặt trước ID khác phe | 1.670 / 1.669 |
| Có hành động thêm khai báo rõ | 926 |
| Đội hình lớn (≥8 đơn vị một phe, tới 12v12) | 5.557 |
| Chạy lại cùng engine | 10.000 |
| Lịch / tự động | 5.989 / 4.011 |

Chi tiết: `STRESS_TEST_RESULTS.json`, `FAILED_SEEDS.json` (rỗng), `logs/phase02_2_stress_stdout.json`, `logs/phase02_2_stress_stderr.log`.

## 5. Kiểm thử và audit

| Bộ | Kết quả | Log |
|---|---:|---|
| Toàn bộ test Phase 02 + 02.1 + 02.2 | **86/86 PASS, exit 0** | `logs/phase02_2_all_tests.txt` |
| 80 test cũ (không nới assertion; 2 fixture cập nhật theo hợp đồng mới) | 80/80 PASS | `logs/phase02_2_all_tests.txt` |
| 6 test mới Phase 02.2 | 6/6 PASS | `logs/phase02_2_all_tests.txt` |
| Hồi quy Phase 03.1 (core/app/hardening) | **319/319 PASS** (42 + 4 + 273) | `logs/phase02_2_phase03_1_*.txt` |
| Audit 6.477 STRICT | 6.477/6.477 `UNSUPPORTED`; 0 lỗi; 0 RNG; 0 mutation | `logs/phase02_2_audit_stdout.log` |
| Audit 5.979 non-direct EXPERIMENTAL | 5.979/5.979 bị từ chối | nt |
| Reproduce lỗi review | exit 0 | `logs/phase02_2_reproduce_stdout.txt` |

## 6. Coverage đã sửa

| Chỉ số | Số lượng |
|---|---:|
| Single-turn execution tested | 498/498 |
| Multi-round ≥2 vòng | 498/498 |
| Ba vòng trở lên | 466/498 |
| Multi-turn tested có `skill.action.result` thật | 498/498 |
| Effect successfully applied | 498/498 |
| Cross-round interaction verified (tiêu chí chặt 02.2) | **99/498** (11 loại) |
| Effect blocked tested / applicable | 408/408 (90 không áp dụng) |
| Effect expired tested / applicable | 36/36 (462 không áp dụng) |
| Original gameplay independently verified | **0/498; 0/26 loại** |

Số cross-round vẫn là 99 vì 99 kỹ năng này có hệ quả thật ở vòng sau. Điểm khác là tiêu chí nay loại bỏ cùng vòng/sai target/sai nguồn; `HARD-04` chứng minh các ca dương tính giả trước đây trả `false`. Xem `COVERAGE_CORRECTION_02_2.md`, `MULTI_TURN_COVERAGE_CORRECTED.json`.

## 7. Chưa chạy / còn UNKNOWN

- Chưa tích hợp Godot, chưa chơi thật Android/UWP, chưa có server thật hay trận C 8.1 mới.
- Chưa xác minh công thức gốc: 0/26 loại, 0/498 kỹ năng. Toàn bộ 26 loại vẫn `EXPERIMENTAL_ONLY`; STRICT vẫn từ chối toàn bộ.
- Thời hạn/stack/priority gốc, sát thương poison theo lượt, quy tắc copy/negate/immunity, thứ tự trigger/mục tiêu, RNG/làm tròn chiến đấu, định danh phía server và schema replay vẫn `UNKNOWN`.
- Stress chỉ chứng minh bất biến nội bộ của mô phỏng, không chứng minh luật gốc.

## 8. Tái lập

```sh
cd "$HOME/Dự án/Ninja-Village-Godot/research/skill-effect-recovery-02"
node --test tests/*.test.mjs
node scripts/phase02_audit.mjs
node scripts/phase02_2_reproduce.mjs
node scripts/phase02_2_stress.mjs 10000 1
python3 scripts/package_phase02_2.py
sha256sum -c MANIFEST.sha256
```

Sau cổng hardening này, bước tiếp theo là nguyên mẫu Godot offline chơi được, tách khỏi nghiên cứu thử nghiệm.
