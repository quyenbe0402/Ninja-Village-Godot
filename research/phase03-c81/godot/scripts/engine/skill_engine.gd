# BattleEngine - planning and application of one skill activation.
# Ported 1:1 from the JavaScript reference engine (engine/skill_engine.mjs).
# Every rule here is an EXPERIMENTAL_ONLY offline policy. No formula is promoted to verified.
class_name BattleEngine
extends RefCounted

const EXPERIMENTAL_TYPES := [0, 1, 2, 3, 4, 5, 7, 10, 13, 14, 15, 16, 19, 20, 21, 22, 30, 31, 32, 33, 34, 35, 37, 38, 41, 42]
const NO_CHANCE_ROLL := [4, 30, 32, 37]
const DEFAULT_STATUS_DURATION := {"seal": 2, "silence": 2, "ninjutsuNegated": 2, "ninjutsuDisabled": null, "berserk": null, "immuneNinjutsu": null, "copiedNinjutsu": null, "poison": null}
const BLOCKING_STATUSES := ["seal", "silence", "ninjutsuDisabled", "ninjutsuNegated"]
const HOSTILE_FLAG_STATUSES := ["poison", "seal", "silence", "ninjutsuDisabled", "ninjutsuNegated"]
const POWER_OPS := ["addPct", "subPct", "set"]
const TARGETS_NEEDING_ENEMY := ["current_enemy", "enemy", "all_enemy", "all_enemies", "enemy_team", "allies+enemies", "ally_naruto"]

var mode: String = "STRICT"
var type13_model: String = "B"
var cards: CardDatabase
var skills_db: SkillDatabase
var rng: DeterministicRNG
var log_ref: BattleEventLog
var buffs: StatusEffectManager
var triggers: TriggerManager

func _init(p_cards: CardDatabase, p_skills: SkillDatabase, p_mode: String = "STRICT", p_rng = null, p_log = null, p_type13: String = "B") -> void:
	if p_mode != "STRICT" and p_mode != "EXPERIMENTAL":
		push_error("mode must be STRICT or EXPERIMENTAL")
	cards = p_cards
	skills_db = p_skills
	mode = p_mode
	type13_model = p_type13
	rng = p_rng if p_rng != null else DeterministicRNG.new(1)
	log_ref = p_log if p_log != null else BattleEventLog.new()
	buffs = StatusEffectManager.new(log_ref)
	triggers = TriggerManager.new()

func set_mode(p_mode: String) -> void:
	if p_mode != "STRICT" and p_mode != "EXPERIMENTAL":
		push_error("bad mode")
		return
	mode = p_mode

func experimental_eligibility(skill: Dictionary) -> Dictionary:
	if mode == "STRICT":
		return {"ok": false, "reason": "STRICT mode: no verified client battle execution for skill type %d" % int(skill["type"])}
	if skill.get("inDirectCollection") != true:
		return {"ok": false, "reason": "outside direct collection"}
	if not EXPERIMENTAL_TYPES.has(int(skill["type"])):
		return {"ok": false, "reason": "no experimental rule for skill type %d" % int(skill["type"])}
	return {"ok": true, "reason": null}

func _unsupported(skill: Dictionary, reason: String) -> Dictionary:
	var ev := log_ref.record({
		"kind": "skill.unsupported", "mode": mode, "skillId": int(skill["id"]), "type": int(skill["type"]),
		"reason": reason, "params": {
			"x": skill.get("x"), "y": skill.get("y"), "z": skill.get("z"), "cycle": skill.get("cycle"),
			"passive": skill.get("passive"), "position": skill.get("position"), "effect": skill.get("effect")
		}
	})
	return {
		"status": "UNSUPPORTED", "skillId": int(skill["id"]), "type": int(skill["type"]), "mode": mode,
		"attempted": true, "triggered": false, "applied": false, "outcome": "unsupported",
		"reason": reason, "logEvent": ev,
		"evidence": ["VERIFIED_DATA: skill.enc", "UNKNOWN: battle execution formula not present in examined APK C 8.1 client code"]
	}

static func _is_alive_unit(u) -> bool:
	return u is Dictionary and u.get("alive") != false and float(u.get("power", 0)) > 0.0

static func _unit_ref(unit: Dictionary) -> Variant:
	if unit.get("instanceId") != null:
		return unit["instanceId"]
	return unit.get("id")

func execute_skill(input_id, ctx: Dictionary = {}) -> Dictionary:
	var key = input_id.get("id") if input_id is Dictionary else input_id
	var skill = skills_db.skill(key)
	if skill == null:
		var skill_id_out = null
		if key != null:
			skill_id_out = int(key) if typeof(key) in [TYPE_FLOAT, TYPE_INT] else null
		var missing_ev := log_ref.record({"kind": "skill.missing", "mode": mode, "skillId": skill_id_out})
		return {"status": "MISSING_SKILL", "skillId": skill_id_out, "attempted": true, "triggered": false, "applied": false, "outcome": "skipped", "reason": "missing skill", "logEvent": missing_ev}
	var eligible := experimental_eligibility(skill)
	if not eligible["ok"]:
		return _unsupported(skill, eligible["reason"])
	if ctx.get("self") == null:
		return {"status": "INVALID_CONTEXT", "skillId": int(skill["id"]), "attempted": true, "triggered": false, "applied": false, "outcome": "skipped", "reason": "ctx.self is required", "logEvent": null}
	var plan := _build_plan(skill, ctx)
	var round := int(ctx.get("round", 0))
	# Validate phase and actor state before blocking statuses (no status/RNG mutation on invalid phase).
	if ctx.get("phase") != null and ctx["phase"] != plan["trigger"]:
		var ev := log_ref.record({"kind": "skill.experimental.skip", "skillId": int(skill["id"]), "round": round, "reason": "phase is not %s" % plan["trigger"]})
		return {
			"status": "EXPERIMENTAL_ONLY", "skillId": int(skill["id"]), "type": int(skill["type"]), "attempted": true,
			"triggered": false, "outcome": "skipped", "executed": false, "plan": plan,
			"condition": {"ok": false, "reason": "phase is not %s" % plan["trigger"]}, "roll": null, "applied": [],
			"assumptions": plan["assumptions"], "ambiguity": plan["ambiguity"], "description": null, "logEvents": [ev],
			"evidence": ["INFERRED: skill_desc text", "RNG policy: deterministic remake", "UNKNOWN: original battle formula"]
		}
	var self_unit: Dictionary = ctx["self"]
	if self_unit.get("alive") == false and plan["trigger"] == "during_battle":
		var ev := log_ref.record({"kind": "skill.experimental.skip", "skillId": int(skill["id"]), "round": round, "reason": "actor is dead"})
		return {
			"status": "EXPERIMENTAL_ONLY", "skillId": int(skill["id"]), "type": int(skill["type"]), "attempted": true,
			"triggered": false, "outcome": "skipped", "executed": false, "plan": plan,
			"condition": {"ok": false, "reason": "actor is dead"}, "roll": null, "applied": [],
			"assumptions": plan["assumptions"], "ambiguity": plan["ambiguity"], "description": null, "logEvents": [ev],
			"evidence": ["INFERRED: skill_desc text", "RNG policy: deterministic remake", "UNKNOWN: original battle formula"]
		}
	# EXPERIMENTAL_ONLY status gate: only active during-battle skills are blocked by these statuses.
	if plan["trigger"] == "during_battle":
		for blocking in BLOCKING_STATUSES:
			if buffs.has(self_unit, blocking):
				if blocking == "ninjutsuNegated":
					buffs.remove(self_unit, blocking, int(skill["id"]), "negated_skill_consumed")
				var ev := log_ref.record({"kind": "skill.experimental.blocked", "skillId": int(skill["id"]), "type": int(skill["type"]), "round": round, "status": blocking, "reason": "blocked by status %s" % blocking})
				return {
					"status": "EXPERIMENTAL_ONLY", "skillId": int(skill["id"]), "type": int(skill["type"]), "mode": mode,
					"attempted": true, "triggered": false, "outcome": "blocked", "blocked": true,
					"blockedBy": blocking, "executed": false, "plan": plan,
					"condition": {"ok": false, "reason": "blocked by status %s" % blocking}, "roll": null, "applied": [],
					"assumptions": ["EXPERIMENTAL: seal/silence/ninjutsuDisabled/ninjutsuNegated block during-battle activation"],
					"ambiguity": [], "description": null, "logEvents": [ev],
					"evidence": ["INFERRED: skill_desc text", "UNKNOWN: original duration and blocking rules"]
				}
	var missing_target := _missing_required_target(plan, ctx)
	if missing_target != "":
		var ev := log_ref.record({"kind": "skill.experimental.skip", "skillId": int(skill["id"]), "round": round, "reason": missing_target})
		return {
			"status": "EXPERIMENTAL_ONLY", "skillId": int(skill["id"]), "type": int(skill["type"]), "attempted": true,
			"triggered": false, "outcome": "skipped", "executed": false, "plan": plan,
			"condition": {"ok": false, "reason": missing_target}, "roll": null, "applied": [],
			"assumptions": plan["assumptions"], "ambiguity": plan["ambiguity"], "description": null, "logEvents": [ev],
			"evidence": ["INFERRED: skill_desc text", "RNG policy: deterministic remake", "UNKNOWN: original battle formula"]
		}
	var start_ev := log_ref.record({
		"kind": "skill.experimental.start", "skillId": int(skill["id"]), "type": int(skill["type"]), "trigger": plan["trigger"],
		"params": {"x": skill.get("x"), "y": skill.get("y"), "z": skill.get("z")},
		"assumptions": plan["assumptions"], "ambiguity": plan["ambiguity"]
	})
	var cond := _check_condition(plan["condition"], ctx)
	if not cond["ok"]:
		var ev := log_ref.record({"kind": "skill.experimental.skip", "skillId": int(skill["id"]), "round": round, "reason": cond["reason"]})
		return {
			"status": "EXPERIMENTAL_ONLY", "skillId": int(skill["id"]), "type": int(skill["type"]), "attempted": true,
			"triggered": false, "outcome": "skipped", "executed": false, "plan": plan,
			"condition": cond, "roll": null, "applied": [], "assumptions": plan["assumptions"], "ambiguity": plan["ambiguity"],
			"description": null, "logEvents": [start_ev, ev],
			"evidence": ["INFERRED: skill_desc text", "RNG policy: deterministic remake", "UNKNOWN: original battle formula"]
		}
	var rolled = null
	if plan["chancePct"] != null:
		rolled = {"chancePct": plan["chancePct"], "success": rng.chance(plan["chancePct"])}
		if not rolled["success"]:
			var ev := log_ref.record({"kind": "skill.experimental.roll_fail", "skillId": int(skill["id"]), "round": round, "chancePct": rolled["chancePct"], "success": false})
			return {
				"status": "EXPERIMENTAL_ONLY", "skillId": int(skill["id"]), "type": int(skill["type"]), "attempted": true,
				"triggered": false, "outcome": "skipped", "executed": false, "plan": plan,
				"condition": cond, "roll": rolled, "applied": [], "assumptions": plan["assumptions"], "ambiguity": plan["ambiguity"],
				"description": null, "logEvents": [start_ev, ev],
				"evidence": ["INFERRED: skill_desc text", "RNG policy: deterministic remake", "UNKNOWN: original battle formula"]
			}
	var events: Array = [start_ev]
	if rolled != null:
		events.append(log_ref.record({"kind": "skill.experimental.roll", "skillId": int(skill["id"]), "round": round, "chancePct": rolled["chancePct"], "success": true}))
	var applied: Array = []
	for action in plan["actions"]:
		applied.append(_apply_action(skill, action, ctx, round, events))
	var did_apply := false
	for a in applied:
		for e in a.get("applied", []):
			if e != null and e.get("skipped") != true:
				did_apply = true
	return {
		"status": "EXPERIMENTAL_ONLY", "skillId": int(skill["id"]), "type": int(skill["type"]), "attempted": true,
		"triggered": true, "didApply": did_apply, "outcome": "applied" if did_apply else "skipped", "executed": true,
		"plan": plan, "condition": cond, "roll": rolled, "applied": applied,
		"assumptions": plan["assumptions"], "ambiguity": plan["ambiguity"], "description": null, "logEvents": events,
		"evidence": ["INFERRED: skill_desc text", "RNG policy: deterministic remake", "UNKNOWN: original battle formula"]
	}

func _check_condition(condition, ctx: Dictionary) -> Dictionary:
	if condition == null:
		return {"ok": true, "reason": null}
	var enemies: Array = ctx.get("enemies") if ctx.get("enemies") != null else ([ctx["enemy"]] if ctx.get("enemy") != null else [])
	var allies: Array = ctx.get("allies") if ctx.get("allies") != null else [ctx["self"]]
	match String(condition.get("type")):
		"duplicate_enemy":
			return {"ok": TargetResolver.enemy_has_duplicate(enemies), "reason": "no duplicate Ninja in enemy team"}
		"enemy_higher":
			return {"ok": float(ctx.get("enemy", {}).get("power", 0)) > float(ctx["self"].get("power", 0)), "reason": "enemy BP not higher"}
		"self_higher":
			return {"ok": float(ctx["self"].get("power", 0)) > float(ctx.get("enemy", {}).get("power", 0)), "reason": "own BP not higher"}
		"enemy_lower":
			return {"ok": float(ctx.get("enemy", {}).get("power", 0)) < float(ctx["self"].get("power", 0)), "reason": "enemy BP not lower"}
		"enemy_male":
			var e = ctx.get("enemy")
			var g = e.get("gender") if e is Dictionary else null
			var male: bool = e is Dictionary and (g == "male" or g == "M" or ((typeof(g) == TYPE_INT or typeof(g) == TYPE_FLOAT) and int(g) == 1) or e.get("isMale") == true)
			return {"ok": male, "reason": "current enemy is not male"}
		"ally_lower":
			return {"ok": _sum_alive(allies) < _sum_alive(enemies), "reason": "ally BP is not lower"}
		"ally_higher":
			return {"ok": _sum_alive(allies) >= _sum_alive(enemies), "reason": "ally BP is higher"}
		"naruto_sasuke_dead":
			var naruto: bool = TargetResolver.resolve_targets("ally_naruto", ctx).size() > 0
			var sasuke_dead: bool = ctx.get("sasukeDead") == true
			for u in allies:
				if u is Dictionary and u.get("isCommemSusanooSasuke") == true and u.get("alive") == false:
					sasuke_dead = true
			return {"ok": naruto and sasuke_dead, "reason": "Naruto alive and commemorative Susanoo Sasuke dead before Naruto not satisfied"}
		"enemy_activated_ninjutsu":
			var ev = ctx.get("event")
			return {"ok": ev is Dictionary and ev.get("enemyActivatedNinjutsu") == true, "reason": "enemy did not activate Ninjutsu"}
		"phase_on_death":
			return {"ok": ctx.get("phase") == "on_death", "reason": "phase is not on_death"}
		"phase_on_victory":
			return {"ok": ctx.get("phase") == "on_victory", "reason": "phase is not on_victory"}
		"phase_after_battle":
			return {"ok": ctx.get("phase") == "after_battle", "reason": "phase is not after_battle"}
		_:
			return {"ok": false, "reason": "unknown condition " + String(condition.get("type"))}

func _sum_alive(list: Array) -> float:
	var total := 0.0
	for u in list:
		if _is_alive_unit(u):
			total += float(u.get("power", 0))
	return total

func _missing_required_target(plan, ctx: Dictionary) -> String:
	if plan == null or not (plan.get("actions") is Array):
		return ""
	var enemies: Array = ctx.get("enemies") if ctx.get("enemies") != null else ([ctx["enemy"]] if ctx.get("enemy") != null else [])
	var allies: Array = ctx.get("allies") if ctx.get("allies") != null else ([ctx["self"]] if ctx.get("self") != null else [])
	var enemy_alive: bool = _is_alive_unit(ctx.get("enemy"))
	for u in enemies:
		if _is_alive_unit(u):
			enemy_alive = true
	var dead_ally := false
	for u in allies:
		if u is Dictionary and not _is_alive_unit(u):
			dead_ally = true
	var naruto_ally := false
	for u in allies:
		if _is_alive_unit(u) and u.get("isNaruto") == true:
			naruto_ally = true
	for action in plan["actions"]:
		var target: String = action.get("target", "")
		if TARGETS_NEEDING_ENEMY.has(target) and not enemy_alive:
			return "missing target"
		if (target == "one_dead_ally" or target == "all_dead_allies") and not dead_ally:
			return "missing target"
		if target == "ally_naruto" and not naruto_ally:
			return "missing target"
	return ""

func _action(target: String, op: String, pct, basis, extra: Dictionary = {}) -> Dictionary:
	var out := {"target": target, "op": op, "pct": pct, "basis": basis}
	for k in extra.keys():
		out[k] = extra[k]
	return out

func _build_plan(skill: Dictionary, ctx: Dictionary) -> Dictionary:
	var t := int(skill["type"])
	var x := float(skill.get("x", 0))
	var y := float(skill.get("y", 0))
	var z := float(skill.get("z", 0))
	var condition = null
	var actions: Array = []
	var assumptions: Array = []
	var ambiguity: Array = []
	var chance_pct = null if NO_CHANCE_ROLL.has(t) else x
	var event = ctx.get("event")
	match t:
		0:
			actions = [_action("self", "addPct", y, "own_current")]
		1:
			actions = [_action("self", "addPct", y, "enemy_current")]
		2:
			actions = [_action("self", "addPct", y, "gear_power")]
			assumptions.append("gear_power = sum of equipped Weapon+Armor stat")
		3:
			actions = [_action("self", "addPct", y, "dead_ally_power")]
			assumptions.append("uses highest-BP dead ally; which ally is UNKNOWN")
		4:
			condition = {"type": "duplicate_enemy"}
			actions = [_action("self", "addPct", y, "own_current")]
		5:
			actions = [_action("self", "addPct", y, "own_current"), _action("self", "flag", z, null, {"status": "nextTurnDebtPct"})]
			assumptions.append("next-turn reduction applies to BP remainder after current increase")
		7:
			actions = [_action("current_enemy", "subPct", y, "target_current")]
		10:
			condition = {"type": "phase_on_death"}
			actions = [_action("current_enemy", "subPct", y, "target_initial")]
			assumptions.append("\"huge DMG capped at y% of initial BP\" modeled as loss capped at y% of enemy initial BP; target of cap is ambiguous")
			ambiguity.append("type10 cap owner (self or enemy initial BP)")
		13:
			actions = [_action("self", "addPct", y, "own_current"), _action("current_enemy", "subPct", y if type13_model == "A" else z, "target_current")]
			assumptions.append("MODEL A: enemy reduction uses y although client display also shows y twice" if type13_model == "A" else "MODEL B (default): enemy reduction uses raw z although client display shows y twice")
			ambiguity.append("type 13: display x,y,y vs MODEL A(y)/MODEL B(z); original battle rule unknown")
		14:
			condition = {"type": "enemy_higher"}
			actions = [_action("self", "addPct", y, "difference_self_enemy")]
		15:
			condition = {"type": "enemy_activated_ninjutsu"}
			var enemy_skill = event.get("enemySkillId") if event is Dictionary else null
			actions = [_action("self", "flag", null, null, {"status": "copiedNinjutsu", "value": enemy_skill, "duration": null})]
			assumptions.append("copy target = last enemy activated Ninjutsu; copy persists until used or overwritten")
		16:
			condition = {"type": "enemy_activated_ninjutsu"}
			actions = [_action("current_enemy", "flag", null, null, {"status": "ninjutsuNegated", "duration": 2})]
			assumptions.append("negation expires after two end-of-round ticks if not consumed")
		19:
			actions = [_action("all_dead_allies", "revivePct", y, "target_initial")]
			assumptions.append("chance decrease per revived ally is not modeled; uses base x")
			ambiguity.append("type19 chance decrease formula")
		20:
			actions = [_action("one_dead_ally", "revivePct", y, "target_initial")]
			assumptions.append("first dead ally is selected; selection order UNKNOWN")
		21:
			condition = {"type": "phase_on_victory"}
			actions = [_action("self", "flag", 1.0, null, {"status": "revivedAfterVictory"}), _action("self", "addPct", y, "own_initial")]
		22:
			actions = [_action("current_enemy", "subPct", y, "gear_power")]
			assumptions.append("gear_power = sum of equipped Weapon+Armor stat")
		30:
			condition = {"type": "phase_on_death"}
			actions = [_action("enemy_team", "flag", null, null, {"status": "ninjutsuDisabled", "duration": null})]
			assumptions.append("ninjutsuDisabled lasts for the rest of the battle")
		31:
			actions = [_action("current_enemy", "flag", null, null, {"status": "poison", "duration": null})]
			assumptions.append("poison blocks revival and stacks count; per-turn poison damage is UNKNOWN and not modeled")
		32:
			condition = {"type": "phase_after_battle"}
			actions = [_action("self", "addPct", y, "damage_dealt")]
		33:
			condition = {"type": "enemy_lower"}
			actions = [_action("current_enemy", "set", 1.0, "absolute")]
			assumptions.append("\"to 1 or to y% initial\" modeled as set 1; alternative branch UNKNOWN")
			ambiguity.append("type33 branch rule")
		34:
			actions = [_action("current_enemy", "flag", null, null, {"status": "silence", "duration": 2})]
			assumptions.append("silence blocks during-battle activation for the application round and next round")
		35:
			actions = [_action("current_enemy", "set", 1.0, "absolute")]
		37:
			condition = {"type": "enemy_male"}
			actions = [_action("self", "addPct", y, "own_current")]
		38:
			actions = [_action("current_enemy", "flag", null, null, {"status": "seal", "duration": 2}), _action("current_enemy", "subPct", z, "difference_self_enemy_for_enemy", {"when": "self_higher"})]
			assumptions.append("seal occurs on activation and blocks during-battle activation for two end-of-round ticks; BP difference inflicted only when own BP higher")
		41:
			actions = [_action("allies", "addPct", y, "target_initial", {"when": "ally_lower"}), _action("enemy_team", "flag", null, null, {"status": "seal", "duration": 2})]
			assumptions.append("ally BP increase applies when ally total lower; seal applies in both branches for two end-of-round ticks")
			ambiguity.append("type41 ally target scope (all allies vs current)")
		42:
			condition = {"type": "naruto_sasuke_dead"}
			actions = [_action("ally_naruto", "flag", null, null, {"status": "berserk", "immunity": "ninjutsu", "duration": null}), _action("current_enemy", "set", 1.0, "absolute")]
			assumptions.append("berserk and immunity to Ninjutsu last for the rest of the battle")
		_:
			pass
	assumptions = ["EXPERIMENTAL: rule derived from skill_desc template text only"] + assumptions
	return {
		"type": t, "trigger": triggers.trigger_of(t), "condition": condition, "chancePct": chance_pct,
		"actions": actions, "type13Model": type13_model if t == 13 else null,
		"assumptions": assumptions, "ambiguity": ambiguity
	}

func _basis_value(basis, target: Dictionary, ctx: Dictionary) -> float:
	match String(basis):
		"own_current":
			return float(target.get("power", 0))
		"enemy_current":
			return float(ctx.get("enemy", {}).get("power", 0)) if ctx.get("enemy") is Dictionary else 0.0
		"target_current":
			return float(target.get("power", 0))
		"target_initial":
			return float(target.get("initialPower", target.get("power", 0)))
		"own_initial":
			return float(ctx["self"].get("initialPower", ctx["self"].get("power", 0)))
		"gear_power":
			var gp = ctx.get("gearPower")
			if gp == null:
				gp = target.get("gearPower", 0)
			return float(gp)
		"dead_ally_power":
			var best := 0.0
			var any := false
			for u in (ctx.get("allies") if ctx.get("allies") != null else []):
				if u is Dictionary and u.get("alive") == false:
					best = maxf(best, float(u.get("power", 0)))
					any = true
			return best if any else 0.0
		"difference_self_enemy":
			return maxf(0.0, float(ctx.get("enemy", {}).get("power", 0)) - float(ctx["self"].get("power", 0)))
		"difference_self_enemy_for_enemy":
			return maxf(0.0, float(ctx["self"].get("power", 0)) - float(ctx.get("enemy", {}).get("power", 0)))
		"damage_dealt":
			return float(ctx.get("damageDealt", 0))
		_:
			return 0.0

func _apply_action(skill: Dictionary, action: Dictionary, ctx: Dictionary, round: int, events: Array) -> Dictionary:
	if action.get("when") != null:
		var c := _check_condition({"type": action["when"]}, ctx)
		if not c["ok"]:
			var skip_ev := log_ref.record({"kind": "skill.experimental.action_skip", "skillId": int(skill["id"]), "round": round, "when": action["when"], "reason": c["reason"]})
			events.append(skip_ev)
			return {"targetKey": action["target"], "op": action["op"], "skipped": true, "reason": c["reason"], "applied": []}
	var targets: Array
	if action["target"] == "allies":
		var source: Array = ctx.get("allies") if ctx.get("allies") != null else [ctx["self"]]
		targets = source.filter(func(u): return _is_alive_unit(u))
	else:
		targets = TargetResolver.resolve_targets(action["target"], ctx)
	if action["op"] == "flag" and action["target"] == "allies":
		targets = ctx.get("allies") if ctx.get("allies") != null else [ctx["self"]]
	if action["op"] == "flag" and action["target"] == "allies+enemies":
		var all_targets: Array = []
		all_targets.append_array(ctx.get("allies") if ctx.get("allies") != null else [])
		all_targets.append_array(ctx.get("enemies") if ctx.get("enemies") != null else [])
		targets = all_targets
	var out: Array = []
	for unit in targets:
		if not (unit is Dictionary):
			continue
		var target_id = _unit_ref(unit)
		if action["op"] == "revivePct" and buffs.has(unit, "poison"):
			var skip_ev := log_ref.record({"kind": "skill.experimental.action_skip", "skillId": int(skill["id"]), "round": round, "target": target_id, "reason": "poisoned unit cannot be revived"})
			events.append(skip_ev)
			out.append({"target": target_id, "op": action["op"], "skipped": true, "reason": "poisoned unit cannot be revived"})
			continue
		# Sequential model safety guard (EXPERIMENTAL_ONLY): finite revive cap per unit.
		# Legacy contexts never set reviveLimitReached, so legacy behavior is unchanged.
		var revive_limits = ctx.get("reviveLimitReached")
		if action["op"] == "revivePct" and revive_limits is Dictionary and revive_limits.has(str(target_id)):
			var limit_ev := log_ref.record({"kind": "skill.experimental.action_skip", "skillId": int(skill["id"]), "round": round, "target": target_id, "reason": "revive limit reached"})
			events.append(limit_ev)
			out.append({"target": target_id, "op": action["op"], "skipped": true, "reason": "revive limit reached"})
			continue
		var hostile: bool = action["op"] == "subPct" \
			or (action["op"] == "set" and float(action.get("pct", 0)) < float(unit.get("power", 0))) \
			or (action["op"] == "flag" and HOSTILE_FLAG_STATUSES.has(String(action.get("status", ""))))
		if hostile and buffs.has(unit, "counter"):
			buffs.remove(unit, "counter", int(skill["id"]), "counter_consumed")
			var ev := log_ref.record({"kind": "effect.countered", "skillId": int(skill["id"]), "round": round, "target": target_id, "action": action["op"], "status": action.get("status")})
			events.append(ev)
			out.append({"target": target_id, "op": action["op"], "skipped": true, "reason": "counter consumed"})
			continue
		var berserk = buffs.get_status(unit, "berserk")
		var immune: bool = buffs.has(unit, "immuneNinjutsu") or (berserk is Dictionary and berserk.get("immunity") == "ninjutsu")
		if hostile and immune:
			var ev := log_ref.record({"kind": "effect.blocked_immunity", "skillId": int(skill["id"]), "round": round, "target": target_id, "action": action["op"], "status": action.get("status")})
			events.append(ev)
			out.append({"target": target_id, "op": action["op"], "skipped": true, "reason": "immune to ninjutsu"})
			continue
		if POWER_OPS.has(action["op"]) and unit.get("alive") == false:
			var ev := log_ref.record({"kind": "skill.experimental.action_skip", "skillId": int(skill["id"]), "round": round, "target": target_id, "reason": "target is dead"})
			events.append(ev)
			out.append({"target": target_id, "op": action["op"], "skipped": true, "reason": "target is dead"})
			continue
		if action["op"] == "revivePct" and not (unit.get("alive") == false or float(unit.get("power", 0)) <= 0.0):
			var ev := log_ref.record({"kind": "skill.experimental.action_skip", "skillId": int(skill["id"]), "round": round, "target": target_id, "reason": "target is not dead"})
			events.append(ev)
			out.append({"target": target_id, "op": action["op"], "skipped": true, "reason": "target is not dead"})
			continue
		var before = unit.get("power")
		var before_alive = unit.get("alive")
		var before_statuses = (unit.get("statuses", {}) as Dictionary).duplicate(true)
		var delta := 0.0
		var after = before
		match String(action["op"]):
			"addPct":
				delta = _basis_value(action.get("basis"), unit, ctx) * float(action.get("pct", 0)) / 100.0
				after = float(before) + delta
				unit["power"] = maxf(0.0, after)
				after = unit["power"]
			"subPct":
				delta = _basis_value(action.get("basis"), unit, ctx) * float(action.get("pct", 0)) / 100.0
				after = maxf(0.0, float(before) - delta)
				unit["power"] = after
				delta = after - float(before)
			"set":
				after = maxf(0.0, float(action.get("pct", 0)))
				unit["power"] = after
				delta = after - float(before)
			"revivePct":
				unit["alive"] = true
				after = _basis_value(action.get("basis"), unit, ctx) * float(action.get("pct", 0)) / 100.0
				unit["power"] = maxf(0.0, after)
				after = unit["power"]
				delta = after - float(before)
			"flag":
				var status := String(action.get("status", ""))
				var duration = action.get("duration")
				if duration == null:
					duration = DEFAULT_STATUS_DURATION.get(status)
				if status == "poison":
					buffs.apply(unit, "poison", int(skill["id"]))
				elif status == "nextTurnDebtPct":
					unit["nextTurnDebtPct"] = float(action.get("pct", 0))
					unit["nextTurnDebtSourceSkillId"] = int(skill["id"])
					unit["nextTurnDebtSourceRound"] = round
				elif status == "berserk":
					buffs.apply(unit, "berserk", int(skill["id"]), null, {"immunity": action.get("immunity")})
					buffs.apply(unit, "immuneNinjutsu", int(skill["id"]), null)
				elif status == "copiedNinjutsu":
					unit["copiedNinjutsu"] = action.get("value")
					buffs.apply(unit, "copiedNinjutsu", int(skill["id"]), null, {"skillId": action.get("value")})
				elif status == "revivedAfterVictory":
					unit["alive"] = true
				else:
					buffs.apply(unit, status, int(skill["id"]), duration)
		var action_ev := log_ref.record({
			"kind": "skill.experimental.action", "skillId": int(skill["id"]), "round": round, "target": target_id,
			"targetInstanceId": target_id, "op": action["op"], "basis": action.get("basis"), "pct": action.get("pct"),
			"status": action.get("status"), "before": before, "after": after, "aliveBefore": before_alive,
			"aliveAfter": unit.get("alive"), "delta": delta, "statusesBefore": before_statuses,
			"statusesAfter": (unit.get("statuses", {}) as Dictionary).duplicate(true)
		})
		events.append(action_ev)
		if action["op"] == "revivePct" and unit.get("alive") == true and float(unit.get("power", 0)) > 0.0:
			var ev := log_ref.record({"kind": "unit.revive", "round": round, "target": target_id, "targetUnitId": target_id, "targetInstanceId": target_id, "skillId": int(skill["id"]), "power": unit.get("power"), "alive": true})
			events.append(ev)
		if POWER_OPS.has(action["op"]) and float(unit.get("power", 0)) <= 0.0:
			unit["power"] = 0.0
			if unit.get("alive") != false:
				unit["alive"] = false
				var death_ev := log_ref.record({"kind": "unit.death", "round": round, "target": target_id, "targetUnitId": target_id, "targetInstanceId": target_id, "skillId": int(skill["id"]), "cause": "power_zero", "alive": false})
				events.append(death_ev)
		if action["op"] == "revivePct" and float(unit.get("power", 0)) <= 0.0:
			unit["alive"] = false
			var death_ev := log_ref.record({"kind": "unit.death", "round": round, "target": target_id, "targetUnitId": target_id, "targetInstanceId": target_id, "skillId": int(skill["id"]), "cause": "revive_zero_power", "alive": false})
			events.append(death_ev)
		out.append({"target": target_id, "op": action["op"], "before": before, "after": after, "delta": delta, "status": action.get("status")})
	return {"targetKey": action["target"], "op": action["op"], "applied": out}
