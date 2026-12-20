# AppState regression tests: G9 storage isolation, G10 explicit identity overrides,
# G11 structured formation validation. Tests run in isolated temporary storage.
# Run: godot --headless --path . res://tests/app_state_tests.tscn
extends Node

var failures: Array = []
var checks := 0
var production_before: Dictionary = {}

func _check(cond: bool, msg: String) -> void:
	checks += 1
	if not cond:
		failures.append(msg)
		print("FAIL: " + msg)

func _sha256_file(path: String) -> String:
	var bytes := FileAccess.get_file_as_bytes(path)
	var ctx := HashingContext.new()
	ctx.start(HashingContext.HASH_SHA256)
	ctx.update(bytes)
	return ctx.finish().hex_encode()

func _snapshot_protected(base_dir: String) -> Dictionary:
	var out: Dictionary = {}
	for file_name in AppState.PROTECTED_FILES:
		var path := base_dir.path_join(file_name)
		if FileAccess.file_exists(path):
			out[file_name] = _sha256_file(path)
	return out

func _valid_formation() -> Dictionary:
	return {
		"name": "valid", "maxRounds": 10,
		"allies": [
			{"instanceId": "allies_1", "heroId": "10100", "rootHeroId": "10100", "stageIndex": 0, "level": 10, "equipment": []},
			{"instanceId": "allies_2", "heroId": "11100", "rootHeroId": "10100", "stageIndex": 1, "level": 17, "equipment": [60]}
		],
		"enemies": [
			{"instanceId": "enemies_1", "heroId": "10101", "rootHeroId": "10101", "stageIndex": 0, "level": 10, "equipment": []}
		]
	}

func _has_error_code(validation: Dictionary, code: String) -> bool:
	for e in validation.get("errors", []):
		if e is Dictionary and str(e.get("code", "")) == code:
			return true
	return false

func _ready() -> void:
	production_before = _snapshot_protected(OS.get_user_data_dir())
	_test_storage_isolation()
	_test_identity_overrides()
	_test_invalid_formations()
	_test_corrupted_saved_formation()
	_test_valid_formation()
	_test_combat_model_selection()
	_test_recovery()
	_test_production_preserved()
	AppState.cleanup_test_storage()
	print("app_state_tests: %d checks, %d failures" % [checks, failures.size()])
	get_tree().quit(1 if not failures.is_empty() else 0)

func _test_storage_isolation() -> void:
	var status: Dictionary = AppState.storage_status()
	var dir := str(status.get("storageDir", ""))
	_check(status.get("testStorage") == true, "test storage mode is active")
	_check(dir.contains("ninja-village-test-storage"), "test storage dir is under temp test folder: " + dir)
	_check(not dir.begins_with("user://"), "test storage does not use user://")
	_check(not dir.begins_with(str(status.get("userDataDir", "??"))), "test storage is outside the production user data dir")
	_check(AppState.formations_path().begins_with(dir), "formations path uses isolated storage")
	_check(AppState.history_path().begins_with(dir), "history path uses isolated storage")
	_check(AppState.settings_path().begins_with(dir), "settings path uses isolated storage")
	# Sentinel profile written through AppState must land only in the isolated directory.
	AppState.formations = []
	AppState.history = []
	AppState.save_formation({"name": "sentinel-formation", "maxRounds": 10, "allies": [], "enemies": []})
	AppState.add_history({"id": "sentinel-history"})
	AppState.set_mode("EXPERIMENTAL")
	_check(FileAccess.file_exists(AppState.formations_path()), "sentinel formation written to isolated storage")
	_check(FileAccess.file_exists(AppState.history_path()), "sentinel history written to isolated storage")
	_check(FileAccess.file_exists(AppState.settings_path()), "sentinel settings written to isolated storage")
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(AppState.settings_path()))
	_check(parsed is Dictionary and str(parsed.get("mode", "")) == "EXPERIMENTAL", "isolated settings round-trip")
	for file_name in AppState.PROTECTED_FILES:
		var prod_path := OS.get_user_data_dir().path_join(file_name)
		if production_before.has(file_name):
			_check(_sha256_file(prod_path) == production_before[file_name], "production %s preserved during sentinel writes" % file_name)
	AppState.set_mode("STRICT")
	AppState.formations = []
	AppState.history = []
	AppState.save_formations()
	AppState.clear_history()

func _test_identity_overrides() -> void:
	var formation := {
		"name": "identity", "maxRounds": 5,
		"allies": [
			{"heroId": "10142", "level": 10, "isNaruto": false},
			{"heroId": "10142", "level": 10},
			{"heroId": "15117", "level": 10, "isCommemSusanooSasuke": false},
			{"heroId": "15117", "level": 10},
			{"heroId": "10100", "level": 10, "isNaruto": true, "gender": "F"},
			{"heroId": "15343", "level": 10},
			{"heroId": "15343", "level": 10, "isNaruto": true}
		],
		"enemies": [{"heroId": "10101", "level": 10}]
	}
	var scenario: Dictionary = AppState.scenario_from_formation(formation)
	_check(not scenario.has("validationErrors"), "identity override formation is valid")
	var allies: Array = scenario.get("allies", [])
	_check(allies.size() == 7, "identity formation built 7 allies")
	if allies.size() == 7:
		_check(allies[0].get("isNaruto") == false, "explicit isNaruto=false overrides Naruto form 10142")
		_check(allies[1].get("isNaruto") == true, "Naruto 10142 derived true when override absent")
		_check(allies[2].get("isCommemSusanooSasuke") == false, "explicit isCommemSusanooSasuke=false overrides 15117")
		_check(allies[3].get("isCommemSusanooSasuke") == true, "15117 derived true when override absent")
		_check(allies[4].get("isNaruto") == true, "explicit isNaruto=true on 10100 is honored")
		_check(allies[4].get("gender") == "F", "explicit gender override is honored")
		_check(allies[5].get("isNaruto") == false, "type 42 skill alone does not prove Naruto identity (15343)")
		_check(allies[6].get("isNaruto") == true, "explicit isNaruto=true on 15343 is honored")
	# Invalid override types are rejected, not coerced.
	var bad := {"allies": [{"heroId": "10142", "level": 10, "isNaruto": "false"}], "enemies": [{"heroId": "10101", "level": 10}]}
	var bad_validation: Dictionary = AppState.validate_formation(bad)
	_check(not bad_validation["ok"] and _has_error_code(bad_validation, "invalid_identity_override"), "non-boolean identity override rejected")

func _test_invalid_formations() -> void:
	var engines_before := {
		"rng": AppState.engine_root.rng.draws.size(),
		"log": AppState.engine_root.log_ref.events.size(),
		"seed": AppState.engine_root.rng.seed_value
	}
	var cases: Array = [
		["missing heroId", "missing_hero_id", func(f): f["allies"][0].erase("heroId")],
		["unknown heroId 999999", "unknown_hero_id", func(f): f["allies"][0]["heroId"] = "999999"],
		["unknown enemy heroId", "unknown_hero_id", func(f): f["enemies"][0]["heroId"] = "999999"],
		["invalid evolution root", "invalid_evolution_reference", func(f): f["allies"][1]["rootHeroId"] = "15117"],
		["invalid evolution stage", "invalid_evolution_reference", func(f): f["allies"][1]["stageIndex"] = 0],
		["invalid evolution stage negative", "invalid_evolution_reference", func(f): f["allies"][1]["stageIndex"] = -1],
		["invalid equipment reference", "invalid_equipment_reference", func(f): f["allies"][1]["equipment"] = [999999]],
		["invalid equipment list", "invalid_equipment_list", func(f): f["allies"][1]["equipment"] = "60"],
		["invalid level zero", "invalid_level", func(f): f["allies"][0]["level"] = 0],
		["invalid level too high", "invalid_level", func(f): f["allies"][0]["level"] = 100],
		["invalid level text", "invalid_level", func(f): f["allies"][0]["level"] = "ten"],
		["missing level", "invalid_level", func(f): f["allies"][0].erase("level")],
		["empty side", "empty_side", func(f): f["enemies"] = []],
		["invalid side type", "invalid_side", func(f): f["allies"] = {"heroId": "10100"}],
		["corrupted entry", "corrupted_formation_entry", func(f): f["allies"][0] = "bad"],
		["duplicate instanceId", "duplicate_instance_id", func(f): f["allies"][1]["instanceId"] = "allies_1"],
		["invalid maxRounds", "invalid_max_rounds", func(f): f["maxRounds"] = 0]
	]
	for entry in cases:
		var label: String = entry[0]
		var expected_code: String = entry[1]
		var mutate: Callable = entry[2]
		var formation := _valid_formation()
		mutate.call(formation)
		var validation: Dictionary = AppState.validate_formation(formation)
		_check(validation.get("ok") == false and _has_error_code(validation, expected_code), "rejects %s with %s" % [label, expected_code])
		_check(validation.get("errors") is Array and not (validation["errors"] as Array).is_empty(), "structured error list for " + label)
		var scenario: Dictionary = AppState.scenario_from_formation(formation)
		_check(scenario.get("status") == "INVALID_FORMATION", "scenario rejected for " + label)
		_check((scenario.get("allies", []) as Array).is_empty() and (scenario.get("enemies", []) as Array).is_empty(), "no battle units fabricated for " + label)
		var result: Dictionary = AppState.run_battle(scenario, 42, "EXPERIMENTAL", "B")
		_check(result.get("status") == "INVALID_FORMATION", "battle rejected for " + label)
		_check(result.get("errors") is Array and not (result["errors"] as Array).is_empty(), "battle returns structured errors for " + label)
		_check(AppState.engine_root.rng.draws.size() == engines_before["rng"], "RNG untouched on invalid input: " + label)
		_check(AppState.engine_root.log_ref.events.size() == engines_before["log"], "log untouched on invalid input: " + label)
		_check(AppState.engine_root.rng.seed_value == engines_before["seed"], "seed untouched on invalid input: " + label)
	# Handcrafted scenario with unknown heroId and no validationErrors is also rejected.
	var handcrafted := {"allies": [{"instanceId": "x1", "heroId": "999999", "power": 100, "level": 10}], "enemies": [{"instanceId": "y1", "heroId": "10101", "power": 100, "level": 10}], "maxRounds": 2}
	var hand_result: Dictionary = AppState.run_battle(handcrafted, 42, "EXPERIMENTAL", "B")
	_check(hand_result.get("status") == "INVALID_FORMATION" and _has_error_code(hand_result, "unknown_hero_id"), "run_battle rejects handcrafted unknown heroId")
	_check(AppState.engine_root.rng.draws.size() == engines_before["rng"], "RNG untouched on handcrafted invalid scenario")
	_check(AppState.engine_root.log_ref.events.size() == engines_before["log"], "log untouched on handcrafted invalid scenario")
	# Non-dictionary formation is a structured corrupted_formation error.
	var corrupt: Dictionary = AppState.validate_formation("not a formation")
	_check(not corrupt["ok"] and _has_error_code(corrupt, "corrupted_formation"), "non-object formation rejected")

func _test_corrupted_saved_formation() -> void:
	AppState.formations = []
	AppState.save_formations()
	var path := AppState.formations_path()
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string("{ not valid json")
	f.close()
	AppState.storage_errors = []
	AppState.load_formations()
	var found := false
	for e in AppState.storage_errors:
		if e is Dictionary and str(e.get("code", "")) == "corrupted_saved_formations":
			found = true
	_check(found, "corrupted formations.json recorded as structured storage error")
	# Restore a valid isolated file with a corrupted entry; validation must still reject it.
	AppState.formations = [{"name": "corrupt-entry", "allies": [{"heroId": "999999", "level": 10}], "enemies": [{"heroId": "10101", "level": 10}]}]
	AppState.save_formations()
	AppState.formations = []
	AppState.load_formations()
	_check(AppState.formations.size() == 1, "saved formation with invalid entry loads for inspection")
	_check(FileAccess.get_file_as_string(path + ".corrupt") == "{ not valid json", "truncated original preserved")
	DirAccess.remove_absolute(path + ".corrupt")
	var validation: Dictionary = AppState.validate_formation(AppState.formations[0])
	_check(not validation["ok"] and _has_error_code(validation, "unknown_hero_id"), "saved corrupted formation entry rejected by validation")
	AppState.formations = []
	AppState.save_formations()

func _test_valid_formation() -> void:
	var validation: Dictionary = AppState.validate_formation(_valid_formation())
	_check(validation["ok"] == true, "valid formation passes validation")
	var scenario: Dictionary = AppState.scenario_from_formation(_valid_formation())
	_check(not scenario.has("validationErrors"), "valid formation has no validationErrors")
	_check((scenario.get("allies", []) as Array).size() == 2 and (scenario.get("enemies", []) as Array).size() == 1, "valid formation builds expected units")
	if (scenario.get("allies", []) as Array).size() == 2:
		var evolved: Dictionary = scenario["allies"][1]
		_check(str(evolved.get("heroId")) == "11100", "valid evolved hero preserved")
		_check(int(evolved.get("stageIndex", -1)) == 1, "valid stageIndex preserved")
		_check(int(evolved.get("level", 0)) == 17, "valid level preserved")
		_check(is_equal_approx(float(evolved.get("gearPower", 0.0)), AppState.equipment_power([60])), "valid equipment gearPower preserved")
		_check(float(evolved.get("power", 0.0)) > 0.0, "valid unit has derived BP")

func _test_combat_model_selection() -> void:
	_check(AppState.combat_model == "LEGACY_SKILL_SIM", "default combat model is LEGACY_SKILL_SIM")
	_check(AppState.combat_model_version == "1", "default combat model version is 1")
	AppState.set_combat_model("SEQUENTIAL_BP_V1")
	_check(AppState.combat_model == "SEQUENTIAL_BP_V1", "combat model selector accepts SEQUENTIAL_BP_V1")
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(AppState.settings_path()))
	_check(parsed is Dictionary and str(parsed.get("combatModel", "")) == "SEQUENTIAL_BP_V1", "settings persist combatModel")
	_check(parsed is Dictionary and str(parsed.get("combatModelVersion", "")) == "1", "settings persist combatModelVersion")
	AppState.combat_model = "LEGACY_SKILL_SIM"
	AppState.load_settings()
	_check(AppState.combat_model == "SEQUENTIAL_BP_V2" and AppState.combat_model_version == "2", "old V1 settings load as new-battle V2 while history keeps saved version")
	AppState.set_combat_model("SEQUENTIAL_BP_V2")
	_check(AppState.combat_model == "SEQUENTIAL_BP_V2" and AppState.combat_model_version == "2", "combat model selector accepts SEQUENTIAL_BP_V2 with version 2")
	AppState.set_combat_model("NOT_A_MODEL")
	_check(AppState.combat_model == "LEGACY_SKILL_SIM", "unknown combat model falls back to LEGACY_SKILL_SIM")
	AppState.set_combat_model("SEQUENTIAL_BP_V1")
	var scenario: Dictionary = AppState.scenario_from_formation(_valid_formation())
	var strict_result: Dictionary = AppState.run_battle(scenario, 7, "STRICT", "B")
	_check(strict_result.get("status") == "UNSUPPORTED" and str(strict_result.get("combatModel", "")) == "SEQUENTIAL_BP_V1", "SEQUENTIAL_BP_V1 is refused in STRICT mode")
	var seq_result: Dictionary = AppState.run_battle(scenario, 7, "EXPERIMENTAL", "B")
	_check(seq_result.get("status") == "EXPERIMENTAL_ONLY" and str(seq_result.get("combatModel", "")) == "SEQUENTIAL_BP_V1", "run_battle runs SEQUENTIAL_BP_V1 in EXPERIMENTAL mode")
	_check(str(seq_result.get("combatModelVersion", "")) == "1", "sequential result carries combatModelVersion")
	var saw_active_pair := false
	var saw_collision := false
	for ev in seq_result.get("events", []):
		if ev is Dictionary and str(ev.get("kind", "")) == "active_pair":
			saw_active_pair = true
		if ev is Dictionary and str(ev.get("kind", "")) == "bp.collision":
			saw_collision = true
	_check(saw_active_pair and saw_collision, "sequential run emits active_pair and bp.collision events")
	var legacy_result: Dictionary = AppState.run_battle(scenario, 7, "EXPERIMENTAL", "B", "LEGACY_SKILL_SIM")
	_check(legacy_result.get("status") == "EXPERIMENTAL_ONLY", "explicit LEGACY_SKILL_SIM override runs legacy simulator")
	var legacy_has_sequential_events := false
	for ev in legacy_result.get("events", []):
		if ev is Dictionary and (str(ev.get("kind", "")) == "active_pair" or str(ev.get("kind", "")) == "bp.collision"):
			legacy_has_sequential_events = true
	_check(not legacy_has_sequential_events, "legacy simulator does not emit sequential events")
	AppState.set_combat_model("LEGACY_SKILL_SIM")

func _test_production_preserved() -> void:
	var production_after := _snapshot_protected(OS.get_user_data_dir())
	_check(JSON.stringify(production_before) == JSON.stringify(production_after), "production player files unchanged byte-for-byte after sentinel suite")

func _write_profile(path: String, text: String) -> void:
	var file := FileAccess.open(path, FileAccess.WRITE)
	file.store_string(text)
	file.close()

func _test_recovery() -> void:
	if not AppState.test_storage_owned:
		_check(false, "recovery tests require a disposable directory")
		return
	var fp := AppState.formations_path()
	var hp := AppState.history_path()
	var sp := AppState.settings_path()
	_write_profile(fp + ".corrupt", "prior backup")
	var damaged := JSON.stringify({"formations": [{"name": "Đầu"}, null, {"name": "Cuối"}]})
	var records := [{"seed": 1}, 12, {"scenario": null}, {"summary": []},
		{"finalState": {"allies": [null]}}, {"skillCounts": {"2": {}}},
		{"scenario": {"enemies": [false]}}, {"eventStats": {}}, {"seed": 2}]
	_write_profile(fp, damaged)
	_write_profile(hp, JSON.stringify({"records": records}))
	_write_profile(sp, JSON.stringify({"mode": "STRICT", "type13Model": "A", "playbackSpeed": {}}))
	AppState.storage_errors.clear()
	AppState.load_formations()
	AppState.load_history()
	AppState.load_settings()
	_check(AppState.storage_errors.size() == 9, "all damaged fields reported")
	_check(AppState.playback_speed == 1 and AppState.type13_model == "A", "repair only bad setting")
	_check(AppState.formations.size() == 2 and AppState.formations.back().name == "Cuối", "retain later formation")
	_check(AppState.history.size() == 2 and AppState.history.back().seed == 2, "retain later battle")
	_check(FileAccess.get_file_as_string(fp) == damaged, "no rewrite on read")
	var main = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	main.show_screen("formation")
	_check(main.current_screen.saved_selector.item_count == 2, "both choices reachable")
	_check(main.current_screen.status_label.text.contains("Bản gốc"), "formation recovery notice")
	main.show_screen("history")
	_check(main.current_screen.list_box.get_child(0).text.contains("Không đọc được"), "history recovery notice")
	_check(main.current_screen.list_box.find_children("*", "Button", false, false).size() == 2, "two complete history rows")
	main.current_screen._show_detail(AppState.history.back())
	_check(main.current_screen.detail_box.get_child_count() >= 4, "legacy detail opens")
	var input := _valid_formation()
	_check(AppState.save_formation(input), "new formation succeeds after recovery")
	_check(not input.has("savedAt"), "caller input unchanged")
	input.allies.clear()
	_check(AppState.formations.back().allies.size() == 2, "saved formation is a snapshot")
	_check(FileAccess.get_file_as_string(fp + ".corrupt") == "prior backup", "earlier backup retained")
	_check(FileAccess.get_file_as_string(fp + ".corrupt.1") == damaged, "second backup retained")
	AppState.load_formations()
	_check(AppState.formations.size() == 3, "valid formations survive restart")
	var entry := {"seed": 3, "summary": {"totalDamageDealt": 0.25}}
	_check(AppState.add_history(entry), "history writes after recovery")
	entry.summary.totalDamageDealt = 2.0
	_check(AppState.history.front().summary.totalDamageDealt == 0.25, "history owns its nested data")
	_check(FileAccess.get_file_as_string(hp + ".corrupt") == JSON.stringify({"records": records}), "original history retained")
	AppState.load_history()
	_check(AppState.history.size() == 3 and AppState.history[0].seed == 3, "newest record first")
	_check(AppState.save_settings() and FileAccess.file_exists(sp + ".corrupt"), "damaged settings retained")
	_check(not AppState.needs_recovery(AppState.SETTINGS_FILE), "successful save clears recovery warning")
	_write_profile(sp, JSON.stringify({"playbackSpeed": "4", "mode": "BROKEN", "type13Model": []}))
	AppState.load_settings()
	_check(AppState.playback_speed == 4 and AppState.mode == "STRICT" and AppState.type13_model == "B", "old numeric string and safe defaults")
	_check(AppState.needs_recovery(AppState.SETTINGS_FILE), "bad model or mode flagged")
	var before := _snapshot_protected(AppState.storage_dir)
	# A directory in place of the staging file forces a write failure even as root.
	for path in [hp, fp, sp]:
		_check(DirAccess.make_dir_absolute(path + ".pending") == OK, "block temporary file")
	_check(not AppState.add_history({"seed": 4}) and AppState.history.size() == 3, "failed append rolled back")
	main.current_screen._clear_history()
	main.current_screen._clear_history()
	_check(AppState.history.size() == 3 and not main.current_screen.clear_button.disabled, "failed clear keeps rows")
	main.show_screen("formation")
	main.current_screen._save_formation()
	_check(AppState.formations.size() == 3 and main.current_screen.status_label.text.contains("Không thể lưu"), "failed formation save is visible")
	main.show_screen("settings")
	main.current_screen.speed_selector.item_selected.emit(1)
	_check(main.current_screen.status_label.text.contains("không ghi được"), "failed settings save is visible")
	_check(before == _snapshot_protected(AppState.storage_dir), "all three originals unchanged")
	for path in [hp, fp, sp]:
		DirAccess.remove_absolute(path + ".pending")
	main.free()
	var many := []
	for i in AppState.MAX_HISTORY + 3:
		many.append({"seed": i})
	_write_profile(hp, JSON.stringify({"records": many}))
	AppState.load_history()
	_check(AppState.history.size() == AppState.MAX_HISTORY and AppState.history.back().seed == 49, "cap preserves newest rows")
	_check(AppState.clear_history() and AppState.history.is_empty(), "clear succeeds after storage recovers")
	_check(not FileAccess.file_exists(hp + ".corrupt.1"), "explicit clear does not make a new backup")
