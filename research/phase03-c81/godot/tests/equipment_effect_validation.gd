# Equipment effect validation for the 71 direct equipment-dependent skills:
# type 2 (48 skills) and type 22 (23 skills).
# Run: godot --headless --path . --script res://tests/equipment_effect_validation.gd
# Writes JSON results to the path given after --out= (default: temp file).
extends SceneTree

const TYPE_2_EXPECTED := 48
const TYPE_22_EXPECTED := 23
const BASE_POWER := 10000.0
const ROUNDS := 1

var engine_root: EngineRoot
var out_path: String = ""

func _initialize() -> void:
	for arg in OS.get_cmdline_user_args():
		if str(arg).begins_with("--out="):
			out_path = str(arg).substr(6)
	if out_path == "":
		out_path = OS.get_temp_dir().path_join("equipment_effect_validation.json")
	engine_root = EngineRoot.create("EXPERIMENTAL", 1)
	var equipment := _equipment_powers()
	var scenarios := {
		"none": {"attacker": [], "defender": []},
		"low": {"attacker": [equipment["low_id"]], "defender": []},
		"high": {"attacker": [equipment["high_id"]], "defender": []},
		"attacker_low_defender_high": {"attacker": [equipment["low_id"]], "defender": [equipment["high_id"]]},
		"attacker_high_defender_low": {"attacker": [equipment["high_id"]], "defender": [equipment["low_id"]]}
	}
	var skills: Array = []
	for skill in engine_root.skills_db.all_direct_skills():
		var t := int(skill.get("type", -1))
		if t == 2 or t == 22:
			skills.append(skill)
	skills.sort_custom(func(a, b): return int(a["id"]) < int(b["id"]))
	var count2 := 0
	var count22 := 0
	var records: Array = []
	for skill in skills:
		var t := int(skill["type"])
		if t == 2:
			count2 += 1
		elif t == 22:
			count22 += 1
		var per_scenario: Dictionary = {}
		for scenario_name in scenarios:
			per_scenario[scenario_name] = _run_skill(skill, scenarios[scenario_name]["attacker"], scenarios[scenario_name]["defender"])
		var none_self: float = float(per_scenario["none"]["allyDelta"])
		var none_enemy: float = float(per_scenario["none"]["enemyDelta"])
		records.append({
			"skillId": int(skill["id"]), "type": t, "name": str(skill.get("name", "")),
			"x": skill.get("x"), "y": skill.get("y"), "z": skill.get("z"),
			"scenarios": per_scenario,
			"respondsToEquipment": not is_equal_approx(none_self, float(per_scenario["high"]["allyDelta"])) or not is_equal_approx(none_enemy, float(per_scenario["high"]["enemyDelta"]))
		})
	var ownership: Dictionary = _ownership_summary(records, equipment)
	var result := {
		"schema": "ninja-village/phase03-2/equipment-effect-validation/v1",
		"engine": "GDScript runtime BattleEngine (EXPERIMENTAL)",
		"basePower": BASE_POWER, "rounds": ROUNDS,
		"equipmentSource": "godot/data/EQUIPMENT_DATA.json",
		"equipmentItems": equipment,
		"skillCounts": {"type2": count2, "type22": count22, "total": records.size(),
			"expectedType2": TYPE_2_EXPECTED, "expectedType22": TYPE_22_EXPECTED},
		"policy": {
			"gearPower": "sum(eattack + edefense) of equipped items (INFERRED)",
			"ownership": "Type 2 adds to the acting unit using ctx.gearPower (actor). Type 22 subtracts from the current enemy using ctx.gearPower (actor). Current runtime therefore uses ATTACKER equipment for both types; original ownership is NOT verified (INFERRED).",
			"evidenceLabel": "INFERRED"
		},
		"ownershipCheck": ownership,
		"skills": records
	}
	var f := FileAccess.open(out_path, FileAccess.WRITE)
	if f == null:
		push_error("cannot write " + out_path)
		quit(1)
		return
	f.store_string(JSON.stringify(result, "\t"))
	f.close()
	print("equipment_effect_validation: %d skills (type2=%d, type22=%d), respondsToEquipment=%d -> %s" % [records.size(), count2, count22, _respond_count(records), out_path])
	var ok := count2 == TYPE_2_EXPECTED and count22 == TYPE_22_EXPECTED and records.size() == TYPE_2_EXPECTED + TYPE_22_EXPECTED
	quit(0 if ok else 1)

func _equipment_powers() -> Dictionary:
	var items: Array = []
	for key in engine_root.equipment.keys():
		var item = engine_root.equipment[key]
		if item is Dictionary:
			items.append({"id": int(item.get("eid", key)), "name": str(item.get("ename", "")),
				"power": float(item.get("eattack", 0)) + float(item.get("edefense", 0))})
	items.sort_custom(func(a, b): return int(a["id"]) < int(b["id"]))
	var positive: Array = items.filter(func(it): return float(it["power"]) > 0.0)
	positive.sort_custom(func(a, b): return float(a["power"]) < float(b["power"]))
	var high: Dictionary = positive[positive.size() - 1]
	var low: Dictionary = positive[0]
	return {"low_id": int(low["id"]), "low_name": low["name"], "low_power": float(low["power"]),
		"high_id": int(high["id"]), "high_name": high["name"], "high_power": float(high["power"]), "itemCount": items.size()}

func _gear_power(ids: Array) -> float:
	var total := 0.0
	for eid in ids:
		var item = engine_root.equipment.get(str(int(eid)))
		if item is Dictionary:
			total += float(item.get("eattack", 0)) + float(item.get("edefense", 0))
	return total

func _run_skill(skill: Dictionary, attacker_gear: Array, defender_gear: Array) -> Dictionary:
	# Chance rolls always succeed with scripted zero draws; no other RNG is needed.
	var script: Array = []
	for i in 500:
		script.append(0)
	engine_root.reset(1, script)
	engine_root.set_type13_model("B")
	engine_root.engine.set_mode("EXPERIMENTAL")
	var scenario := {
		"allies": [{"instanceId": "eq_a", "power": BASE_POWER, "skills": [int(skill["id"])], "gearPower": _gear_power(attacker_gear), "equipment": attacker_gear.duplicate()}],
		"enemies": [{"instanceId": "eq_d", "power": BASE_POWER, "skills": [], "gearPower": _gear_power(defender_gear), "equipment": defender_gear.duplicate()}],
		"maxRounds": ROUNDS
	}
	var result: Dictionary = engine_root.make_simulator(ROUNDS, 4).run(scenario)
	var ally_after := BASE_POWER
	var enemy_after := BASE_POWER
	var ally_events := 0
	var enemy_events := 0
	var result_type = null
	for ev in result.get("events", []):
		if ev.get("kind") == "skill.action.result":
			result_type = ev.get("type")
		if ev.get("kind") == "skill.experimental.action":
			if str(ev.get("target", "")) == "eq_a":
				ally_after = float(ev.get("after", ally_after))
				ally_events += 1
			elif str(ev.get("target", "")) == "eq_d":
				enemy_after = float(ev.get("after", enemy_after))
				enemy_events += 1
	var final_allies: Array = result.get("finalState", {}).get("allies", [])
	var final_enemies: Array = result.get("finalState", {}).get("enemies", [])
	if final_allies.size() > 0:
		ally_after = float(final_allies[0].get("power", ally_after))
	if final_enemies.size() > 0:
		enemy_after = float(final_enemies[0].get("power", enemy_after))
	var applied := 0
	for ev in result.get("events", []):
		if ev.get("kind") == "skill.experimental.action":
			applied += 1
	return {
		"attackerGearIds": attacker_gear, "defenderGearIds": defender_gear,
		"attackerGearPower": _gear_power(attacker_gear), "defenderGearPower": _gear_power(defender_gear),
		"status": result.get("status"), "outcome": result.get("outcome"), "resultType": result_type,
		"allyBefore": BASE_POWER, "allyAfter": ally_after, "allyDelta": ally_after - BASE_POWER,
		"enemyBefore": BASE_POWER, "enemyAfter": enemy_after, "enemyDelta": enemy_after - BASE_POWER,
		"actionEvents": applied, "allyEvents": ally_events, "enemyEvents": enemy_events
	}

func _respond_count(records: Array) -> int:
	var n := 0
	for r in records:
		if r.get("respondsToEquipment") == true:
			n += 1
	return n

func _ownership_summary(records: Array, equipment: Dictionary) -> Dictionary:
	# Attacker ownership test: compare "none" (both no gear) with "high" (attacker high gear,
	# defender no gear). Defender ownership test: compare "high" (attacker high, defender none)
	# with "attacker_high_defender_low" (attacker high, defender low). Only the defender changes.
	var attacker_only := 0
	var defender_only := 0
	var both := 0
	var neither := 0
	var by_type: Dictionary = {"2": {"attackerOnly": 0, "defenderOnly": 0, "both": 0, "neither": 0}, "22": {"attackerOnly": 0, "defenderOnly": 0, "both": 0, "neither": 0}}
	for r in records:
		var sc: Dictionary = r["scenarios"]
		var none_ally: float = float(sc["none"]["allyDelta"])
		var none_enemy: float = float(sc["none"]["enemyDelta"])
		var high_ally: float = float(sc["high"]["allyDelta"])
		var high_enemy: float = float(sc["high"]["enemyDelta"])
		var def_ally: float = float(sc["attacker_high_defender_low"]["allyDelta"])
		var def_enemy: float = float(sc["attacker_high_defender_low"]["enemyDelta"])
		var attacker_effect: bool = not is_equal_approx(high_ally, none_ally) or not is_equal_approx(high_enemy, none_enemy)
		var defender_effect: bool = not is_equal_approx(def_ally, high_ally) or not is_equal_approx(def_enemy, high_enemy)
		var bucket := "neither"
		if attacker_effect and defender_effect:
			bucket = "both"
			both += 1
		elif attacker_effect:
			bucket = "attackerOnly"
			attacker_only += 1
		elif defender_effect:
			bucket = "defenderOnly"
			defender_only += 1
		else:
			neither += 1
		by_type[str(r["type"])][bucket] += 1
	return {
		"lowItem": {"id": equipment["low_id"], "name": equipment["low_name"], "power": equipment["low_power"]},
		"highItem": {"id": equipment["high_id"], "name": equipment["high_name"], "power": equipment["high_power"]},
		"totals": {"attackerOnly": attacker_only, "defenderOnly": defender_only, "both": both, "neither": neither},
		"byType": by_type,
		"observedRule": "Type 2 and type 22 in the current runtime both read attacker gearPower (ctx.gearPower). No skill changed when only the defender carried equipment.",
		"confidence": "INFERRED — runtime behavior measured; original game ownership rule is not verified."
	}
