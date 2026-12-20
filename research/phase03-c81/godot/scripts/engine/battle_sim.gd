# BattleSimulator + BattleState - deterministic multi-turn simulation (EXPERIMENTAL only).
# Ported 1:1 from the JavaScript reference engine (engine/battle_sim.mjs, Phase 02.2 + round-start patch).
# Every rule is an offline policy, not a recovered C 8.1 formula.
class_name BattleSimulator
extends RefCounted

const MAX_ROUNDS := 100
const MAX_UNITS_PER_SIDE := 32
const MAX_SCHEDULE_ENTRIES := 2000
const MAX_EXTRA_ACTIONS_PER_UNIT_ROUND := 4
const MAX_TRIGGER_DEPTH_LIMIT := 16
const MAX_POWER := 1e15
const MAX_IDENTIFIER_LENGTH := 128
const OPPOSITE := {"allies": "enemies", "enemies": "allies"}
const BLOCKING := ["seal", "silence", "ninjutsuDisabled", "ninjutsuNegated"]

var engine: BattleEngine
var max_rounds: int = 10
var max_trigger_depth: int = 4

func _init(p_engine: BattleEngine, p_max_rounds: int = 10, p_max_trigger_depth: int = 4) -> void:
	engine = p_engine
	if not _valid_int(p_max_rounds, 1, MAX_ROUNDS):
		push_error("invalid maxRounds")
		return
	if not _valid_int(p_max_trigger_depth, 0, MAX_TRIGGER_DEPTH_LIMIT):
		push_error("invalid maxTriggerDepth")
		return
	max_rounds = p_max_rounds
	max_trigger_depth = p_max_trigger_depth

static func _valid_int(value, min_value: int, max_value: int) -> bool:
	return typeof(value) in [TYPE_INT, TYPE_FLOAT] and is_finite(float(value)) and float(value) == floor(float(value)) and float(value) >= float(min_value) and float(value) <= float(max_value)

static func _is_plain_object(value) -> bool:
	return value is Dictionary

static func _is_alive(u) -> bool:
	return u is Dictionary and u.get("alive") != false and float(u.get("power", 0)) > 0.0

static func _unit_ref(u: Dictionary) -> Variant:
	if u.get("instanceId") != null:
		return u["instanceId"]
	return u.get("id")

# ---------- scenario validation ----------

static func _validate_identifier(value, label: String) -> String:
	if not (typeof(value) in [TYPE_STRING, TYPE_INT, TYPE_FLOAT]):
		return "invalid %s: must be a string or a finite number" % label
	if typeof(value) in [TYPE_INT, TYPE_FLOAT] and not is_finite(float(value)):
		return "invalid %s: must be finite" % label
	var text: String = str(value)
	if text.strip_edges().length() == 0:
		return "invalid %s: empty identifier" % label
	if text.length() > MAX_IDENTIFIER_LENGTH:
		return "invalid %s: longer than %d characters" % [label, MAX_IDENTIFIER_LENGTH]
	for i in text.length():
		var code := text.unicode_at(i)
		if code >= 0 and code <= 31:
			return "invalid %s: contains control characters" % label
	return ""

static func _validate_number(value, label: String, min_value: float = 0.0, max_value: float = MAX_POWER, integer: bool = false) -> String:
	if not (typeof(value) in [TYPE_INT, TYPE_FLOAT]) or not is_finite(float(value)):
		return "invalid %s: must be a finite number" % label
	if integer and float(value) != floor(float(value)):
		return "invalid %s: must be an integer" % label
	if float(value) < min_value:
		return "invalid %s: must be >= %s" % [label, str(min_value)]
	if float(value) > max_value:
		return "invalid %s: must be <= %s" % [label, str(max_value)]
	return ""

static func _validate_unit_raw(raw, side: String, index: int) -> String:
	if not _is_plain_object(raw):
		return "invalid %s unit at index %d: must be an object" % [side, index]
	for field in ["id", "heroId", "characterId", "cardId", "instanceId", "rootId"]:
		if raw.get(field) != null:
			var err := _validate_identifier(raw[field], "%s unit %d %s" % [side, index, field])
			if err != "":
				return err
	if raw.get("power") != null:
		var e1 := _validate_number(raw["power"], "%s unit %d power" % [side, index])
		if e1 != "":
			return e1
	if raw.get("initialPower") != null:
		var e2 := _validate_number(raw["initialPower"], "%s unit %d initialPower" % [side, index])
		if e2 != "":
			return e2
	if raw.get("gearPower") != null:
		var e3 := _validate_number(raw["gearPower"], "%s unit %d gearPower" % [side, index])
		if e3 != "":
			return e3
	if raw.get("damageDealt") != null:
		var e4 := _validate_number(raw["damageDealt"], "%s unit %d damageDealt" % [side, index])
		if e4 != "":
			return e4
	if raw.get("nextTurnDebtPct") != null:
		var e5 := _validate_number(raw["nextTurnDebtPct"], "%s unit %d nextTurnDebtPct" % [side, index], 0.0, 100.0)
		if e5 != "":
			return e5
	if raw.get("alive") != null and typeof(raw["alive"]) != TYPE_BOOL:
		return "invalid %s unit %d alive: must be boolean" % [side, index]
	if raw.get("statuses") != null and not (raw["statuses"] is Dictionary):
		return "invalid %s unit %d statuses: must be an object" % [side, index]
	var power := float(raw.get("power", 0))
	if raw.get("alive") == false and power > 0.0:
		return "invalid %s unit %d: dead unit has positive power %s" % [side, index, str(power)]
	if raw.get("skills") != null:
		if not (raw["skills"] is Array):
			return "invalid %s unit %d skills: must be an array" % [side, index]
		for skill_id in raw["skills"]:
			var e6 := _validate_number(skill_id, "%s unit %d skillId" % [side, index], 1.0, MAX_POWER, true)
			if e6 != "":
				return e6
	if raw.get("skill") != null:
		var e7 := _validate_number(raw["skill"], "%s unit %d skill" % [side, index], 1.0, MAX_POWER, true)
		if e7 != "":
			return e7
	return ""

static func _reserve_explicit_ids(list: Array, side: String, explicit_ids: Dictionary, used_ids: Dictionary) -> String:
	for index in list.size():
		var raw = list[index]
		var err := _validate_unit_raw(raw, side, index)
		if err != "":
			return err
		if raw.get("instanceId") == null:
			continue
		var explicit := str(raw["instanceId"])
		if explicit_ids.has(explicit):
			return "ambiguous duplicate instanceId: %s" % explicit
		explicit_ids[explicit] = true
		used_ids[explicit] = true
	return ""

static func _make_unique_instance_id(base, used: Dictionary) -> String:
	var root := "unit" if base == null else str(base)
	if not used.has(root):
		used[root] = true
		return root
	var n := 2
	while used.has("%s#%d" % [root, n]):
		n += 1
	var out := "%s#%d" % [root, n]
	used[out] = true
	return out

static func _prepare_units(list: Array, side: String, used_ids: Dictionary) -> Array:
	var out: Array = []
	for index in list.size():
		var raw: Dictionary = list[index]
		var u: Dictionary = raw.duplicate(true)
		var legacy_raw = u.get("id")
		var legacy = null if u.get("id") == null else str(u["id"])
		var explicit = null if u.get("instanceId") == null else str(u["instanceId"])
		var hero_id := str(u.get("heroId", u.get("characterId", u.get("cardId", legacy if legacy != null else (explicit if explicit != null else "unit%d" % (index + 1))))))
		var instance_id: String = explicit if explicit != null else _make_unique_instance_id(legacy if legacy != null else hero_id, used_ids)
		if explicit != null and not used_ids.has(explicit):
			used_ids[explicit] = true
		var power := float(u.get("power", 0))
		u["id"] = legacy_raw if legacy_raw != null else instance_id
		u["heroId"] = hero_id
		u["instanceId"] = instance_id
		u["side"] = side
		u["rootId"] = str(u.get("rootId", hero_id))
		u["power"] = power
		u["initialPower"] = float(u.get("initialPower", power))
		u["alive"] = false if u.get("alive") == false else power > 0.0
		if not (u.get("statuses") is Dictionary):
			u["statuses"] = {}
		if u.get("skills") is Array:
			var converted: Array = []
			for s in u["skills"]:
				converted.append(float(s))
			u["skills"] = converted
		elif u.get("skill") != null:
			u["skills"] = [float(u["skill"])]
		else:
			u["skills"] = []
		if u.get("autoSkillIndex") == null or int(u.get("autoSkillIndex", 0)) == 0:
			u["autoSkillIndex"] = 0
		u["damageDealt"] = float(u.get("damageDealt", 0))
		out.append(u)
	return out

func _validate_schedule(raw_schedule, allies: Array, enemies: Array, p_max_rounds: int, explicit_ids: Dictionary) -> Dictionary:
	var result := {"ok": true, "schedule": null, "error": ""}
	if raw_schedule == null:
		return result
	if not (raw_schedule is Array):
		return {"ok": false, "error": "invalid schedule: must be an array"}
	if raw_schedule.size() > MAX_SCHEDULE_ENTRIES:
		return {"ok": false, "error": "invalid schedule: more than %d entries" % MAX_SCHEDULE_ENTRIES}
	var teams := {"allies": allies, "enemies": enemies}
	var keys: Dictionary = {}
	var out: Array = []
	for index in raw_schedule.size():
		var raw = raw_schedule[index]
		if not _is_plain_object(raw):
			return {"ok": false, "error": "invalid schedule entry %d: must be an object" % index}
		var e_round := _validate_number(raw.get("round"), "schedule entry %d round" % index, 1.0, float(p_max_rounds), true)
		if e_round != "":
			return {"ok": false, "error": e_round}
		if raw.get("side") != "allies" and raw.get("side") != "enemies":
			return {"ok": false, "error": "invalid schedule side: %s" % str(raw.get("side"))}
		if raw.get("unitId") == null:
			return {"ok": false, "error": "invalid schedule entry %d: unitId is required" % index}
		var e_unit := _validate_identifier(raw["unitId"], "schedule entry %d unitId" % index)
		if e_unit != "":
			return {"ok": false, "error": e_unit}
		var unit_id := str(raw["unitId"])
		var team: Array = teams[raw["side"]]
		var instance_matches: Array = team.filter(func(u): return str(u["instanceId"]) == unit_id)
		var legacy_matches: Array = team.filter(func(u): return str(u["id"]) == unit_id)
		if not explicit_ids.has(unit_id) and legacy_matches.size() > 1:
			return {"ok": false, "error": "ambiguous actor reference: %s; use unique instanceId" % unit_id}
		if instance_matches.size() == 0:
			return {"ok": false, "error": "invalid schedule reference: unitId %s not found on %s" % [unit_id, raw["side"]]}
		if instance_matches.size() > 1:
			return {"ok": false, "error": "ambiguous duplicate instanceId: %s" % unit_id}
		if raw.get("skillId") != null:
			var e_skill := _validate_number(raw["skillId"], "schedule entry %d skillId" % index, 1.0, MAX_POWER, true)
			if e_skill != "":
				return {"ok": false, "error": e_skill}
		if raw.get("extraAction") != null and typeof(raw["extraAction"]) != TYPE_BOOL:
			return {"ok": false, "error": "invalid schedule entry %d extraAction: must be boolean" % index}
		var extra: bool = raw.get("extraAction") == true
		var reason = null
		if extra:
			if typeof(raw.get("extraActionReason")) != TYPE_STRING or str(raw["extraActionReason"]).strip_edges().length() == 0:
				return {"ok": false, "error": "invalid schedule entry %d: intentional extra action needs extraActionReason" % index}
			reason = str(raw["extraActionReason"]).strip_edges()
		var key := "%s|%s|%s" % [str(int(raw["round"])), raw["side"], unit_id]
		var count: int = keys.get(key, 0)
		if count > 0 and not extra:
			return {"ok": false, "error": "duplicate scheduled action for %s in round %s" % [unit_id, str(int(raw["round"]))]}
		if count > MAX_EXTRA_ACTIONS_PER_UNIT_ROUND:
			return {"ok": false, "error": "invalid schedule: more than %d extra actions for %s in round %s" % [MAX_EXTRA_ACTIONS_PER_UNIT_ROUND, unit_id, str(int(raw["round"]))]}
		keys[key] = count + 1
		var entry: Dictionary = raw.duplicate(true)
		entry["side"] = raw["side"]
		entry["unitId"] = unit_id
		entry["skillId"] = raw.get("skillId")
		entry["extraAction"] = extra
		entry["extraActionReason"] = reason
		out.append(entry)
	result["schedule"] = out
	return result

# ---------- simulation ----------

func _has_effect(result) -> bool:
	if not (result is Dictionary) or not (result.get("applied") is Array):
		return false
	for a in result["applied"]:
		if a is Dictionary:
			for e in a.get("applied", []):
				if e != null and e.get("skipped") != true:
					return true
	return false

func _plan_needs_enemy(plan) -> bool:
	if not (plan is Dictionary) or not (plan.get("actions") is Array):
		return true
	for a in plan["actions"]:
		if BattleEngine.TARGETS_NEEDING_ENEMY.has(String(a.get("target", ""))):
			return true
	return false

func _skill_ids_of(unit: Dictionary) -> Array:
	var out: Array = []
	for s in unit.get("skills", []):
		out.append(float(s))
	return out

func run(scenario: Dictionary = {}) -> Dictionary:
	# Validate the complete scenario before any RNG, log or battle-state change.
	if not (scenario is Dictionary):
		return {"status": "INVALID_SCENARIO", "reason": "invalid scenario: must be an object"}
	if scenario.get("allies") != null and not (scenario["allies"] is Array):
		return {"status": "INVALID_SCENARIO", "reason": "invalid scenario: allies must be an array"}
	if scenario.get("enemies") != null and not (scenario["enemies"] is Array):
		return {"status": "INVALID_SCENARIO", "reason": "invalid scenario: enemies must be an array"}
	var rounds_limit := max_rounds
	if scenario.get("maxRounds") != null:
		var e_rounds := _validate_number(scenario["maxRounds"], "maxRounds", 1.0, float(MAX_ROUNDS), true)
		if e_rounds != "":
			return {"status": "INVALID_SCENARIO", "reason": e_rounds}
		rounds_limit = int(scenario["maxRounds"])
	var raw_allies: Array = scenario.get("allies", [])
	var raw_enemies: Array = scenario.get("enemies", [])
	if raw_allies.size() > MAX_UNITS_PER_SIDE:
		return {"status": "INVALID_SCENARIO", "reason": "invalid scenario: more than %d allies" % MAX_UNITS_PER_SIDE}
	if raw_enemies.size() > MAX_UNITS_PER_SIDE:
		return {"status": "INVALID_SCENARIO", "reason": "invalid scenario: more than %d enemies" % MAX_UNITS_PER_SIDE}
	var explicit_ids: Dictionary = {}
	var used_ids: Dictionary = {}
	var e1 := _reserve_explicit_ids(raw_allies, "allies", explicit_ids, used_ids)
	if e1 != "":
		return {"status": "INVALID_SCENARIO", "reason": e1}
	var e2 := _reserve_explicit_ids(raw_enemies, "enemies", explicit_ids, used_ids)
	if e2 != "":
		return {"status": "INVALID_SCENARIO", "reason": e2}
	var allies := _prepare_units(raw_allies, "allies", used_ids)
	var enemies := _prepare_units(raw_enemies, "enemies", used_ids)
	if allies.is_empty() or enemies.is_empty():
		return {"status": "INVALID_SCENARIO", "reason": "both sides need at least one unit"}
	var schedule_result := _validate_schedule(scenario.get("schedule"), allies, enemies, rounds_limit, explicit_ids)
	if not schedule_result["ok"]:
		return {"status": "INVALID_SCENARIO", "reason": schedule_result["error"]}
	var schedule = schedule_result["schedule"]
	var units: Array = []
	units.append_array(allies)
	units.append_array(enemies)
	var start_log: int = engine.log_ref.events.size()
	var start_rng: int = engine.rng.draws.size()
	if engine.mode == "STRICT":
		var ev := engine.log_ref.record({"kind": "battle.sim.unsupported", "mode": "STRICT", "reason": "multi-turn simulation is EXPERIMENTAL_ONLY"})
		return {
			"status": "UNSUPPORTED", "mode": "STRICT", "outcome": "unsupported",
			"reason": "STRICT forbids experimental battle simulation", "events": [ev], "rngLog": [],
			"rounds": [], "finalState": {"allies": (scenario.get("allies", []) as Array).duplicate(true), "enemies": (scenario.get("enemies", []) as Array).duplicate(true)},
			"mutated": false
		}
	var state := {
		"scenario": scenario, "allies": allies, "enemies": enemies, "units": units, "maxRounds": rounds_limit,
		"schedule": schedule,
		"round": 0, "rounds": [], "outcome": null, "ended": false, "victoryEvent": null,
		"triggerQueue": [], "processedTriggers": {}, "triggerLog": [], "deathEventsSeen": {},
		"pendingDeaths": [],
		"totalDamageDealt": 0.0, "actionCounters": {"attempted": 0, "triggered": 0, "applied": 0, "blocked": 0, "skipped": 0, "unsupported": 0}
	}
	for round_index in range(1, rounds_limit + 1):
		if state["ended"]:
			break
		state["round"] = round_index
		var start_seq: int = engine.log_ref.events.size() + 1
		engine.log_ref.record({"kind": "round.start", "round": round_index})
		_apply_next_turn_debt(state)
		_drain_deaths(state, 0)
		_drain_trigger_queue(state)
		# Evaluate only after the complete pending trigger chain has settled.
		_update_outcome(state)
		var acts: Array
		if state["ended"]:
			acts = []
			for a in (state["schedule"] if state["schedule"] != null else []):
				if int(a["round"]) == round_index:
					acts.append(a.duplicate(true))
		else:
			acts = _actions_for_round(state, round_index)
		var ended_at_start: bool = state["ended"]
		for act in acts:
			if state["ended"]:
				# Preserve the scheduled missing-target diagnostic without entering the action
				# pipeline, advancing automatic slots or consuming statuses.
				if ended_at_start:
					var actor := _resolve_actor(state[act["side"]], act["unitId"])
					if actor != null and _is_alive(actor):
						var pick := _pick_skill(state, actor, act, false)
						var skill = engine.skills_db.skill(pick["skillId"])
						var ctx := _ctx_for(state, actor, act["side"], "during_battle")
						if skill != null and engine.experimental_eligibility(skill)["ok"] \
								and engine.triggers.trigger_of(int(skill["type"])) == "during_battle" \
								and not _is_alive(ctx.get("enemy")) and _plan_needs_enemy(engine._build_plan(skill, ctx)):
							state["actionCounters"]["attempted"] += 1
							engine.log_ref.record({
								"kind": "skill.action.attempted", "round": round_index, "side": act["side"],
								"unitId": _unit_ref(actor), "heroId": actor.get("heroId"), "skillId": pick["skillId"],
								"phase": "during_battle", "isTrigger": false, "depth": 0,
								"copied": pick["copied"] == true, "diagnosticOnly": true
							})
							state["actionCounters"]["skipped"] += 1
							engine.log_ref.record({
								"kind": "skill.action.result", "round": round_index, "side": act["side"],
								"unitId": _unit_ref(actor), "heroId": actor.get("heroId"), "skillId": pick["skillId"],
								"type": int(skill["type"]), "phase": "during_battle", "copied": pick["copied"] == true,
								"attempted": true, "triggered": false, "applied": false, "executed": false,
								"outcome": "skipped", "reason": "missing target", "roll": null, "blockedBy": null,
								"isTrigger": false, "depth": 0
							})
							continue
				engine.log_ref.record({"kind": "action.skipped", "round": round_index, "reason": "battle_over", "side": act["side"], "unitId": act["unitId"], "skillId": act.get("skillId")})
				continue
			var side: String = "enemies" if act["side"] == "enemies" else "allies"
			var team: Array = allies if side == "allies" else enemies
			var actor2 = _resolve_actor(team, act["unitId"])
			if actor2 == null:
				state["actionCounters"]["attempted"] += 1
				state["actionCounters"]["skipped"] += 1
				engine.log_ref.record({"kind": "action.skipped", "round": round_index, "reason": "missing_actor", "side": side, "unitId": act["unitId"], "skillId": act.get("skillId")})
				continue
			_execute_scheduled_action(state, actor2, side, act, 0, false, null)
			_drain_deaths(state, 0)
			_drain_trigger_queue(state)
			_update_outcome(state)
		if not state["ended"]:
			_tick_round_end(state)
			_update_outcome(state)
		else:
			# Still expire statuses at the end of the round in which the battle ended.
			_tick_round_end(state)
		var end_seq: int = engine.log_ref.events.size()
		var round_ev := engine.log_ref.record({"kind": "round.end", "round": round_index, "startSeq": start_seq, "endSeq": end_seq, "outcome": state["outcome"]})
		state["rounds"].append({"round": round_index, "startSeq": start_seq, "endSeq": round_ev["seq"], "outcomeAfterRound": state["outcome"]})
	# Victory and after-battle triggers run once after the battle ends.
	if state["outcome"] == "allies_win" or state["outcome"] == "enemies_win":
		var winner_side: String = "allies" if state["outcome"] == "allies_win" else "enemies"
		var win_ev := engine.log_ref.record({"kind": "battle.end", "round": state["round"], "outcome": state["outcome"], "winnerSide": winner_side})
		state["victoryEvent"] = win_ev
		for unit in (allies if winner_side == "allies" else enemies):
			for skill_id in _skill_ids_of(unit):
				var skill = engine.skills_db.skill(skill_id)
				if skill != null and engine.triggers.trigger_of(int(skill["type"])) == "on_victory":
					_enqueue_trigger(state, {
						"phase": "on_victory", "owner": unit, "side": winner_side, "skillId": skill_id,
						"sourceSeq": win_ev["seq"], "depth": 0, "event": null, "reason": "battle_won"
					})
		_drain_trigger_queue(state)
		for unit in units:
			if not _is_alive(unit):
				continue
			for skill_id in _skill_ids_of(unit):
				var skill = engine.skills_db.skill(skill_id)
				if skill != null and engine.triggers.trigger_of(int(skill["type"])) == "after_battle":
					_enqueue_trigger(state, {
						"phase": "after_battle", "owner": unit, "side": "allies" if allies.has(unit) else "enemies",
						"skillId": skill_id, "sourceSeq": win_ev["seq"], "depth": 0, "event": null, "reason": "battle_ended"
					})
		_drain_trigger_queue(state)
	elif state["outcome"] == "draw":
		engine.log_ref.record({"kind": "battle.end", "round": state["round"], "outcome": "draw", "winnerSide": null})
	var events: Array = engine.log_ref.events.slice(start_log)
	var rng_log: Array = engine.rng.draws.slice(start_rng)
	var trigger_log: Array = state["triggerLog"].duplicate(true)
	var duplicate_triggers := 0
	for t in state["triggerLog"]:
		if t.get("duplicate") == true:
			duplicate_triggers += 1
	var outcome_out = state["outcome"]
	if outcome_out == null:
		outcome_out = "ended" if state["ended"] else "max_rounds"
	return {
		"status": "EXPERIMENTAL_ONLY", "mode": engine.mode, "seed": engine.rng.seed_value,
		"outcome": outcome_out, "maxRounds": state["maxRounds"], "rounds": state["rounds"],
		"finalState": {"allies": (allies as Array).duplicate(true), "enemies": (enemies as Array).duplicate(true)},
		"summary": {
			"roundsPlayed": state["round"], "actionsAttempted": state["actionCounters"]["attempted"],
			"actionsTriggered": state["actionCounters"]["triggered"], "actionsApplied": state["actionCounters"]["applied"],
			"actionsBlocked": state["actionCounters"]["blocked"], "actionsSkipped": state["actionCounters"]["skipped"],
			"actionsUnsupported": state["actionCounters"]["unsupported"],
			"triggerAttempts": state["triggerLog"].size(), "duplicateTriggersSkipped": duplicate_triggers,
			"totalDamageDealt": state["totalDamageDealt"]
		},
		"events": events, "rngLog": rng_log, "triggerLog": trigger_log,
		"actionCounters": state["actionCounters"],
		"initial": {"allies": (scenario.get("allies", []) as Array).duplicate(true), "enemies": (scenario.get("enemies", []) as Array).duplicate(true)}
	}

func _resolve_actor(team: Array, ref) -> Variant:
	if ref == null:
		return null
	var key := str(ref)
	var matches: Array = team.filter(func(u): return str(u["instanceId"]) == key)
	if matches.size() > 1:
		push_error("ambiguous duplicate instanceId: %s" % key)
		return null
	return matches[0] if matches.size() > 0 else null

func _actions_for_round(state: Dictionary, round_index: int) -> Array:
	if state["schedule"] != null:
		var out: Array = []
		for a in state["schedule"]:
			if int(a["round"]) == round_index:
				out.append(a.duplicate(true))
		return out
	var acts: Array = []
	for side in ["allies", "enemies"]:
		var team: Array = state["allies"] if side == "allies" else state["enemies"]
		for unit in team:
			if not _is_alive(unit):
				continue
			var during: Array = []
			for id in _skill_ids_of(unit):
				var s = engine.skills_db.skill(id)
				if s != null and engine.triggers.trigger_of(int(s["type"])) == "during_battle":
					during.append(id)
			if during.is_empty():
				continue
			var idx := int(unit.get("autoSkillIndex", 0)) % during.size()
			var skill_id = during[idx]
			unit["autoSkillIndex"] = int(unit.get("autoSkillIndex", 0)) + 1
			acts.append({"side": side, "unitId": unit["instanceId"], "skillId": skill_id, "_auto": true})
	return acts

func _ctx_for(state: Dictionary, actor: Dictionary, side: String, phase: String, event = null) -> Dictionary:
	var own: Array = state["allies"] if side == "allies" else state["enemies"]
	var other: Array = state["enemies"] if side == "allies" else state["allies"]
	var enemy = null
	for u in other:
		if _is_alive(u):
			enemy = u
			break
	if enemy == null and other.size() > 0:
		enemy = other[0]
	var sasuke_dead := false
	for u in own:
		if u.get("isCommemSusanooSasuke") == true and u.get("alive") == false:
			sasuke_dead = true
	return {
		"self": actor, "enemy": enemy, "allies": own, "enemies": other,
		"round": state["round"], "phase": phase, "event": event,
		"gearPower": float(actor.get("gearPower", 0)),
		"damageDealt": float(actor.get("damageDealt", 0)),
		"sasukeDead": sasuke_dead
	}

# Skill selection only. No state mutation happens here.
func _pick_skill(state: Dictionary, actor: Dictionary, act: Dictionary, is_trigger: bool = false) -> Dictionary:
	var copied = null
	if not is_trigger:
		var statuses = actor.get("statuses")
		if statuses is Dictionary and statuses.get("copiedNinjutsu") is Dictionary:
			copied = statuses["copiedNinjutsu"].get("skillId")
		if copied == null:
			copied = actor.get("copiedNinjutsu")
	if copied != null:
		return {"skillId": float(copied), "copied": true}
	if act.get("skillId") != null:
		return {"skillId": float(act["skillId"]), "copied": false}
	var ids := _skill_ids_of(actor)
	if ids.size() > 0:
		return {"skillId": ids[0], "copied": false}
	return {"skillId": null, "copied": false}

func _record_result(state: Dictionary, round_index: int, side: String, actor: Dictionary, skill_id, pick: Dictionary, phase: String, is_trigger: bool, depth: int, outcome: String, fields: Dictionary) -> Dictionary:
	if outcome == "applied":
		state["actionCounters"]["applied"] += 1
	elif outcome == "blocked":
		state["actionCounters"]["blocked"] += 1
	elif outcome == "unsupported":
		state["actionCounters"]["unsupported"] += 1
	else:
		state["actionCounters"]["skipped"] += 1
	if fields.get("triggered") == true:
		state["actionCounters"]["triggered"] += 1
	return engine.log_ref.record({
		"kind": "skill.action.result", "round": round_index, "side": side, "unitId": _unit_ref(actor),
		"heroId": actor.get("heroId"), "skillId": skill_id, "type": fields.get("type"),
		"phase": phase, "copied": pick.get("copied") == true, "attempted": true,
		"triggered": fields.get("triggered") == true, "applied": fields.get("applied") == true,
		"executed": fields.get("executed") == true, "outcome": outcome, "reason": fields.get("reason"),
		"roll": fields.get("roll"), "blockedBy": fields.get("blockedBy"), "isTrigger": is_trigger, "depth": depth
	})

func _execute_scheduled_action(state: Dictionary, actor: Dictionary, side: String, act: Dictionary, depth: int = 0, is_trigger: bool = false, trigger = null) -> Dictionary:
	var round_index: int = state["round"]
	var phase: String = trigger["phase"] if trigger != null else "during_battle"
	var actor_id = _unit_ref(actor)
	var pick := _pick_skill(state, actor, act, is_trigger)
	var skill_id = pick["skillId"]
	state["actionCounters"]["attempted"] += 1
	var attempted_ev := engine.log_ref.record({
		"kind": "skill.action.attempted", "round": round_index, "side": side, "unitId": actor_id,
		"heroId": actor.get("heroId"), "skillId": skill_id, "phase": phase, "isTrigger": is_trigger,
		"depth": depth, "copied": pick["copied"] == true, "extraAction": act.get("extraAction") == true,
		"extraActionReason": act.get("extraActionReason")
	})
	if skill_id == null:
		var ev := _record_result(state, round_index, side, actor, skill_id, pick, phase, is_trigger, depth, "skipped", {"reason": "no skill configured"})
		return {"attemptedEv": attempted_ev, "resultEv": ev, "outcome": "skipped", "triggered": false, "applied": false}
	var skill = engine.skills_db.skill(skill_id)
	if skill == null:
		var ev := _record_result(state, round_index, side, actor, skill_id, pick, phase, is_trigger, depth, "unsupported", {"reason": "missing skill"})
		return {"attemptedEv": attempted_ev, "resultEv": ev, "outcome": "unsupported", "triggered": false, "applied": false}
	var eligible := engine.experimental_eligibility(skill)
	if not eligible["ok"]:
		var ev := _record_result(state, round_index, side, actor, skill_id, pick, phase, is_trigger, depth, "unsupported", {"type": int(skill["type"]), "reason": eligible["reason"]})
		return {"attemptedEv": attempted_ev, "resultEv": ev, "outcome": "unsupported", "triggered": false, "applied": false}
	var expected_phase: String = engine.triggers.trigger_of(int(skill["type"]))
	if phase != expected_phase:
		var ev := _record_result(state, round_index, side, actor, skill_id, pick, phase, is_trigger, depth, "skipped", {"type": int(skill["type"]), "reason": "phase is not %s" % expected_phase})
		return {"attemptedEv": attempted_ev, "resultEv": ev, "outcome": "skipped", "triggered": false, "applied": false}
	if not _is_alive(actor) and phase != "on_death" and phase != "on_victory":
		var ev := _record_result(state, round_index, side, actor, skill_id, pick, phase, is_trigger, depth, "skipped", {"type": int(skill["type"]), "reason": "actor is dead"})
		return {"attemptedEv": attempted_ev, "resultEv": ev, "outcome": "skipped", "triggered": false, "applied": false}
	if phase == "during_battle":
		for blocking in BLOCKING:
			if engine.buffs.has(actor, blocking):
				if blocking == "ninjutsuNegated":
					engine.buffs.remove(actor, blocking, skill_id, "negated_skill_consumed")
				var ev := _record_result(state, round_index, side, actor, skill_id, pick, phase, is_trigger, depth, "blocked", {"type": int(skill["type"]), "blockedBy": blocking, "reason": "blocked by status %s" % blocking})
				return {"attemptedEv": attempted_ev, "resultEv": ev, "outcome": "blocked", "triggered": false, "applied": false}
	var event = null
	if trigger != null:
		event = trigger.get("event")
	if event == null:
		event = act.get("event")
	if event == null and pick["copied"] == true:
		event = {"enemyActivatedNinjutsu": true, "enemySkillId": skill_id}
	var ctx := _ctx_for(state, actor, side, phase, event)
	var plan := engine._build_plan(skill, ctx)
	if not _is_alive(ctx.get("enemy")) and _plan_needs_enemy(plan):
		var ev := _record_result(state, round_index, side, actor, skill_id, pick, phase, is_trigger, depth, "skipped", {"type": int(skill["type"]), "reason": "missing target"})
		return {"attemptedEv": attempted_ev, "resultEv": ev, "outcome": "skipped", "triggered": false, "applied": false}
	var result := engine.execute_skill(skill_id, ctx)
	var did_apply := _has_effect(result)
	var hostile_blocked := false
	for e in result.get("logEvents", []):
		if e is Dictionary and (e.get("kind") == "effect.blocked_immunity" or e.get("kind") == "effect.countered"):
			hostile_blocked = true
	var outcome: String
	if result.get("status") == "UNSUPPORTED" or result.get("outcome") == "unsupported":
		outcome = "unsupported"
	elif result.get("outcome") == "blocked" or result.get("blocked") == true:
		outcome = "blocked"
	elif result.get("executed") != true or result.get("triggered") != true:
		outcome = "skipped"
	elif hostile_blocked and not did_apply:
		outcome = "blocked"
	else:
		outcome = "applied" if did_apply else "skipped"
	var triggered: bool = result.get("triggered") == true
	if pick["copied"] == true and triggered and result.get("status") == "EXPERIMENTAL_ONLY":
		var copy_source = null
		var statuses = actor.get("statuses")
		if statuses is Dictionary and statuses.get("copiedNinjutsu") is Dictionary:
			copy_source = statuses["copiedNinjutsu"].get("sourceSkillId")
		engine.buffs.remove(actor, "copiedNinjutsu", skill_id, "copied_skill_used")
		actor["copiedNinjutsu"] = null
		engine.log_ref.record({"kind": "copied_skill.use", "round": round_index, "unitId": actor_id, "heroId": actor.get("heroId"), "skillId": skill_id, "sourceSkillId": copy_source})
	var reason = null
	if outcome != "applied":
		reason = result.get("reason")
		if reason == null and result.get("condition") is Dictionary and result["condition"].get("ok") == false:
			reason = result["condition"].get("reason")
		if reason == null and hostile_blocked:
			reason = "hostile effect blocked by immunity or counter"
		if reason == null:
			reason = "blocked" if outcome == "blocked" else "no effect applied"
	var result_ev := _record_result(state, round_index, side, actor, skill_id, pick, phase, is_trigger, depth, outcome, {
		"type": int(skill["type"]), "triggered": triggered, "applied": did_apply,
		"executed": result.get("executed") == true, "reason": reason,
		"roll": result.get("roll"), "blockedBy": result.get("blockedBy")
	})
	# Accumulate damage dealt by this actor for after-battle healing policies.
	for app in result.get("applied", []):
		if not (app is Dictionary):
			continue
		for entry in app.get("applied", []):
			if entry is Dictionary and entry.get("skipped") != true and typeof(entry.get("delta")) in [TYPE_FLOAT, TYPE_INT] and float(entry["delta"]) < 0.0:
				actor["damageDealt"] = float(actor.get("damageDealt", 0)) + absf(float(entry["delta"]))
				state["totalDamageDealt"] = float(state["totalDamageDealt"]) + absf(float(entry["delta"]))
	# Reaction/passive triggers only from direct successful activations to prevent recursive loops.
	if triggered and not is_trigger and depth == 0:
		var other_side: String = OPPOSITE[side]
		var other_team: Array = state["allies"] if other_side == "allies" else state["enemies"]
		for unit in other_team:
			for id in _skill_ids_of(unit):
				var s = engine.skills_db.skill(id)
				if s == null:
					continue
				var ph: String = engine.triggers.trigger_of(int(s["type"]))
				if ph == "reaction" or (int(s["type"]) == 15 and ph == "passive"):
					_enqueue_trigger(state, {
						"phase": ph, "owner": unit, "side": other_side, "skillId": id,
						"sourceSeq": result_ev["seq"], "depth": depth + 1,
						"event": {"enemyActivatedNinjutsu": true, "enemySkillId": skill_id},
						"reason": "enemy_ninjutsu_triggered"
					})
	for ev in result.get("logEvents", []):
		if ev is Dictionary and ev.get("kind") == "unit.death":
			_collect_death(state, ev)
	return {"attemptedEv": attempted_ev, "resultEv": result_ev, "outcome": outcome, "triggered": triggered, "applied": did_apply, "result": result}

func _collect_death(state: Dictionary, ev: Dictionary) -> void:
	var seq = ev.get("seq")
	if state["deathEventsSeen"].has(seq):
		return
	state["deathEventsSeen"][seq] = true
	var ref = ev.get("targetInstanceId")
	if ref == null:
		ref = ev.get("targetUnitId")
	var in_allies = null
	var in_enemies = null
	for u in state["allies"]:
		if str(u["instanceId"]) == str(ref):
			in_allies = u
			break
	for u in state["enemies"]:
		if str(u["instanceId"]) == str(ref):
			in_enemies = u
			break
	var side: String = "allies" if in_allies != null else "enemies"
	var unit = in_allies if in_allies != null else in_enemies
	state["pendingDeaths"].append({"side": side, "unit": unit, "seq": seq, "round": ev.get("round")})

func _drain_deaths(state: Dictionary, depth: int) -> void:
	if state["pendingDeaths"].is_empty():
		return
	var deaths: Array = state["pendingDeaths"].duplicate()
	state["pendingDeaths"].clear()
	for death in deaths:
		var unit = death["unit"]
		if unit == null:
			continue
		var team: Array = state["allies"] if death["side"] == "allies" else state["enemies"]
		for owner in team:
			for skill_id in _skill_ids_of(owner):
				var skill = engine.skills_db.skill(skill_id)
				if skill == null:
					continue
				var phase: String = engine.triggers.trigger_of(int(skill["type"]))
				if phase == "on_death" and owner == unit:
					_enqueue_trigger(state, {"phase": phase, "owner": owner, "side": death["side"], "skillId": skill_id, "sourceSeq": death["seq"], "depth": depth, "event": null, "reason": "owner_died"})
				if int(skill["type"]) == 42 and unit.get("isCommemSusanooSasuke") == true:
					_enqueue_trigger(state, {"phase": "passive", "owner": owner, "side": death["side"], "skillId": skill_id, "sourceSeq": death["seq"], "depth": depth, "event": null, "reason": "commem_sasuke_died"})

func _enqueue_trigger(state: Dictionary, t: Dictionary) -> bool:
	var owner_id = _unit_ref(t["owner"])
	var key := "%s|%s|%s|%s|%s" % [t["phase"], t["side"], str(owner_id), str(t["skillId"]), str(t["sourceSeq"])]
	if state["processedTriggers"].has(key):
		var copy: Dictionary = t.duplicate(false)
		copy["duplicate"] = true
		copy["skipped"] = true
		copy["reason"] = "duplicate trigger for same source event"
		state["triggerLog"].append(copy)
		engine.log_ref.record({"kind": "trigger.duplicate_skipped", "round": state["round"], "phase": t["phase"], "side": t["side"], "unitId": owner_id, "skillId": t["skillId"], "sourceSeq": t["sourceSeq"]})
		return false
	if int(t["depth"]) > max_trigger_depth:
		var copy: Dictionary = t.duplicate(false)
		copy["skipped"] = true
		copy["reason"] = "max trigger depth exceeded"
		state["triggerLog"].append(copy)
		engine.log_ref.record({"kind": "trigger.depth_skipped", "round": state["round"], "phase": t["phase"], "side": t["side"], "unitId": owner_id, "skillId": t["skillId"], "depth": t["depth"]})
		return false
	state["processedTriggers"][key] = true
	state["triggerQueue"].append(t)
	var entry: Dictionary = t.duplicate(false)
	entry["duplicate"] = false
	entry["skipped"] = false
	state["triggerLog"].append(entry)
	return true

func _drain_trigger_queue(state: Dictionary) -> void:
	var guard := 0
	while not state["triggerQueue"].is_empty():
		guard += 1
		if guard > 256:
			engine.log_ref.record({"kind": "trigger.queue_guard", "round": state["round"], "remaining": state["triggerQueue"].size()})
			break
		var t: Dictionary = state["triggerQueue"].pop_front()
		var owner_id = _unit_ref(t["owner"])
		engine.log_ref.record({"kind": "trigger.start", "round": state["round"], "phase": t["phase"], "side": t["side"], "unitId": owner_id, "heroId": t["owner"].get("heroId"), "skillId": t["skillId"], "sourceSeq": t["sourceSeq"], "reason": t["reason"], "depth": t["depth"]})
		_execute_scheduled_action(state, t["owner"], t["side"], {"unitId": owner_id, "skillId": t["skillId"], "event": t.get("event")}, int(t["depth"]), true, t)
		_drain_deaths(state, int(t["depth"]) + 1)

func _update_outcome(state: Dictionary) -> Variant:
	var a_alive := false
	for u in state["allies"]:
		if _is_alive(u):
			a_alive = true
			break
	var e_alive := false
	for u in state["enemies"]:
		if _is_alive(u):
			e_alive = true
			break
	if state["outcome"] != null:
		return state["outcome"]
	if a_alive and not e_alive:
		state["outcome"] = "allies_win"
	elif not a_alive and e_alive:
		state["outcome"] = "enemies_win"
	elif not a_alive and not e_alive:
		state["outcome"] = "draw"
	else:
		state["outcome"] = null
	if state["outcome"] != null:
		state["ended"] = true
	return state["outcome"]

func _apply_next_turn_debt(state: Dictionary) -> void:
	for unit in state["units"]:
		if unit.get("nextTurnDebtPct") == null:
			continue
		var pct := float(unit["nextTurnDebtPct"])
		var source_skill_id = unit.get("nextTurnDebtSourceSkillId")
		var source_round = unit.get("nextTurnDebtSourceRound")
		unit["nextTurnDebtPct"] = null
		unit["nextTurnDebtSourceSkillId"] = null
		unit["nextTurnDebtSourceRound"] = null
		var ref = _unit_ref(unit)
		if not _is_alive(unit):
			engine.log_ref.record({"kind": "unit.next_turn_debt", "round": state["round"], "target": ref, "instanceId": ref, "pct": pct, "sourceSkillId": source_skill_id, "sourceRound": source_round, "applied": false, "reason": "unit is dead"})
			continue
		var before := float(unit["power"])
		var after: float = maxf(0.0, before - before * pct / 100.0)
		unit["power"] = after
		engine.log_ref.record({"kind": "unit.next_turn_debt", "round": state["round"], "target": ref, "instanceId": ref, "pct": pct, "sourceSkillId": source_skill_id, "sourceRound": source_round, "before": before, "after": after, "delta": after - before, "applied": true})
		if after <= 0.0:
			unit["power"] = 0.0
			unit["alive"] = false
			var ev := engine.log_ref.record({"kind": "unit.death", "round": state["round"], "target": ref, "targetUnitId": ref, "targetInstanceId": ref, "cause": "next_turn_debt", "alive": false})
			_collect_death(state, ev)

func _tick_round_end(state: Dictionary) -> void:
	for unit in state["units"]:
		var expired := engine.buffs.tick(unit)
		if not expired.is_empty():
			engine.log_ref.record({"kind": "unit.status_expired", "round": state["round"], "unitId": _unit_ref(unit), "expired": expired})
