# SEQUENTIAL_BP_V1 / SEQUENTIAL_BP_V2 — Combat Model Specification

Status: **EXPERIMENTAL_ONLY** · Rules versions: `SEQUENTIAL_BP_V1` = `1`, `SEQUENTIAL_BP_V2` = `2` (default for new sequential battles) · Date: 2026-12-20

`SEQUENTIAL_BP_V1` and `SEQUENTIAL_BP_V2` are explicit, optional combat models for BattleLab.
They are not a recovered C 8.1 battle formula, and no part of them is `VERIFIED_DATA` for
C 8.1. The existing `LEGACY_SKILL_SIM` model is kept unchanged and remains the overall default.
`STRICT` mode still refuses all experimental simulation for both sequential models.

Rules version 1 (`SEQUENTIAL_BP_V1`) keeps the historical rules, including the fixed
allies-first pre-contact order. Rules version 2 (`SEQUENTIAL_BP_V2`) adds the G19 seeded
pre-contact side order. A saved record replays under the rules version saved in its
`combatModelVersion` field.

## 1. Model selection

- JavaScript reference: `createBattleSimulator(engine, { combatModel: 'LEGACY_SKILL_SIM' | 'SEQUENTIAL_BP_V1' | 'SEQUENTIAL_BP_V2', combatModelVersion, ... })` in `research/phase03-c81/engine/index.mjs`. `createBattleSimulatorFromRecord(engine, record)` dispatches replay from the saved `combatModel` and `combatModelVersion` fields. Direct constructor `SequentialBattleSimulator` in `engine/sequential_combat.mjs`.
- GDScript: `EngineRoot.make_battle_simulator(max_rounds, max_trigger_depth, combat_model, max_confrontations, max_revives_per_unit, combat_model_version)` in `research/phase03-c81/godot/scripts/engine/engine_root.gd`; `EngineRoot.make_replay_simulator(record)` dispatches replay from the saved fields; `SequentialBattleSimulator` in `scripts/engine/sequential_combat.gd` extends `BattleSimulator`.
- Godot differential tool: `tools/diff_runner.gd -- --model SEQUENTIAL_BP_V1` (version 1, historical differential) or `--model SEQUENTIAL_BP_V2`.
- BattleLab: `AppState.combat_model` / `AppState.combat_model_version`, selector in Team Formation and Settings (sequential selection uses `SEQUENTIAL_BP_V2`), persisted in `settings.json` as `combatModel` and `combatModelVersion`. `AppState.run_battle(..., combat_model_override, combat_model_version_override)` passes the model and rules version explicitly; battle history and results replay with the record's saved model and version.
- Rules version dispatch is authoritative: `combatModelVersion: "1"` selects rules version 1 (`SEQUENTIAL_BP_V1`), `"2"` selects rules version 2 (`SEQUENTIAL_BP_V2`). Without a version field, `SEQUENTIAL_BP_V1` maps to `"1"`, `SEQUENTIAL_BP_V2` and the default map to `"2"`.
- Unknown model names fall back to `LEGACY_SKILL_SIM` in the BattleLab state layer; the JS selector throws on unknown names. Unknown version strings throw in JS and fall back to version 2 in GDScript.

## 2. Inputs and configuration

- Ordered rosters `allies[]` and `enemies[]` (1..32 units per side). Roster order is significant. Duplicate heroes are allowed as long as each unit has a stable unique `instanceId`; auto-generated IDs stay unique.
- Unit fields reused from the legacy simulator: `instanceId`/`id`, `heroId`, `rootId`, `power`/`initialPower`, `skills[]`, `gearPower`, statuses, `nextTurnDebtPct`, character identity flags, `gender`.
- `maxRounds` is validated with the legacy limit (1..100) but the sequential model runs a confrontation loop bounded by `maxConfrontations`.
- `maxConfrontations`: default `100`, allowed integer 1..10000. Can be given on the simulator or scenario; scenario value overrides when valid.
- `maxRevivesPerUnit`: default `1`, allowed integer 0..10. Can be given on the simulator or scenario; scenario value overrides when valid.
- Invalid scenarios return `INVALID_SCENARIO` (or `INVALID_FORMATION` from `AppState.run_battle`) before touching RNG, event log or battle state. `schedule` is rejected; the sequential model uses no action schedule.

## 3. Core rules

1. **Active pair.** On each side the active unit is the first living unit in roster order. Only the active pair collides. Reserve units never collide and do not take ordinary reactions or passives; they keep state unless an explicit skill (for example a team-wide skill) affects them.
2. **Collision arithmetic.** For active units A and B, using the same pre-collision state:
   - `damage = min(BP_A, BP_B)`
   - `BP_A_after = max(0, BP_A - damage)`
   - `BP_B_after = max(0, BP_B - damage)`
   - Both results are written atomically after computing from the pre-collision values. No extra rounding, percentages, random rolls, or invented formulas are applied.
   - If a side has no living unit, or pre-contact effects already ended the battle, no collision occurs. A dead unit is never used as a collision target.
3. **Ordered carry-over.** A survivor keeps its remaining BP and stays at the front of its roster for the next confrontation. Replacement picks the next first living unit in roster order; stable `instanceId` values are preserved.

## 4. Confrontation lifecycle (round = confrontation)

1. `round.start` and `active_pair` phase `start` are recorded before deferred effects.
2. Pending deferred effects (for example `nextTurnDebtPct`) run; death processing and outcome check follow. If the battle ends here, replacements reason `deferred_effect`, status expiry and `round.end` run.
3. Pre-contact during-battle skills for the active pair only. Each active unit attempts its next during-battle skill in skill order. In rules version 1 (`SEQUENTIAL_BP_V1`), the acting side order is always allies first, then enemies (historical behaviour kept for replay). In rules version 2 (`SEQUENTIAL_BP_V2`), when both active units have a during-battle skill, the acting side order is drawn from the seeded RNG (two 1-bit draws XORed, logged in `rngLog`); when only one side can act, no order draw is made. This removes the fixed allies-first side bias found in G19 (see `G19_SIDE_BIAS_REPORT.md`) and shifts the shared RNG stream for later skill rolls in two-sided contacts. The order is still an experimental policy; the original order is UNKNOWN. Death processing and triggers run after each action; if either side has no living unit the phase stops.
4. Pre-contact revival processing (eligible revival skills on living units), death settling, then outcome check. If ended: replacements reason `pre_contact`, status expiry, `round.end`. Otherwise replacements with reason `pre_contact` run before collision.
5. Collision between the current first living units (if both exist): record `active_pair` phase `collision`, compute collision atomically, record `bp.collision`, apply zero BP/death, record one `unit.death` per eliminated active unit, then run death processing (on-death triggers, passive type 42, death skills such as a survivor-killing death skill).
6. Post-collision revival processing, then death processing again.
7. Victory/outcome determination after revivals.
8. Replacement of eliminated units that were not revived (reason `bp_collision`): one `unit.replaced` for each dead prefix unit with the next living unit or `null`.
9. Status expiry at confrontation end (`unit.status_expired`, etc.) and final outcome check, then `round.end` with start/end sequence numbers and the collision record.
10. Loop ends on a win/draw or when the safety limit is reached. After termination, victory-related triggers run once for actual winners; `battle.end` is recorded once. No actions run after termination.

### Revival policy (experimental)

- Revival skill types are 19 and 20. After death processing, a living unit that did not act in the pre-contact phase may use one revival skill per confrontation; the same unit/skill/round key is not repeated. `maxRevivesPerUnit` caps revives per unit across the battle and is passed to the skill engine; a revive over the cap is skipped with reason `revive limit reached`.
- Poison prevents revival (skill engine skip reason `poisoned unit cannot be revived`). Revivals run before the final winner is determined, so a side that revives a unit is not eliminated yet.
- `ctx.reviveLimitReached` is added to skill contexts for this model only; legacy contexts do not receive it and legacy behavior is unchanged.

### Tie and termination policy (experimental)

- Equal BP eliminates both active units. If reserves remain, the next living pair continues; if both sides have reserves the battle continues; if neither side can continue the result is `draw`; if only one side has reserves the surviving side eventually wins; if the last units on both sides are eliminated the result is `draw`, unless a revival keeps a side alive before winner determination.
- `safety_limit`: if `maxConfrontations` is reached without a winner, the battle ends with outcome `safety_limit` and `battle.end` has `winnerSide: null`, `safetyLimitReached: true`. No winner is forced. This is not an original game mechanic.
- Outcomes: `allies_win`, `enemies_win`, `draw`, `safety_limit`. None of these policies is promoted to VERIFIED.

## 5. Events added by the model

`battle.init` (includes `combatModel`, `combatModelVersion`, roster IDs, limits), `active_pair` (phases `start`, `pre_contact`, `collision`), `bp.collision` (attacker/defender IDs, before/after BP, damage, simultaneous/equalBp/bothEliminated), `unit.replaced` (eliminated and replacement IDs, reason), `battle.safety_limit`, and `battle.end` with `combatModel`/`winnerSide`/`safetyLimitReached` as applicable. Existing skill, status, death, revive, trigger, debt, round and log events are reused from the legacy engine. RNG calls stay deterministic and are logged in `rngLog`; no extra RNG draws are added by the collision rule.

## 6. Result and summary fields

The result keeps the legacy shape plus `combatModel: "SEQUENTIAL_BP_V1" | "SEQUENTIAL_BP_V2"`, `combatModelVersion: "1" | "2"`, `maxConfrontations`, `maxRevivesPerUnit`, `confrontations`, and sequential summary counters: `confrontationsPlayed`, `collisions`, `deathEvents`, `revivalEvents`, `replacements`, `safetyLimitReached`. Existing counters (`actionsAttempted/Triggered/Applied/Blocked/Skipped`, `triggerAttempts`, `duplicateTriggersSkipped`, `totalDamageDealt`) are preserved. `totalDamageDealt` remains the legacy skill-damage counter; BP collision damage is reported in `bp.collision` events and the summary `collisions` count.

## 7. Determinism and equivalence

- JavaScript and GDScript implement the same lifecycle, events, numbers and RNG consumption. Verified by 1224 differential fixtures (0 mismatches over outcome, rounds, finalState, events, rngLog, summary, actionCounters, triggerLog) and 10,000 deterministic stress scenarios (0 mismatches).
- Brief hash/state invariants: deterministic same seed = same result; no negative BP; no dead-target collision; no actions after termination; no duplicate death/replacement for the same unit; non-terminating revival loops blocked by `maxRevivesPerUnit` and `maxConfrontations`.
- Tests: `tests/sequential_battle.test.mjs` (CASES 1–8 plus tie/revive/poison/death-skill/deferred-effect/safety-limit/revive-cap/reserve/invalid, G19 side order, historical version replay and one-sided RNG parity), `godot/tests/sequential_battle_tests.gd` (same coverage), `godot/tests/sequential_collision_regression.gd`.

## 8. Evidence and limitations

- Collision `min(BP, BP)` is `INFERRED_VALIDATED` for the **APK A Ninja Coming 1.0.6** 14-round sample (14/14 contacts) and supported by cross-version video observations (84/84 pairs, `OBSERVED_LOW`). There is **no direct C 8.1 battle evidence** in the repository; C 8.1 supplies skill/equipment data only.
- Collision regression uses recorded pre-contact BP values injected into the collision rule; full sample replay and skill activation reproduction are NOT claimed because sample opcodes are not mapped.
- The lifecycle order, pre-contact side order (version 1 fixed allies-first; version 2 seeded RNG draw when both sides act, G19), revival timing/policy, tie handling, replacement timing and safety limit are experimental choices. See `UNKNOWN_COMBAT_MECHANICS.md`, `COMBAT_EVIDENCE_PROVENANCE.md`, `SEQUENTIAL_DIFFERENTIAL_RESULTS.json`, `SEQUENTIAL_STRESS_RESULTS.json`, `COLLISION_REGRESSION_RESULTS.json`, `SEQUENTIAL_BATTLE_TEST_RESULTS.json` and `DEFAULT_3V3_COMPARISON.md`.
