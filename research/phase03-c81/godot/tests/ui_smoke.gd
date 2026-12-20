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
	_check(formation.combat_selector != null and formation.combat_selector.item_count == 2, "formation has combat model selector with both models")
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
	_check(settings.combat_selector != null and settings.combat_selector.item_count == 2, "settings has combat model selector")

	AppState.set_mode("STRICT")
	main.show_screen("formation")
	await get_tree().process_frame
	main.current_screen._start_battle()
	await get_tree().process_frame
	battle = main.current_screen
	_check(battle.result.get("status") == "UNSUPPORTED", "STRICT battle refused")
	await get_tree().process_frame

	# SEQUENTIAL_BP_V1 through the real UI: selector, replay frames, record and history persistence.
	main.show_screen("formation")
	await get_tree().process_frame
	formation = main.current_screen
	AppState.set_mode("EXPERIMENTAL")
	formation.combat_selector.select(1)
	formation.combat_selector.item_selected.emit(1)
	_check(AppState.combat_model == "SEQUENTIAL_BP_V1", "formation selector sets SEQUENTIAL_BP_V1")
	var saved_settings = JSON.parse_string(FileAccess.get_file_as_string(AppState.settings_path()))
	_check(saved_settings is Dictionary and str(saved_settings.get("combatModel", "")) == "SEQUENTIAL_BP_V1", "combatModel saved in settings")
	_check(saved_settings is Dictionary and str(saved_settings.get("combatModelVersion", "")) == "1", "combatModelVersion saved in settings")
	formation._start_battle()
	await get_tree().process_frame
	battle = main.current_screen
	_check(battle.get_script().resource_path.ends_with("battle_screen.gd"), "sequential battle shown")
	_check(battle.combat_model == "SEQUENTIAL_BP_V1", "battle screen uses selected combat model")
	_check(str(battle.result.get("combatModel", "")) == "SEQUENTIAL_BP_V1" and str(battle.result.get("combatModelVersion", "")) == "1", "sequential battle result carries model and version")
	_check(not battle.frames.is_empty(), "sequential frames built (%d)" % battle.frames.size())
	var saw_combat_frame := false
	var saw_active_label := false
	for frame in battle.frames:
		var combat: Dictionary = frame.get("combat", {})
		if str(combat.get("activeAllies", "")) != "" or str(combat.get("activeEnemies", "")) != "":
			saw_active_label = true
		if frame.get("combat") is Dictionary and (frame["combat"] as Dictionary).has("reservesAllies") and (frame["combat"] as Dictionary).has("replacementCount"):
			saw_combat_frame = true
	_check(saw_combat_frame and saw_active_label, "replay frames carry active pair, reserves, collision, death and replacement state")
	_check(battle.combat_label.text.contains("SEQUENTIAL_BP_V1") and battle.combat_label.text.contains("va chạm") and battle.combat_label.text.contains("thay thế"), "battle screen displays sequential state label")
	var saw_collision_event := false
	var saw_replaced_event := false
	var collision_text := ""
	var replaced_text := ""
	for ev in battle.result.get("events", []):
		if not (ev is Dictionary):
			continue
		if str(ev.get("kind", "")) == "bp.collision":
			saw_collision_event = true
			collision_text = BattleReplay._text_for(ev)
		if str(ev.get("kind", "")) == "unit.replaced":
			saw_replaced_event = true
			replaced_text = BattleReplay._text_for(ev)
	_check(saw_collision_event and collision_text != "", "bp.collision is replayed")
	_check(saw_replaced_event and replaced_text != "", "unit.replaced is replayed")
	battle._finish()
	_check(not AppState.pending.is_empty(), "sequential record pending")
	var pending_record: Dictionary = AppState.pending.get("record", {})
	_check(str(pending_record.get("combatModel", "")) == "SEQUENTIAL_BP_V1" and str(pending_record.get("combatModelVersion", "")) == "1", "history record stores combatModel and version")
	_check(str(AppState.history[0].get("combatModel", "")) == "SEQUENTIAL_BP_V1" and str(AppState.history[0].get("combatModelVersion", "")) == "1", "saved history record stores combatModel and version")
	battle._open_results()
	await get_tree().process_frame
	var seq_results = main.current_screen
	_check(seq_results.combat_model == "SEQUENTIAL_BP_V1", "results screen shows sequential combat model")

	# Legacy replay compatibility: records saved before combatModel existed replay as legacy.
	var legacy_record: Dictionary = {}
	for rec in AppState.history:
		if rec is Dictionary and str(rec.get("combatModelVersion", "1")) == "1" and str(rec.get("combatModel", "LEGACY_SKILL_SIM")) == "LEGACY_SKILL_SIM":
			legacy_record = (rec as Dictionary).duplicate(true)
			break
	if legacy_record.is_empty():
		legacy_record = {
			"seed": 1, "mode": "EXPERIMENTAL", "type13Model": "B", "formationName": "legacy-old",
			"scenario": battle.scenario.duplicate(true), "outcome": "max_rounds", "rounds": 10
		}
	legacy_record.erase("combatModel")
	legacy_record.erase("combatModelVersion")
	main.show_screen("history")
	await get_tree().process_frame
	var history_screen = main.current_screen
	history_screen._show_detail(AppState.history[0])
	await get_tree().process_frame
	_check(str(AppState.history[0].get("combatModel", "")) == "SEQUENTIAL_BP_V1", "history detail shows sequential record")
	history_screen._replay(legacy_record, int(legacy_record.get("seed", 1)))
	await get_tree().process_frame
	var legacy_battle = main.current_screen
	_check(legacy_battle.get_script().resource_path.ends_with("battle_screen.gd"), "legacy history replay opens battle")
	_check(legacy_battle.combat_model == "LEGACY_SKILL_SIM", "legacy record without combatModel replays with LEGACY_SKILL_SIM")
	_check(legacy_battle.result.get("status") == "EXPERIMENTAL_ONLY", "legacy history replay runs")
	var legacy_has_sequential_kind := false
	for ev in legacy_battle.result.get("events", []):
		if ev is Dictionary and (str(ev.get("kind", "")) == "bp.collision" or str(ev.get("kind", "")) == "active_pair"):
			legacy_has_sequential_kind = true
	_check(not legacy_has_sequential_kind, "legacy history replay uses legacy event stream")
	legacy_battle._finish()
	_check(str(AppState.pending.get("record", {}).get("combatModel", "")) == "LEGACY_SKILL_SIM" and str(AppState.pending.get("record", {}).get("combatModelVersion", "")) == "1", "legacy replay record keeps combatModel and version")
	AppState.set_combat_model("LEGACY_SKILL_SIM")

	_check(AppState.test_storage == true, "ui smoke runs on isolated test storage")
	_check(not AppState.storage_dir.begins_with("user://"), "ui smoke storage is not user://")
	# No cleanup of production data: all writes above went to isolated temporary storage.
	print("ui_smoke: " + ("FAILED" if failed else "PASSED"))
	AppState.cleanup_test_storage()
	get_tree().quit(1 if failed else 0)
