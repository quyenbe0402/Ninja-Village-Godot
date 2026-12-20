# SEQUENTIAL_BP_V1 / SEQUENTIAL_BP_V2 - experimental sequential confrontation model (EXPERIMENTAL_ONLY).
# Ported 1:1 from engine/sequential_combat.mjs. Not a recovered original battle formula.
# Evidence for the collision rule is APK A (Ninja Coming 1.0.6) sample 14/14 and
# cross-version video observations 84/84; no direct C 8.1 battle evidence exists.
# Rules version 1 = SEQUENTIAL_BP_V1 (historical fixed allies-first pre-contact order);
# rules version 2 = SEQUENTIAL_BP_V2 (seeded pre-contact side order, G19 fix).
class_name SequentialBattleSimulator
extends BattleSimulator

const COMBAT_MODEL_V1 := "SEQUENTIAL_BP_V1"
const COMBAT_MODEL_V2 := "SEQUENTIAL_BP_V2"
const COMBAT_MODEL_VERSION := "2"
const DEFAULT_MAX_CONFRONTATIONS := 100
const MAX_CONFRONTATIONS := 10000
const DEFAULT_MAX_REVIVES_PER_UNIT := 1
const MAX_REVIVES_PER_UNIT := 10
const REVIVAL_SKILL_TYPES := [19, 20]

var max_confrontations: int = DEFAULT_MAX_CONFRONTATIONS
var max_revives_per_unit: int = DEFAULT_MAX_REVIVES_PER_UNIT
var combat_model: String = COMBAT_MODEL_V2
var combat_model_version: String = COMBAT_MODEL_VERSION

func _init(p_engine: BattleEngine, p_max_rounds: int = 10, p_max_trigger_depth: int = 4, p_max_confrontations: int = DEFAULT_MAX_CONFRONTATIONS, p_max_revives: int = DEFAULT_MAX_REVIVES_PER_UNIT, p_combat_model: String = COMBAT_MODEL_V2, p_combat_model_version: String = "") -> void:
	super._init(p_engine, p_max_rounds, p_max_trigger_depth)
	var requested_version := p_combat_model_version
	if requested_version == "":
		requested_version = "1" if p_combat_model == COMBAT_MODEL_V1 else COMBAT_MODEL_VERSION
	if requested_version != "1" and requested_version != "2":
		push_error("unknown combatModelVersion: " + requested_version)
		requested_version = COMBAT_MODEL_VERSION
	combat_model_version = requested_version
	combat_model = COMBAT_MODEL_V1 if combat_model_version == "1" else COMBAT_MODEL_V2
	var e1 := _validate_number(p_max_confrontations, "maxConfrontations", 1.0, float(MAX_CONFRONTATIONS), true)
	if e1 != "":
		push_error(e1)
		p_max_confrontations = DEFAULT_MAX_CONFRONTATIONS
	var e2 := _validate_number(p_max_revives, "maxRevivesPerUnit", 0.0, float(MAX_REVIVES_PER_UNIT), true)
	if e2 != "":
		push_error(e2)
		p_max_revives = DEFAULT_MAX_REVIVES_PER_UNIT
	max_confrontations = int(p_max_confrontations)
	max_revives_per_unit = int(p_max_revives)

func _active_unit(state: Dictionary, side: String) -> Variant:
	var team: Array = state["allies"] if side == "allies" else state["enemies"]
	for u in team:
		if _is_alive(u):
			return u
	return null

func _any_alive(team: Array) -> bool:
	for u in team:
		if _is_alive(u):
			return true
	return false

func _revive_limit_map(state: Dictionary) -> Dictionary:
	var out: Dictionary = {}
	for u in state["units"]:
		var id := str(_unit_ref(u))
		if int((state["reviveCounts"] as Dictionary).get(id, 0)) >= int(state["maxRevivesPerUnit"]):
			out[id] = true
	return out

# Sequential contexts: the opposing target is the active (first living) enemy,
# while team-wide skills still see and affect the full ordered roster including reserves.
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
		"round": int(state["round"]), "phase": phase, "event": event,
		"gearPower": float(actor.get("gearPower", 0)),
		"damageDealt": float(actor.get("damageDealt", 0)),
		"sasukeDead": sasuke_dead,
		"reviveLimitReached": _revive_limit_map(state)
	}

# Reserve units do not react/act unless an explicit passive/death effect applies.
func _enqueue_trigger(state: Dictionary, t: Dictionary) -> bool:
	if t.get("reason") == "enemy_ninjutsu_triggered":
		var active = _active_unit(state, str(t["side"]))
		if active == null or str(_unit_ref(active)) != str(_unit_ref(t["owner"])):
			engine.log_ref.record({
				"kind": "trigger.reserve_skipped", "round": int(state["round"]), "phase": t["phase"],
				"side": t["side"], "unitId": _unit_ref(t["owner"]), "skillId": t["skillId"],
				"reason": "reserve unit does not take ordinary reactions"
			})
			return false
	return super._enqueue_trigger(state, t)

func _settle_deaths_and_triggers(state: Dictionary) -> void:
	var guard := 0
	while true:
		_drain_deaths(state, 0)
		_drain_trigger_queue(state)
		var pending: int = (state["pendingDeaths"] as Array).size()
		var triggers: int = (state["triggerQueue"] as Array).size()
		if pending == 0 and triggers == 0:
			break
		guard += 1
		if guard > 256:
			engine.log_ref.record({"kind": "settle.guard", "round": int(state["round"]), "pendingDeaths": pending, "triggers": triggers})
			break

func _note_revives_from_result(state: Dictionary, r: Dictionary) -> void:
	if not r.has("result") or not (r["result"] is Dictionary):
		return
	for ev in r["result"].get("logEvents", []):
		if not (ev is Dictionary) or ev.get("kind") != "unit.revive":
			continue
		var id := ""
		for key in ["targetInstanceId", "targetUnitId", "target"]:
			if ev.get(key) != null:
				id = str(ev[key])
				break
		if id == "":
			continue
		(state["reviveCounts"] as Dictionary)[id] = int((state["reviveCounts"] as Dictionary).get(id, 0)) + 1
		state["reviveCount"] = int(state["reviveCount"]) + 1
		(state["revives"] as Array).append({"round": int(state["round"]), "target": id, "power": ev.get("power")})

func _revival_skills_of(unit: Dictionary) -> Array:
	var out: Array = []
	for id in _skill_ids_of(unit):
		var s = engine.skills_db.skill(id)
		if s != null and REVIVAL_SKILL_TYPES.has(int(s["type"])):
			out.append(id)
	return out

# Eligible revival effects run after death processing and before final winner/outcome.
# Policy: a living unit that did not already act in the pre-contact phase may use one
# revival skill once per confrontation. Poison and the finite revive cap are enforced
# by the skill engine. This ordering is EXPERIMENTAL and configurable through limits.
func _process_revivals(state: Dictionary, _phase: String) -> void:
	for side in ["allies", "enemies"]:
		var team: Array = state["allies"] if side == "allies" else state["enemies"]
		var dead: Array = []
		var eligible_dead: Array = []
		for u in team:
			if not _is_alive(u):
				dead.append(u)
				if int((state["reviveCounts"] as Dictionary).get(str(_unit_ref(u)), 0)) < int(state["maxRevivesPerUnit"]):
					eligible_dead.append(u)
		if dead.is_empty() or eligible_dead.is_empty():
			continue
		for candidate in team:
			if not _is_alive(candidate):
				continue
			if (state["preContactActors"] as Dictionary).has(str(_unit_ref(candidate))):
				continue
			var skills := _revival_skills_of(candidate)
			if skills.is_empty():
				continue
			for skill_id in skills:
				var key := "%d|%s|%s" % [int(state["round"]), str(_unit_ref(candidate)), str(skill_id)]
				if (state["actionKeys"] as Dictionary).has(key):
					continue
				(state["actionKeys"] as Dictionary)[key] = true
				var r := _execute_scheduled_action(state, candidate, side, {"unitId": _unit_ref(candidate), "skillId": skill_id}, 0, false, null)
				_note_revives_from_result(state, r)
				_settle_deaths_and_triggers(state)
				break

func _process_replacements(state: Dictionary, reason: String) -> void:
	for side in ["allies", "enemies"]:
		var team: Array = state["allies"] if side == "allies" else state["enemies"]
		var first_alive_idx := -1
		for i in team.size():
			if _is_alive(team[i]):
				first_alive_idx = i
				break
		var limit: int = team.size() if first_alive_idx == -1 else first_alive_idx
		var replacement_unit = null if first_alive_idx == -1 else team[first_alive_idx]
		var replacement_id = null if replacement_unit == null else str(_unit_ref(replacement_unit))
		for i in limit:
			var dead_unit: Dictionary = team[i]
			var id := str(_unit_ref(dead_unit))
			if (state["replacedDead"] as Dictionary).has(id):
				continue
			(state["replacedDead"] as Dictionary)[id] = true
			engine.log_ref.record({
				"kind": "unit.replaced", "round": int(state["round"]), "confrontation": int(state["round"]), "side": side,
				"eliminated": id, "eliminatedInstanceId": id,
				"replacement": replacement_id, "replacementInstanceId": replacement_id,
				"replacementHeroId": null if replacement_unit == null else replacement_unit.get("heroId"),
				"reason": reason, "alive": false
			})
			(state["replacements"] as Array).append({"round": int(state["round"]), "side": side, "eliminated": id, "replacement": replacement_id, "reason": reason})
			state["replacementCount"] = int(state["replacementCount"]) + 1

func _during_skills_of(unit: Dictionary) -> Array:
	var out: Array = []
	for id in _skill_ids_of(unit):
		var s = engine.skills_db.skill(id)
		if s != null and engine.triggers.trigger_of(int(s["type"])) == "during_battle":
			out.append(id)
	return out

func run(scenario: Dictionary = {}) -> Dictionary:
	if scenario.get("allies") != null and not (scenario["allies"] is Array):
		return {"status": "INVALID_SCENARIO", "combatModel": combat_model, "reason": "invalid scenario: allies must be an array"}
	if scenario.get("enemies") != null and not (scenario["enemies"] is Array):
		return {"status": "INVALID_SCENARIO", "combatModel": combat_model, "reason": "invalid scenario: enemies must be an array"}
	var local_max_confrontations := max_confrontations
	if scenario.get("maxConfrontations") != null:
		var ec := _validate_number(scenario["maxConfrontations"], "maxConfrontations", 1.0, float(MAX_CONFRONTATIONS), true)
		if ec != "":
			return {"status": "INVALID_SCENARIO", "combatModel": combat_model, "reason": ec}
		local_max_confrontations = int(scenario["maxConfrontations"])
	var local_max_revives := max_revives_per_unit
	if scenario.get("maxRevivesPerUnit") != null:
		var er := _validate_number(scenario["maxRevivesPerUnit"], "maxRevivesPerUnit", 0.0, float(MAX_REVIVES_PER_UNIT), true)
		if er != "":
			return {"status": "INVALID_SCENARIO", "combatModel": combat_model, "reason": er}
		local_max_revives = int(scenario["maxRevivesPerUnit"])
	if scenario.get("maxRounds") != null:
		var em := _validate_number(scenario["maxRounds"], "maxRounds", 1.0, 100.0, true)
		if em != "":
			return {"status": "INVALID_SCENARIO", "combatModel": combat_model, "reason": em}
	if scenario.get("schedule") != null:
		return {"status": "INVALID_SCENARIO", "combatModel": combat_model, "reason": "%s does not use an action schedule" % combat_model}
	var raw_allies: Array = scenario.get("allies", [])
	var raw_enemies: Array = scenario.get("enemies", [])
	if raw_allies.size() > MAX_UNITS_PER_SIDE:
		return {"status": "INVALID_SCENARIO", "combatModel": combat_model, "reason": "invalid scenario: more than %d allies" % MAX_UNITS_PER_SIDE}
	if raw_enemies.size() > MAX_UNITS_PER_SIDE:
		return {"status": "INVALID_SCENARIO", "combatModel": combat_model, "reason": "invalid scenario: more than %d enemies" % MAX_UNITS_PER_SIDE}
	var explicit_ids: Dictionary = {}
	var used_ids: Dictionary = {}
	var e1 := _reserve_explicit_ids(raw_allies, "allies", explicit_ids, used_ids)
	if e1 != "":
		return {"status": "INVALID_SCENARIO", "combatModel": combat_model, "reason": e1}
	var e2 := _reserve_explicit_ids(raw_enemies, "enemies", explicit_ids, used_ids)
	if e2 != "":
		return {"status": "INVALID_SCENARIO", "combatModel": combat_model, "reason": e2}
	var allies := _prepare_units(raw_allies, "allies", used_ids)
	var enemies := _prepare_units(raw_enemies, "enemies", used_ids)
	if allies.is_empty() or enemies.is_empty():
		return {"status": "INVALID_SCENARIO", "combatModel": combat_model, "reason": "both sides need at least one unit"}
	var units: Array = []
	units.append_array(allies)
	units.append_array(enemies)
	var start_log: int = engine.log_ref.events.size()
	var start_rng: int = engine.rng.draws.size()
	if engine.mode == "STRICT":
		var ev := engine.log_ref.record({"kind": "battle.sim.unsupported", "mode": "STRICT", "combatModel": combat_model, "reason": "%s simulation is EXPERIMENTAL_ONLY" % combat_model})
		return {
			"status": "UNSUPPORTED", "mode": "STRICT", "combatModel": combat_model, "combatModelVersion": combat_model_version,
			"outcome": "unsupported", "reason": "STRICT forbids experimental battle simulation", "events": [ev], "rngLog": [], "rounds": [],
			"finalState": {"allies": (scenario.get("allies", []) as Array).duplicate(true), "enemies": (scenario.get("enemies", []) as Array).duplicate(true)},
			"mutated": false
		}
	var state := {
		"scenario": scenario, "allies": allies, "enemies": enemies, "units": units,
		"maxConfrontations": local_max_confrontations, "maxRevivesPerUnit": local_max_revives,
		"round": 0, "rounds": [], "outcome": null, "ended": false, "victoryEvent": null,
		"triggerQueue": [], "processedTriggers": {}, "triggerLog": [], "deathEventsSeen": {},
		"pendingDeaths": [], "totalDamageDealt": 0.0,
		"actionCounters": {"attempted": 0, "triggered": 0, "applied": 0, "blocked": 0, "skipped": 0, "unsupported": 0},
		"reviveCounts": {}, "reviveCount": 0, "revives": [], "replacements": [], "replacementCount": 0,
		"replacedDead": {}, "actionKeys": {}, "preContactActors": {},
		"collisionCount": 0, "deathCount": 0, "lastCollision": null, "safetyLimitReached": false
	}
	var ally_ids: Array = []
	for u in allies:
		ally_ids.append(_unit_ref(u))
	var enemy_ids: Array = []
	for u in enemies:
		enemy_ids.append(_unit_ref(u))
	engine.log_ref.record({
		"kind": "battle.init", "round": 0, "combatModel": combat_model, "combatModelVersion": combat_model_version,
		"allies": ally_ids, "enemies": enemy_ids, "maxConfrontations": local_max_confrontations, "maxRevivesPerUnit": local_max_revives
	})

	for round_index in range(1, local_max_confrontations + 1):
		if state["ended"]:
			break
		state["round"] = round_index
		state["lastCollision"] = null
		var start_seq: int = engine.log_ref.events.size() + 1
		engine.log_ref.record({"kind": "round.start", "round": round_index, "confrontation": round_index, "combatModel": combat_model})
		# 1) Active pair selection and 2) pending deferred effects.
		var pair_a = _active_unit(state, "allies")
		var pair_b = _active_unit(state, "enemies")
		engine.log_ref.record({"kind": "active_pair", "round": round_index, "confrontation": round_index, "phase": "start",
			"allies": null if pair_a == null else _unit_ref(pair_a), "enemies": null if pair_b == null else _unit_ref(pair_b)})
		_apply_next_turn_debt(state)
		_settle_deaths_and_triggers(state)
		_update_outcome(state)
		if state["ended"]:
			_process_replacements(state, "deferred_effect")
			_tick_round_end(state)
			var end_seq0: int = engine.log_ref.events.size()
			var rev0 := engine.log_ref.record({"kind": "round.end", "round": round_index, "confrontation": round_index, "startSeq": start_seq, "endSeq": end_seq0, "outcome": state["outcome"], "collision": null})
			(state["rounds"] as Array).append({"round": round_index, "confrontation": round_index, "startSeq": start_seq, "endSeq": rev0["seq"], "outcomeAfterRound": state["outcome"], "collision": null})
			continue

		# 3) Pre-contact skill activation: only the active pair selected at start acts.
		pair_a = _active_unit(state, "allies")
		pair_b = _active_unit(state, "enemies")
		engine.log_ref.record({"kind": "active_pair", "round": round_index, "confrontation": round_index, "phase": "pre_contact",
			"allies": null if pair_a == null else _unit_ref(pair_a), "enemies": null if pair_b == null else _unit_ref(pair_b)})
		var during_a: Array = _during_skills_of(pair_a) if pair_a != null and _is_alive(pair_a) else []
		var during_b: Array = _during_skills_of(pair_b) if pair_b != null and _is_alive(pair_b) else []
		# EXPERIMENTAL policy (G19): when both active units can act before contact,
		# draw which side acts first from the seeded RNG so neither side has a fixed
		# first-mover advantage. When only one side can act, no extra RNG draw is made.
		var both_act: bool = not during_a.is_empty() and not during_b.is_empty()
		# Rules version 1 (SEQUENTIAL_BP_V1) keeps its historical fixed allies-first
		# order so saved battles replay unchanged. Version 2 (SEQUENTIAL_BP_V2)
		# draws the side order from the seeded RNG; combine two 1-bit draws because
		# the deterministic LCG first draw is biased toward the low half for common
		# seed ranges. One-sided battles never draw an order value.
		var side_draw := 0
		if both_act and combat_model_version == "2":
			side_draw = engine.rng.draw(2) ^ engine.rng.draw(2)
		var first_side := "allies" if side_draw == 0 else "enemies"
		var side_order: Array = ["allies", "enemies"] if first_side == "allies" else ["enemies", "allies"]
		for side in side_order:
			var actor = pair_a if side == "allies" else pair_b
			if actor == null or not _is_alive(actor):
				continue
			var during: Array = during_a if side == "allies" else during_b
			if during.is_empty():
				continue
			var idx := int(actor.get("autoSkillIndex", 0)) % during.size()
			var skill_id = during[idx]
			actor["autoSkillIndex"] = int(actor.get("autoSkillIndex", 0)) + 1
			(state["preContactActors"] as Dictionary)[str(_unit_ref(actor))] = true
			(state["actionKeys"] as Dictionary)["%d|%s|%s" % [round_index, str(_unit_ref(actor)), str(skill_id)]] = true
			var r := _execute_scheduled_action(state, actor, side, {"unitId": _unit_ref(actor), "skillId": skill_id}, 0, false, null)
			_note_revives_from_result(state, r)
			_settle_deaths_and_triggers(state)
			if not _any_alive(allies) or not _any_alive(enemies):
				break

		# 4) Pre-contact revivals and outcome check (no winner before revival processing).
		_process_revivals(state, "pre_contact")
		_settle_deaths_and_triggers(state)
		_update_outcome(state)
		if state["ended"]:
			_process_replacements(state, "pre_contact")
			_tick_round_end(state)
			var end_seq1: int = engine.log_ref.events.size()
			var rev1 := engine.log_ref.record({"kind": "round.end", "round": round_index, "confrontation": round_index, "startSeq": start_seq, "endSeq": end_seq1, "outcome": state["outcome"], "collision": null})
			(state["rounds"] as Array).append({"round": round_index, "confrontation": round_index, "startSeq": start_seq, "endSeq": rev1["seq"], "outcomeAfterRound": state["outcome"], "collision": null})
			continue
		_process_replacements(state, "pre_contact")

		# 5) BP collision between the current first living units (never a dead target).
		var act_a = _active_unit(state, "allies")
		var act_b = _active_unit(state, "enemies")
		if act_a != null and act_b != null:
			engine.log_ref.record({"kind": "active_pair", "round": round_index, "confrontation": round_index, "phase": "collision",
				"allies": _unit_ref(act_a), "enemies": _unit_ref(act_b)})
			var before_a := float(act_a["power"])
			var before_b := float(act_b["power"])
			var damage: float = minf(before_a, before_b)
			var after_a: float = maxf(0.0, before_a - damage)
			var after_b: float = maxf(0.0, before_b - damage)
			# Simultaneous state update from the same pre-collision state.
			act_a["power"] = after_a
			act_b["power"] = after_b
			var dead_a: bool = after_a <= 0.0
			var dead_b: bool = after_b <= 0.0
			if dead_a:
				act_a["alive"] = false
			if dead_b:
				act_b["alive"] = false
			var collision := {
				"round": round_index, "confrontation": round_index, "attacker": _unit_ref(act_a), "defender": _unit_ref(act_b),
				"attackerInstanceId": _unit_ref(act_a), "defenderInstanceId": _unit_ref(act_b),
				"attackerBefore": before_a, "defenderBefore": before_b, "damage": damage,
				"attackerAfter": after_a, "defenderAfter": after_b,
				"simultaneous": true, "equalBp": before_a == before_b, "bothEliminated": dead_a and dead_b
			}
			var collision_ev: Dictionary = collision.duplicate(true)
			collision_ev["kind"] = "bp.collision"
			engine.log_ref.record(collision_ev)
			state["collisionCount"] = int(state["collisionCount"]) + 1
			state["lastCollision"] = collision
			for dead_unit in [act_a if dead_a else null, act_b if dead_b else null]:
				if dead_unit == null:
					continue
				var ref = _unit_ref(dead_unit)
				var ev := engine.log_ref.record({
					"kind": "unit.death", "round": round_index, "confrontation": round_index, "target": ref,
					"targetUnitId": ref, "targetInstanceId": ref, "cause": "bp_collision", "skillId": null,
					"alive": false, "power": 0, "simultaneous": dead_a and dead_b
				})
				state["deathCount"] = int(state["deathCount"]) + 1
				_collect_death(state, ev)
			# 6) Death processing (on_death, passive type 42, death skills that eliminate the survivor).
			_settle_deaths_and_triggers(state)
			# 7) Revival processing before final winner determination.
			_process_revivals(state, "post_collision")
			_settle_deaths_and_triggers(state)
			# 8) Victory determination after revivals.
			_update_outcome(state)
			# 9) Replacement of eliminated units (not revived).
			_process_replacements(state, "bp_collision")
		# 10) Status expiration at confrontation end.
		_tick_round_end(state)
		_update_outcome(state)
		var end_seq: int = engine.log_ref.events.size()
		var last_collision = state["lastCollision"]
		var round_ev := engine.log_ref.record({
			"kind": "round.end", "round": round_index, "confrontation": round_index, "startSeq": start_seq, "endSeq": end_seq,
			"outcome": state["outcome"], "collision": last_collision
		})
		var round_entry := {"round": round_index, "confrontation": round_index, "startSeq": start_seq, "endSeq": round_ev["seq"], "outcomeAfterRound": state["outcome"], "collision": last_collision}
		(state["rounds"] as Array).append(round_entry)

	if not state["ended"]:
		# Configurable safety limit: report explicitly without forcing a winner.
		state["safetyLimitReached"] = true
		state["outcome"] = "safety_limit"
		state["ended"] = true
		engine.log_ref.record({"kind": "battle.safety_limit", "round": int(state["round"]), "maxConfrontations": local_max_confrontations, "reason": "confrontation safety limit reached", "winnerSide": null})

	# Victory-related effects once after battle termination (same policy as legacy).
	if state["outcome"] == "allies_win" or state["outcome"] == "enemies_win":
		var winner_side: String = "allies" if state["outcome"] == "allies_win" else "enemies"
		var win_ev := engine.log_ref.record({"kind": "battle.end", "round": int(state["round"]), "outcome": state["outcome"], "winnerSide": winner_side, "combatModel": combat_model})
		state["victoryEvent"] = win_ev
		for unit in (allies if winner_side == "allies" else enemies):
			for skill_id in _skill_ids_of(unit):
				var skill = engine.skills_db.skill(skill_id)
				if skill != null and engine.triggers.trigger_of(int(skill["type"])) == "on_victory":
					_enqueue_trigger(state, {"phase": "on_victory", "owner": unit, "side": winner_side, "skillId": skill_id, "sourceSeq": win_ev["seq"], "depth": 0, "event": null, "reason": "battle_won"})
		_drain_trigger_queue(state)
		for unit in units:
			if not _is_alive(unit):
				continue
			for skill_id in _skill_ids_of(unit):
				var skill = engine.skills_db.skill(skill_id)
				if skill != null and engine.triggers.trigger_of(int(skill["type"])) == "after_battle":
					_enqueue_trigger(state, {"phase": "after_battle", "owner": unit, "side": "allies" if allies.has(unit) else "enemies", "skillId": skill_id, "sourceSeq": win_ev["seq"], "depth": 0, "event": null, "reason": "battle_ended"})
		_drain_trigger_queue(state)
	elif state["outcome"] == "draw":
		engine.log_ref.record({"kind": "battle.end", "round": int(state["round"]), "outcome": "draw", "winnerSide": null, "combatModel": combat_model})
	elif state["outcome"] == "safety_limit":
		engine.log_ref.record({"kind": "battle.end", "round": int(state["round"]), "outcome": "safety_limit", "winnerSide": null, "safetyLimitReached": true, "combatModel": combat_model})

	var events: Array = engine.log_ref.events.slice(start_log)
	var rng_log: Array = engine.rng.draws.slice(start_rng)
	var trigger_log: Array = (state["triggerLog"] as Array).duplicate(true)
	var duplicate_triggers := 0
	for t in state["triggerLog"]:
		if t.get("duplicate") == true:
			duplicate_triggers += 1
	var outcome_out = state["outcome"]
	if outcome_out == null:
		outcome_out = "ended"
	return {
		"status": "EXPERIMENTAL_ONLY", "mode": engine.mode, "combatModel": combat_model,
		"combatModelVersion": combat_model_version, "seed": engine.rng.seed_value,
		"outcome": outcome_out, "maxConfrontations": local_max_confrontations, "maxRevivesPerUnit": local_max_revives,
		"rounds": state["rounds"], "confrontations": state["rounds"],
		"finalState": {"allies": (allies as Array).duplicate(true), "enemies": (enemies as Array).duplicate(true)},
		"summary": {
			"roundsPlayed": int(state["round"]), "confrontationsPlayed": int(state["round"]),
			"collisions": int(state["collisionCount"]), "deathEvents": int(state["deathCount"]),
			"revivalEvents": int(state["reviveCount"]), "replacements": int(state["replacementCount"]),
			"safetyLimitReached": state["safetyLimitReached"],
			"actionsAttempted": int(state["actionCounters"]["attempted"]), "actionsTriggered": int(state["actionCounters"]["triggered"]),
			"actionsApplied": int(state["actionCounters"]["applied"]), "actionsBlocked": int(state["actionCounters"]["blocked"]),
			"actionsSkipped": int(state["actionCounters"]["skipped"]), "actionsUnsupported": int(state["actionCounters"]["unsupported"]),
			"triggerAttempts": (state["triggerLog"] as Array).size(), "duplicateTriggersSkipped": duplicate_triggers,
			"totalDamageDealt": float(state["totalDamageDealt"])
		},
		"events": events, "rngLog": rng_log, "triggerLog": trigger_log,
		"actionCounters": state["actionCounters"],
		"initial": {"allies": (scenario.get("allies", []) as Array).duplicate(true), "enemies": (scenario.get("enemies", []) as Array).duplicate(true)},
		"assumptions": [
			"EXPERIMENTAL_ONLY: sequential confrontation policy, not recovered original gameplay",
			"collision arithmetic: damage=min(attackerBP,defenderBP); both results from the same pre-collision state; atomic update; no rounding rule beyond exact numeric min/subtraction",
			"only the active (first living) unit of each ordered roster collides; reserves keep state unless an explicit skill affects them",
			"pre-contact during-battle skills act for the selected active pair only; " + ("when both active units have a during-battle skill the side order is drawn from the seeded RNG (SEQUENTIAL_BP_V2 G19 experimental policy)" if combat_model_version == "2" else "SEQUENTIAL_BP_V1 keeps the historical fixed allies-first order (allies then enemies)") + "; original order UNKNOWN",
			"death processing (on_death, type 42 passive) runs before revival processing; post-collision revival is allowed once per living non-acting unit per confrontation and capped by maxRevivesPerUnit",
			"equal-BP simultaneous elimination is an experimental tie policy; revival effects run before the final winner is determined",
			"replacement picks the next first living unit in roster order; stable instanceIds are preserved",
			"safety limit maxConfrontations ends the battle with outcome safety_limit and no forced winner; it is not an original game mechanic",
			"evidence: APK A 1.0.6 sample 14/14 contacts and cross-version video 84/84 support min subtraction; no direct C 8.1 battle evidence"
		],
		"evidence": ["INFERRED_VALIDATED: APK A 1.0.6 sample collision min rule", "OBSERVED: cross-version videos", "EXPERIMENTAL_ONLY: sequential lifecycle policy", "UNKNOWN: original C 8.1 battle engine"]
	}
