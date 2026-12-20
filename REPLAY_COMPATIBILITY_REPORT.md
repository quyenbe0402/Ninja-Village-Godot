# REPLAY COMPATIBILITY REPORT

Date: 2026-12-20 · Scope: BattleLab replay, history records and settings for `SEQUENTIAL_BP_V1`.

## 1. What changed

- `BattleReplay` (`research/phase03-c81/godot/scripts/battle_replay.gd`) now understands the sequential events:
  - `active_pair` → active pair line in the event log.
  - `bp.collision` → collision line and immediate BP/alive update of both active units in the replay frame.
  - `unit.replaced` → replacement line.
  - `battle.safety_limit` → safety limit line; `battle.end` outcome `safety_limit` is shown as a safety-limit stop.
  - `unit.death` / `unit.revive` target ID extraction also accepts `targetInstanceId`/`target`.
- Every replay frame includes a `combat` dictionary: active ally/enemy IDs, reserve IDs per side, collision count, last collision, dead unit IDs, replacement count and replaced unit IDs, safety-limit flag, winner side and outcome. These values are derived only from the event log, so playback cannot change the battle.
- The legacy frame fields (`allies`, `enemies`, `power`, `alive`, `statuses`, `outcome`, `text`, `event`) keep their previous shape and behavior for `LEGACY_SKILL_SIM`.
- `BattleReplay.to_record(result, scenario, seed, mode, model, combat_model = "LEGACY_SKILL_SIM", combat_model_version = "1")` adds two additive fields:
  - `combatModel`: `"LEGACY_SKILL_SIM"`, `"SEQUENTIAL_BP_V1"` or `"SEQUENTIAL_BP_V2"` (taken from `result.combatModel` when present, otherwise the explicit argument/default).
  - `combatModelVersion`: `"1"` for legacy and `SEQUENTIAL_BP_V1`, `"2"` for `SEQUENTIAL_BP_V2`.
  Replay dispatch reads `combatModelVersion`: `"1"` replays old rules (including the fixed allies-first pre-contact order), `"2"` replays the G19 seeded side-order rules. Old history records without these fields still replay as `LEGACY_SKILL_SIM` version `"1"`.
  The record schema string stays `ninja-village/phase03/replay-record/v1`; no existing field was removed or renamed.
- History records created before these fields existed have no `combatModel`/`combatModelVersion`. History list/detail and replay treat a missing `combatModel` as `LEGACY_SKILL_SIM` and a missing version as `"1"`.
- Battle screen passes `combatModel`/`combatModelVersion` from the formation selector through `AppState.run_battle` and stores them in the pending payload and history record. Results, history replay and rematch pass the record's model back explicitly, so replaying an old record uses `LEGACY_SKILL_SIM` even when the current app setting is `SEQUENTIAL_BP_V1`.
- Settings persistence: `settings.json` now stores `combatModel` and `combatModelVersion`. Existing settings files without these keys load with `LEGACY_SKILL_SIM` / `"1"`.

## 2. Compatibility checks observed

Verified by `godot/tests/ui_smoke.gd` (53 checks, PASSED in isolated test storage) and `godot/tests/app_state_tests.gd` (207 checks, 0 failures):

- Formation screen has a 2-option combat model selector; choosing `SEQUENTIAL_BP_V1` saves both fields to `settings.json`.
- Settings screen has the same 2-option selector; `AppState.load_settings()` restores both fields.
- A sequential run through the UI shows the active pair, reserve counts, collision, deaths, replacements and winner, and builds replay frames with the `combat` state.
- `bp.collision` and `unit.replaced` events produce non-empty replay text; sequential records persist `combatModel: "SEQUENTIAL_BP_V1"` and `combatModelVersion: "1"` in history.
- A history record without `combatModel`/`combatModelVersion` replays with `LEGACY_SKILL_SIM` and produces only the legacy event stream (no `bp.collision`/`active_pair` events); its new record keeps `combatModel: "LEGACY_SKILL_SIM"`, version `"1"`.
- The legacy UI battle still produces the legacy event stream and passes the final-frame-vs-finalState check.

## 3. Limits

- History still stores a summary/record with the scenario and final state, not a full mid-battle save; replay rebuilds the same battle by rerunning the scenario with the saved seed, mode, type 13 model and combat model.
- Legacy records created by older builds replay deterministically only for scenarios whose hero IDs, rules and data are still available in the current database; this report verifies the record-field fallback and event stream, not long-term data migration for removed heroes.
- No UI test was run on an Android device or with visual/manual inspection; checks are headless automated UI smoke tests only.
