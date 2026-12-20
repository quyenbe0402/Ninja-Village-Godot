# G19 — SEQUENTIAL_BP_V1 side-bias investigation

Note: no G19 review note exists in the repository, the git history, the PR comments or the
download folders at the time of this task. This report records the direct investigation requested
for Part C. All measurements use the JavaScript reference engine
(`research/phase03-c81/engine`) with `EXPERIMENTAL`. The pre-fix measurements use
`SEQUENTIAL_BP_V1` (rules version 1, commit `4395fbc`); the fix is isolated in
`SEQUENTIAL_BP_V2` (rules version 2). Rules version 1 is preserved so saved battles replay
under the rules they were saved with.

## What was checked

| Mechanism | Symmetric? | Finding |
|---|---|---|
| Active pair selection | Yes | `_activeUnit` picks the first living unit in roster order for each side; the loop is symmetric. |
| Collision arithmetic and tie rule | Yes | `damage = min(BP_A, BP_B)` and equal-BP double elimination use the same formula for both sides. |
| Replacement order | Yes (outcome) | Replacements only record events and pick the next living unit in roster order; they do not change BP or outcome. |
| Revival side order | Side-ordered loop | Allies are processed before enemies, but revival skills only affect the caster's own dead units, so the order does not interact between sides in the measured skills (types 19/20). |
| Death/trigger order | Side-ordered loop | Allies' `unit.death` events are queued before enemies' in a simultaneous collision. On-death effects target the opposing side and commute in the tested type 10/30 skills; no outcome bias was measured. |
| **Pre-contact skill order** | **No** | Before the fix the active pair always acted **allies first, then enemies**. This is a real side bias. |

## Measured bias (before the fix, commit 4395fbc)

1. **Mirrored type-1 skill, real seeded RNG, seeds 1..100** (100 battles): both sides are identical
   1v1 units (BP 1000, skill `21013`). Result: **allies_win 71, enemies_win 29, draw 0**.
   Cause: the fixed allies-first order lets the ally use the first skill roll; when both skills
   resolve, type 1 (`self BP += y% of enemy current BP`) makes the second actor stronger.
2. **Mirrored type-1 skills, scripted determinism** (all 27 direct type-1 skills, both skill rolls
   successful): **allies_win 0, enemies_win 27** with the fixed order. With an explicit
   enemies-first order the same 27 battles give **allies_win 27, enemies_win 0**. This proves the
   winner depends on the side that acts first, not on team strength.
3. **Mixed fixture sample** (300 mixed fixtures, swap-side orientation): overall outcomes were
   already near-balanced (allies 125 / enemies 151 / other 24) because the fixtures use different
   skill sets per side and the order effects partly cancel. The bias is visible on mirrored teams.

## Fix (rules version 2, SEQUENTIAL_BP_V2)

The fix is a new rules version, not a silent change to version 1:

- `SEQUENTIAL_BP_V1` (`combatModelVersion: "1"`) keeps the old rules, including the fixed
  allies-first pre-contact order, so an old saved record replays to the same outcome.
- `SEQUENTIAL_BP_V2` (`combatModelVersion: "2"`) is the new version and the default for new
  sequential battles. When both active units have a during-battle skill at pre-contact, the
  acting side order is drawn from the seeded RNG instead of fixed allies-first. Because the
  deterministic LCG's first draw is biased toward the low half for common seed ranges, two
  1-bit draws are combined (`xor`) for a balanced choice; both draws are logged in `rngLog`.
  When only one side can act, no order draw is made, so skill-less and single-sided battles keep
  the same RNG sequence and results as version 1.

Both JS and GDScript implement the identical rule and assumption text. The policy is labelled
EXPERIMENTAL, not recovered original mechanics (original pre-contact ordering is UNKNOWN).

## Versioning and replay impact

- Saved records store `combatModel` and `combatModelVersion`. Replay dispatch reads the saved
  `combatModelVersion` field: `"1"` selects rules version 1 (old allies-first order), `"2"`
  selects rules version 2 (seeded side order). In BattleLab this field goes through
  `AppState.run_battle(..., combat_model, combat_model_version)`; JS exposes
  `createBattleSimulatorFromRecord(engine, record)`; Godot exposes
  `EngineRoot.make_replay_simulator(record)`.
- The shared RNG sequence shifts for two-sided skill contacts in version 2: the two extra 1-bit
  order draws are consumed before the first skill roll, so all later skill rolls in that battle
  read from a later position in the same RNG stream. With the same seed, a two-sided
  during-battle battle can therefore give different skill outcomes than under version 1.
  This is expected for a new rules version, not a replay bug: old records stay on version 1 and
  replay the old sequence; new records save version 2 and replay the new sequence.
- One-sided battles (only one active unit has a during-battle skill, or neither does) take no
  order draw in either version, so their RNG log and outcome stay identical across versions.

## Measured result after the fix (SEQUENTIAL_BP_V2)

- Mirrored type-1 skill `21013`, seeds 1..100: **allies_win 27, enemies_win 22, draw 51**;
  side order split **allies-first 48, enemies-first 52**. Version 1 on the same seeds still gives
  **allies_win 71, enemies_win 29, draw 0** and allies-first 100/100.
- Historical replay regression: JS `SEQ-22` and Godot `_test_versioned_replay` replay mirrored
  records by their saved version field and check the version 1 and version 2 outcomes.
- Mixed fixture sample (300, swap-side): allies 129 / enemies 148 / other 23 (near 50/50, same
  order as before within sampling noise).
- Focused regression tests: JS `tests/sequential_battle.test.mjs` SEQ-21, SEQ-22, SEQ-23;
  Godot `godot/tests/sequential_battle_tests.gd` `_test_side_order_bias`,
  `_test_versioned_replay`, `_test_one_sided_rng` (both side orders, scripted order control,
  historical version replay, one-sided RNG parity, mirrored outcome balance).

## Remaining limits

- The original game's pre-contact ordering is UNKNOWN; the seeded random order is an experimental
  policy chosen only to remove the fixed side advantage.
- The deterministic RNG's first draw from low seeds is still skewed. This affects any rule that
  consumes the first draw (for example low-chance skills); it is a shared RNG property, not a
  sequential-model side rule, and was not changed here.
- Death/revival/replacement loops still iterate allies before enemies for deterministic logging;
  no outcome bias was measured for the current experimental skill rules.
