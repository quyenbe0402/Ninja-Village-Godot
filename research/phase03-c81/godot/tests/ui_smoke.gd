# Smoke test for the screen router and all seven screens. Run:
#   godot --headless --path godot res://tests/ui_smoke.tscn
extends Node

var failed := false

func _check(cond: bool, msg: String) -> void:
	if not cond:
		failed = true
		print("FAIL: " + msg)
	else:
		print("ok: " + msg)

func _ready() -> void:
	var main: Control = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	await get_tree().process_frame
	_check(main.current_screen != null, "menu shown")
	_check(main.current_screen.get_script().resource_path.ends_with("main_menu.gd"), "current is main_menu")

	main.show_screen("collection")
	await get_tree().process_frame
	_check(main.current_screen.get_script().resource_path.ends_with("card_collection.gd"), "collection shown")
	var collection = main.current_screen
	collection._show_detail(AppState.root_cards()[0])
	await get_tree().process_frame
	_check(collection.detail_scroll.visible, "collection detail opens")

	main.show_screen("formation")
	await get_tree().process_frame
	var formation = main.current_screen
	_check(formation.get_script().resource_path.ends_with("team_formation.gd"), "formation shown")
	AppState.set_mode("EXPERIMENTAL")

	# Evolution stage selection + equipment + save/load round-trip through the real UI.
	var ally_slot0: Dictionary = formation.ally_slots[0]
	var root_hero := str(int(formation.cards[ally_slot0["picker"].selected].get("heroId", 0)))
	var chain: Array = AppState.engine_root.cards.evolution_chain(root_hero)
	var wanted_stage := str(chain[mini(1, chain.size() - 1)])
	formation._populate_stages(ally_slot0, wanted_stage)
	ally_slot0["level"].value = 17
	if formation.equipment.size() > 0:
		ally_slot0["gear"].select(1)
	var equipment_id := int(formation.equipment[0]["id"]) if formation.equipment.size() > 0 else 0
	formation._save_formation()
	_check(AppState.formations.size() > 0, "formation saved")
	# Change the slot, then load the saved formation back from the UI.
	ally_slot0["picker"].select(mini(1, formation.cards.size() - 1))
	formation._populate_stages(ally_slot0)
	ally_slot0["level"].value = 1
	ally_slot0["gear"].select(0)
	formation.saved_selector.select(AppState.formations.size() - 1)
	formation._load_selected_formation()
	ally_slot0 = formation.ally_slots[0]
	var restored_root := str(int(formation.cards[ally_slot0["picker"].selected].get("heroId", 0)))
	var restored_chain: Array = AppState.engine_root.cards.evolution_chain(restored_root)
	var restored_stage: String = str(restored_chain[clampi(ally_slot0["stage"].selected, 0, restored_chain.size() - 1)])
	_check(restored_root == root_hero, "saved formation restores root card")
	_check(restored_stage == wanted_stage, "saved formation restores evolution stage (%s)" % restored_stage)
	_check(int(ally_slot0["level"].value) == 17, "saved formation restores level")
	if equipment_id > 0:
		var restored_gear := int(formation.equipment[ally_slot0["gear"].selected - 1]["id"]) if ally_slot0["gear"].selected > 0 else 0
		_check(restored_gear == equipment_id, "saved formation restores equipment")

	# Runtime integration checks: equipment power, gender, identity, no fabricated fallback skill.
	var naruto_form: Dictionary = AppState.card(15142)
	var sasuke_form: Dictionary = AppState.card(15117)
	var tsunade_form: Dictionary = AppState.card(10106)
	var genin_form: Dictionary = AppState.card(10171)
	var test_formation := {
		"name": "runtime-check", "maxRounds": 10,
		"allies": [
			{"heroId": str(int(naruto_form.get("heroId", 0))), "level": 10, "equipment": [equipment_id] if equipment_id > 0 else []},
			{"heroId": str(int(sasuke_form.get("heroId", 0))), "level": 10},
			{"heroId": str(int(tsunade_form.get("heroId", 0))), "level": 10}
		],
		"enemies": [
			{"heroId": str(int(genin_form.get("heroId", 0))), "level": 10},
			{"heroId": str(int(naruto_form.get("heroId", 0))), "level": 10},
			{"heroId": str(int(sasuke_form.get("heroId", 0))), "level": 10}
		]
	}
	var test_scenario: Dictionary = AppState.scenario_from_formation(test_formation)
	var naruto_unit: Dictionary = test_scenario["allies"][0]
	_check(naruto_unit.get("gender") == "M", "Naruto unit carries gender from form data")
	_check(naruto_unit.get("isNaruto") == true, "Naruto unit carries character identity")
	_check(test_scenario["allies"][1].get("isCommemSusanooSasuke") == true, "Sasuke 15117 is marked commemorative Susanoo Sasuke")
	_check(test_scenario["allies"][2].get("gender") == "F", "Tsunade unit carries female gender")
	_check((test_scenario["enemies"][0].get("skills", []) as Array).is_empty(), "skill-less Genin card has no fabricated fallback skill")
	if equipment_id > 0:
		_check(float(naruto_unit.get("gearPower", 0.0)) > 0.0, "equipment selection populates runtime gearPower")
		_check(is_equal_approx(float(naruto_unit["gearPower"]), AppState.equipment_power([equipment_id])), "gearPower matches equipment table")

	formation._start_battle()
	await get_tree().process_frame
	var battle = main.current_screen
	_check(battle.get_script().resource_path.ends_with("battle_screen.gd"), "battle shown")
	_check(not battle.frames.is_empty(), "battle frames built (%d)" % battle.frames.size())
	# End-to-end: the UI-built formation scenario reaches the battle result.
	_check(battle.scenario["allies"][0]["heroId"] == wanted_stage, "UI battle uses selected evolution stage")
	var final_frame: Dictionary = battle.frames[battle.frames.size() - 1]
	var final_ok := true
	for unit in battle.result.get("finalState", {}).get("allies", []) + battle.result.get("finalState", {}).get("enemies", []):
		var matched := false
		for view in final_frame.get("allies", []) + final_frame.get("enemies", []):
			if str(view.get("instanceId")) == str(unit.get("instanceId")):
				matched = true
				if not is_equal_approx(float(view.get("power", -1.0)), float(unit.get("power", -2.0))):
					final_ok = false
				var expected_statuses: Array = (unit.get("statuses", {}) as Dictionary).keys() if unit.get("statuses") is Dictionary else []
				var actual_statuses: Array = (view.get("statuses", []) as Array).duplicate()
				expected_statuses.sort()
				actual_statuses.sort()
				if expected_statuses != actual_statuses:
					final_ok = false
		if not matched:
			final_ok = false
	_check(final_ok, "replay final frame matches battle finalState")
	battle._finish()
	_check(not AppState.pending.is_empty(), "battle record pending")
	battle._open_results()
	await get_tree().process_frame
	var results = main.current_screen
	_check(results.get_script().resource_path.ends_with("battle_results.gd"), "results shown")

	main.show_screen("history")
	await get_tree().process_frame
	var history = main.current_screen
	_check(history.get_script().resource_path.ends_with("battle_history.gd"), "history shown")
	_check(AppState.history.size() > 0, "history has record")
	history._show_detail(AppState.history[0])
	await get_tree().process_frame
	_check(history.detail_scroll.visible, "history detail opens")

	main.show_screen("settings")
	await get_tree().process_frame
	var settings = main.current_screen
	_check(settings.get_script().resource_path.ends_with("settings_screen.gd"), "settings shown")

	AppState.set_mode("STRICT")
	main.show_screen("formation")
	await get_tree().process_frame
	main.current_screen._start_battle()
	await get_tree().process_frame
	battle = main.current_screen
	_check(battle.result.get("status") == "UNSUPPORTED", "STRICT battle refused")
	await get_tree().process_frame

	_check(AppState.test_storage == true, "ui smoke runs on isolated test storage")
	_check(not AppState.storage_dir.begins_with("user://"), "ui smoke storage is not user://")
	# No cleanup of production data: all writes above went to isolated temporary storage.
	print("ui_smoke: " + ("FAILED" if failed else "PASSED"))
	AppState.cleanup_test_storage()
	get_tree().quit(1 if failed else 0)
