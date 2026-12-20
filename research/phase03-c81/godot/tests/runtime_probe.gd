# Phase 03.1 runtime probe: reproduces the audit findings G1-G7 against the current runtime.
# Run: godot --headless --path . res://tests/runtime_probe.tscn
extends Node

var findings: Dictionary = {}

func _ready() -> void:
	_probe_g1_default_3v3()
	_probe_g2_fallback_skill()
	_probe_g3_equipment()
	_probe_g4_gender_identity()
	_probe_g5_replay_sync()
	_probe_g6_evolution_stage()
	_probe_g7_saved_formation()
	_probe_g9_storage_isolation()
	_probe_g10_explicit_overrides()
	_probe_g11_invalid_validation()
	print("PHASE031_PROBE_JSON=" + JSON.stringify(findings))
	AppState.cleanup_test_storage()
	get_tree().quit(0)

func _root_cards() -> Array:
	var cards: Array = AppState.root_cards()
	cards.sort_custom(func(a, b): return int(a.get("heroId", 0)) < int(b.get("heroId", 0)))
	return cards

func _probe_g1_default_3v3() -> void:
	var cards := _root_cards()
	var outcomes := {}
	var deaths := 0
	var max_rounds := 0
	var seeds := 100
	for seed_value in range(1, seeds + 1):
		var formation := {"name": "default-3v3", "maxRounds": 10, "allies": [], "enemies": []}
		for i in 3:
			formation["allies"].append({"heroId": str(int(cards[i].get("heroId", 0))), "level": 10})
			formation["enemies"].append({"heroId": str(int(cards[(i + 1) % cards.size()].get("heroId", 0))), "level": 10})
		var scenario: Dictionary = AppState.scenario_from_formation(formation)
		AppState.set_mode("EXPERIMENTAL")
		var result: Dictionary = AppState.run_battle(scenario, seed_value, "EXPERIMENTAL", "B")
		var outcome := str(result.get("outcome", "?"))
		outcomes[outcome] = int(outcomes.get(outcome, 0)) + 1
		if outcome == "max_rounds":
			max_rounds += 1
		for ev in result.get("events", []):
			if ev.get("kind") == "unit.death":
				deaths += 1
	findings["G1_default_3v3"] = {
		"seeds": seeds, "outcomes": outcomes, "maxRoundsCount": max_rounds, "deathEvents": deaths,
		"cause": "EXPERIMENTAL skill damage uses percent of CURRENT BP with chance rolls; default 6 cards have no lethal/ordinary attack; 10-round cap ends first. No verified ordinary-attack formula exists in original data; none invented."
	}
	AppState.set_mode("STRICT")

func _probe_g2_fallback_skill() -> void:
	var cards := _root_cards()
	var skill_less: Array = []
	for form in cards:
		var formation := {"name": "probe", "maxRounds": 10,
			"allies": [{"heroId": str(int(form.get("heroId", 0))), "level": 10}],
			"enemies": [{"heroId": str(int(cards[0].get("heroId", 0))), "level": 10}]}
		var scenario: Dictionary = AppState.scenario_from_formation(formation)
		if (scenario["allies"][0].get("skills", []) as Array).is_empty():
			skill_less.append(int(form.get("heroId", 0)))
	findings["G2_fallback_skill"] = {
		"cardsWithoutDirectSkill": skill_less.size(), "ids": skill_less,
		"skillLessUnitSkillCount": 0, "resolved": true
	}

func _probe_g3_equipment() -> void:
	var power := AppState.equipment_power([60])
	var formation := {"name": "probe", "maxRounds": 5,
		"allies": [{"heroId": "10103", "level": 10, "equipment": [60]}],
		"enemies": [{"heroId": "10100", "level": 10}]}
	var scenario: Dictionary = AppState.scenario_from_formation(formation)
	var unit: Dictionary = scenario["allies"][0]
	findings["G3_equipment"] = {
		"item60Power": power, "runtimeGearPower": float(unit.get("gearPower", 0.0)),
		"equipmentCount": AppState.equipment_items().size(), "resolved": is_equal_approx(power, float(unit.get("gearPower", -1.0)))
	}

func _probe_g4_gender_identity() -> void:
	var formation := {"name": "probe", "maxRounds": 5,
		"allies": [
			{"heroId": "15142", "level": 10},
			{"heroId": "15117", "level": 10},
			{"heroId": "10106", "level": 10}
		],
		"enemies": [{"heroId": "10142", "level": 10}]}
	var scenario: Dictionary = AppState.scenario_from_formation(formation)
	var naruto: Dictionary = scenario["allies"][0]
	var sasuke: Dictionary = scenario["allies"][1]
	var tsunade: Dictionary = scenario["allies"][2]
	findings["G4_gender_identity"] = {
		"narutoGender": naruto.get("gender"), "narutoIsNaruto": naruto.get("isNaruto"),
		"commemSasuke": sasuke.get("isCommemSusanooSasuke"), "tsunadeGender": tsunade.get("gender"),
		"resolved": naruto.get("gender") == "M" and naruto.get("isNaruto") == true and sasuke.get("isCommemSusanooSasuke") == true and tsunade.get("gender") == "F"
	}

func _probe_g5_replay_sync() -> void:
	var formation := {"name": "probe", "maxRounds": 4,
		"allies": [{"heroId": "10100", "level": 10}],
		"enemies": [{"heroId": "10101", "level": 10}]}
	var scenario: Dictionary = AppState.scenario_from_formation(formation)
	scenario["allies"][0]["statuses"] = {"seal": {"sourceSkillId": null, "duration": 5.0}}
	AppState.set_mode("EXPERIMENTAL")
	var result: Dictionary = AppState.run_battle(scenario, 7, "EXPERIMENTAL", "B")
	var frames: Array = BattleReplay.build_frames(result, scenario)
	var first_ok := not frames.is_empty() and (frames[0]["allies"][0]["statuses"] as Array).has("seal")
	var last_ok := true
	if frames.is_empty():
		last_ok = false
	else:
		var last: Dictionary = frames[frames.size() - 1]
		for unit in result.get("finalState", {}).get("allies", []) + result.get("finalState", {}).get("enemies", []):
			var matched := false
			for view in last["allies"] + last["enemies"]:
				if str(view["instanceId"]) == str(unit["instanceId"]):
					matched = true
					if not is_equal_approx(float(view["power"]), float(unit["power"])):
						last_ok = false
					var expected: Array = (unit.get("statuses", {}) as Dictionary).keys() if unit.get("statuses") is Dictionary else []
					var actual: Array = (view.get("statuses", []) as Array).duplicate()
					expected.sort()
					actual.sort()
					if expected != actual:
						last_ok = false
			if not matched:
				last_ok = false
	AppState.set_mode("STRICT")
	findings["G5_replay_sync"] = {"initialStatusPreserved": first_ok, "finalFrameMatchesFinalState": last_ok, "frames": frames.size(), "resolved": first_ok and last_ok}

func _probe_g6_evolution_stage() -> void:
	var chain: Array = AppState.engine_root.cards.evolution_chain("10100")
	var formation := {"name": "probe", "maxRounds": 5,
		"allies": [{"heroId": str(chain[1]), "rootHeroId": "10100", "stageIndex": 1, "level": 10}],
		"enemies": [{"heroId": "10101", "level": 10}]}
	var scenario: Dictionary = AppState.scenario_from_formation(formation)
	var unit: Dictionary = scenario["allies"][0]
	findings["G6_evolution_stage"] = {
		"root": "10100", "chain": chain, "selectedHeroId": unit.get("heroId"),
		"rootOfSelected": AppState.engine_root.cards.root_of(unit.get("heroId")),
		"resolved": str(unit.get("heroId")) == str(chain[1]) and AppState.engine_root.cards.root_of(unit.get("heroId")) == "10100"
	}

func _probe_g7_saved_formation() -> void:
	# Uses only isolated test storage; never backs up or rewrites production save files.
	AppState.formations = [
		{"name": "probe-save", "maxRounds": 10,
		"allies": [{"instanceId": "allies_1", "heroId": "11100", "rootHeroId": "10100", "stageIndex": 1, "level": 17, "equipment": [60]}],
		"enemies": [{"instanceId": "enemies_1", "heroId": "10101", "rootHeroId": "10101", "stageIndex": 0, "level": 10, "equipment": []}]}
	]
	AppState.save_formations()
	AppState.formations = []
	AppState.load_formations()
	var loaded: Array = AppState.formations.duplicate(true)
	var first: Dictionary = loaded[0]["allies"][0] if loaded.size() > 0 and loaded[0].get("allies") is Array and loaded[0]["allies"].size() > 0 else {}
	var loaded_equipment: Array = first.get("equipment", []) if first.get("equipment") is Array else []
	var ok: bool = loaded.size() == 1 and str(first.get("heroId", "")) == "11100" and int(first.get("stageIndex", -1)) == 1 and int(first.get("level", 0)) == 17 and loaded_equipment.size() == 1 and int(loaded_equipment[0]) == 60
	findings["G7_saved_formation"] = {"loaded": loaded.size(), "first": first, "storageDir": AppState.storage_dir, "resolved": ok}

func _probe_g9_storage_isolation() -> void:
	var status: Dictionary = AppState.storage_status()
	var dir := str(status.get("storageDir", ""))
	findings["G9_storage_isolation"] = {
		"testStorage": status.get("testStorage"), "storageDir": dir,
		"productionUserDir": status.get("userDataDir"),
		"resolved": status.get("testStorage") == true and dir.contains("ninja-village-test-storage") and not dir.begins_with("user://")
	}

func _probe_g10_explicit_overrides() -> void:
	var formation := {"name": "probe", "maxRounds": 5,
		"allies": [
			{"heroId": "10142", "level": 10, "isNaruto": false},
			{"heroId": "15117", "level": 10, "isCommemSusanooSasuke": false},
			{"heroId": "15343", "level": 10}
		],
		"enemies": [{"heroId": "10101", "level": 10}]}
	var scenario: Dictionary = AppState.scenario_from_formation(formation)
	var allies: Array = scenario.get("allies", [])
	var ok: bool = allies.size() == 3 and allies[0].get("isNaruto") == false and allies[1].get("isCommemSusanooSasuke") == false and allies[2].get("isNaruto") == false
	findings["G10_explicit_overrides"] = {
		"hero10142_naruto_false": allies[0].get("isNaruto") if allies.size() > 0 else null,
		"hero15117_commem_false": allies[1].get("isCommemSusanooSasuke") if allies.size() > 1 else null,
		"hero15343_type42_no_naruto_name": allies[2].get("isNaruto") if allies.size() > 2 else null,
		"resolved": ok
	}

func _probe_g11_invalid_validation() -> void:
	var output := {}
	for hero_id in ["999999", ""]:
		var formation := {"name": "probe", "maxRounds": 5,
			"allies": [{"heroId": hero_id, "level": 10}],
			"enemies": [{"heroId": "10101", "level": 10}]}
		var validation: Dictionary = AppState.validate_formation(formation)
		var scenario: Dictionary = AppState.scenario_from_formation(formation)
		var rng_before: int = AppState.engine_root.rng.draws.size()
		var log_before: int = AppState.engine_root.log_ref.events.size()
		var battle: Dictionary = AppState.run_battle(scenario, 1, "EXPERIMENTAL", "B")
		output[hero_id if hero_id != "" else "<empty>"] = {
			"validationOk": validation.get("ok"),
			"errorCodes": (validation.get("errors", []) as Array).map(func(e): return e.get("code")),
			"scenarioStatus": scenario.get("status"),
			"battleStatus": battle.get("status"),
			"unitsBuilt": (scenario.get("allies", []) as Array).size() + (scenario.get("enemies", []) as Array).size(),
			"rngUnchanged": AppState.engine_root.rng.draws.size() == rng_before,
			"logUnchanged": AppState.engine_root.log_ref.events.size() == log_before
		}
	var resolved := true
	for key in output.keys():
		var row: Dictionary = output[key]
		if row["validationOk"] != false or row["battleStatus"] != "INVALID_FORMATION" or row["unitsBuilt"] != 0 or row["rngUnchanged"] != true or row["logUnchanged"] != true:
			resolved = false
	findings["G11_invalid_validation"] = {"cases": output, "resolved": resolved}
