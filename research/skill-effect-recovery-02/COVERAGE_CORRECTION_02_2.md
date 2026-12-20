# COVERAGE CORRECTION — Phase 02.2

Báo cáo coverage đã sửa cho 498 kỹ năng trực tiếp / 26 loại. Nguồn: `MULTI_TURN_COVERAGE_CORRECTED.json`, `SKILL_498_AUDIT.json`, `IMPLEMENTATION_COVERAGE.json`, `SKILL_TYPE_26_MATRIX.json`. Mọi dòng vẫn là `EXPERIMENTAL_ONLY`; không có gì được thăng cấp thành đã xác minh.

## 1. Định nghĩa đã siết

| Chỉ số | Định nghĩa 02.2 |
|---|---|
| `singleTurnExecutionTested` | `executeSkill` trực tiếp trong ngữ cảnh thỏa điều kiện, RNG kịch bản thành công, trả `EXPERIMENTAL_ONLY` và có action được áp dụng. |
| `multiRoundsCompleted` | Kịch bản nhiều vòng hoàn thành ít nhất 2 vòng. |
| `threeOrMoreRoundsCompleted` | Kịch bản hoàn thành ít nhất 3 vòng. |
| `multiTurnTested` | ≥2 vòng **và** có `skill.action.result` thật cho kỹ năng; `trigger.start` không tính. |
| `effectSuccessfullyApplied` | Outcome `applied` **và** có action chưa bị skip. |
| `crossRoundInteractionVerified` | Bằng chứng sự kiện: đúng nguồn kỹ năng, đúng `instanceId` mục tiêu, hệ quả sau áp dụng, **vòng hệ quả > vòng áp dụng**, trạng thái còn hiệu lực và khẳng định trạng thái cuối. Cùng vòng không tính. |
| `effectBlocked` | Kỹ năng `during_battle` bị seal chặn trong probe có kiểm soát, trước RNG/state; không áp dụng cho phase trigger khác. |
| `effectExpired` | Trạng thái có thời hạn do kỹ năng tạo được quan sát hết hạn cuối vòng trong probe không tiêu thụ; không áp dụng khi kỹ năng không tạo trạng thái hữu hạn. |
| `originalGameplayIndependentlyVerified` | Luôn `false`/0: chưa có công thức chiến đấu C 8.1 nào được phục hồi. |

## 2. Kết quả

| Chỉ số | Kết quả |
|---|---:|
| Direct skills / types | 498 / 26 |
| Data available | 498/498 |
| Description resolved | 498/498 |
| Execution plan available | 498/498 |
| Single-turn execution tested | 498/498 |
| Multi-round ≥2 vòng | 498/498 |
| Ba vòng trở lên | 466/498 (32 kỹ năng loại 21/32 kết thúc trận ở vòng 2, có ngoại lệ) |
| Multi-turn tested có kết quả thật | 498/498 |
| Effect successfully applied | 498/498 |
| Cross-round interaction verified | **99/498**, thuộc 11 loại: 5 (42), 15 (3), 16 (29), 19 (6), 20 (9), 30 (1), 31 (1), 34 (5), 38 (1), 41 (1), 42 (1) |
| Effect blocked tested / applicable | 408/408 (90 kỹ năng không thuộc `during_battle`) |
| Effect expired tested / applicable | 36/36 (462 kỹ năng không tạo trạng thái hữu hạn) |
| Original gameplay independently verified | **0/498; 0/26 loại** |

## 3. Vì sao số cross-round vẫn là 99

99 kỹ năng này có hệ quả thật ở vòng sau trong fixture có kiểm soát. Tiêu chí 02.2 không làm giảm số này, nhưng loại bỏ các ca dương tính giả trước đây:

- cùng vòng áp dụng và bị chặn;
- sai đơn vị mục tiêu;
- sai nguồn kỹ năng;
- hệ quả trước áp dụng;
- thiếu sự kiện tiêu thụ `ninjutsuNegated`/`copiedNinjutsu`;
- thiếu trạng thái cuối (poison, `ninjutsuDisabled`, hồi sinh còn sống).

Các ca âm này nằm trong `HARD-04` và `reports/PHASE_02_2_REPRODUCTIONS.json` mục `P1-CROSS-ROUND-AUDIT` (`sameRoundEvidence: false`, `laterRoundEvidence: true`).

## 4. Ngoại lệ và giới hạn

- 32 kỹ năng loại 21/32 kết thúc trận ở vòng 2: `battle_ending_trigger`.
- Loại 10/30 chạy 3 vòng với đồng minh giả sống sót: `owner_death_trigger`.
- 90 kỹ năng không áp dụng chặn seal: `blocking_status_not_applicable`.
- 462 kỹ năng không tạo trạng thái hữu hạn: `finite_duration_status_not_applicable`.
- 399 kỹ năng không có tương tác xuyên vòng: `no_cross_round_state_interaction`.
- Không có công thức gốc để đối chiếu; coverage chỉ nói về mô phỏng thử nghiệm.
