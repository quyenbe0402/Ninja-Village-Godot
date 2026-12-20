# AppState - autoload: data, settings, saved formations and battle history.
# All storage is local (user://) for the game. Automated tests are detected and use an
# isolated temporary directory instead, so they can never touch player save files.
extends Node

const FORMATIONS_FILE := "formations.json"
const HISTORY_FILE := "history.json"
const SETTINGS_FILE := "settings.json"
const MAX_HISTORY := 50
const MAX_LEVEL := 99
const MAX_ROUNDS := 100
const MAX_UNITS_PER_SIDE := 32
const PROTECTED_FILES := ["formations.json", "history.json", "settings.json"]
const COMBAT_MODELS := ["LEGACY_SKILL_SIM", "SEQUENTIAL_BP_V1", "SEQUENTIAL_BP_V2"]
const COMBAT_MODEL_VERSION := "2"
const DEFAULT_COMBAT_MODEL := "LEGACY_SKILL_SIM"

var engine_root: EngineRoot
var description: DescriptionResolver
var mode: String = "STRICT"
var type13_model: String = "B"
var combat_model: String = "LEGACY_SKILL_SIM"
var combat_model_version: String = "1"
var playback_speed: int = 1
var formations: Array = []
var history: Array = []
var pending: Dictionary = {}

# Storage isolation (G9). Production uses "user://"; tests use a per-process temp dir.
var storage_dir: String = "user://"
var test_storage: bool = false
var test_storage_owned: bool = false
var storage_errors: Array = []

func _ready() -> void:
	_configure_storage()
	engine_root = EngineRoot.create(mode, 1)
	description = DescriptionResolver.new(engine_root.cards, engine_root.skills_db, engine_root.db, engine_root.param_map)
	load_settings()
	load_formations()
	load_history()

# ---------- storage isolation (G9) ----------

func _detect_test_invocation() -> bool:
	if OS.get_environment("NINJA_VILLAGE_TEST_STORAGE") == "1":
		return true
	for arg in OS.get_cmdline_args():
		var text := str(arg)
		if text.begins_with("--test-save-dir="):
			return true
		if text.contains("res://tests/") or text.contains("/tests/") or text.begins_with("tests/") or text.contains("\\tests\\"):
			return true
	return false

func _ensure_dir(path: String) -> String:
	var clean := path.replace("\\", "/")
	if not clean.ends_with("/"):
		clean += "/"
	if clean.begins_with("user://") or clean.begins_with("res://") or clean.begins_with("uid://"):
		DirAccess.make_dir_recursive_absolute(clean)
	else:
		DirAccess.make_dir_recursive_absolute(clean)
	return clean

func _configure_storage() -> void:
	var explicit := OS.get_environment("NINJA_VILLAGE_TEST_SAVE_DIR")
	for arg in OS.get_cmdline_args():
		var text := str(arg)
		if text.begins_with("--test-save-dir="):
			explicit = text.substr("--test-save-dir=".length())
	test_storage = _detect_test_invocation() or explicit != ""
	if test_storage:
		if explicit != "":
			storage_dir = _ensure_dir(explicit)
		else:
			var base := OS.get_temp_dir().path_join("ninja-village-test-storage")
			var unique := "%d-%d" % [OS.get_process_id(), Time.get_ticks_usec()]
			storage_dir = _ensure_dir(base.path_join(unique))
			test_storage_owned = true
	else:
		var user_override := OS.get_environment("NINJA_VILLAGE_USER_DIR")
		if user_override != "":
			storage_dir = _ensure_dir(user_override)
		else:
			storage_dir = "user://"

func storage_file_path(file_name: String) -> String:
	if storage_dir.ends_with("/"):
		return storage_dir + file_name
	return storage_dir + "/" + file_name

func formations_path() -> String:
	return storage_file_path(FORMATIONS_FILE)

func history_path() -> String:
	return storage_file_path(HISTORY_FILE)

func settings_path() -> String:
	return storage_file_path(SETTINGS_FILE)

func storage_status() -> Dictionary:
	return {
		"storageDir": storage_dir,
		"testStorage": test_storage,
		"testStorageOwned": test_storage_owned,
		"userDataDir": OS.get_user_data_dir(),
		"protectedFiles": PROTECTED_FILES.duplicate(),
		"errors": storage_errors.duplicate(true)
	}

func cleanup_test_storage() -> void:
	# Only removes the temp directory created by this test process. Never touches user://.
	if not test_storage or not test_storage_owned:
		return
	var temp_root := OS.get_temp_dir().replace("\\", "/")
	var clean := storage_dir.replace("\\", "/")
	if not clean.begins_with(temp_root) or not clean.contains("ninja-village-test-storage"):
		return
	_remove_tree(clean)
	test_storage_owned = false

func _remove_tree(path: String) -> void:
	var dir := DirAccess.open(path)
	if dir == null:
		return
	dir.list_dir_begin()
	var name := dir.get_next()
	while name != "":
		if name != "." and name != "..":
			var child := path.path_join(name)
			if dir.current_is_dir():
				_remove_tree(child)
			else:
				DirAccess.remove_absolute(child)
		name = dir.get_next()
	dir.list_dir_end()
	DirAccess.remove_absolute(path)

# ---------- settings ----------

func set_mode(new_mode: String) -> void:
	mode = new_mode
	engine_root.engine.set_mode(mode)
	save_settings()

func set_type13(model: String) -> void:
	type13_model = model
	engine_root.set_type13_model(model)
	save_settings()

func combat_model_default_version(model: String) -> String:
	return "2" if model == "SEQUENTIAL_BP_V2" else "1"

func set_combat_model(new_model: String) -> void:
	combat_model = new_model if COMBAT_MODELS.has(new_model) else DEFAULT_COMBAT_MODEL
	combat_model_version = combat_model_default_version(combat_model)
	save_settings()

func save_settings() -> void:
	var f := FileAccess.open(settings_path(), FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify({"mode": mode, "type13Model": type13_model, "combatModel": combat_model, "combatModelVersion": combat_model_version, "playbackSpeed": playback_speed}, "\t"))
	f.close()

func load_settings() -> void:
	var path := settings_path()
	if not FileAccess.file_exists(path):
		return
	var parser := JSON.new()
	if parser.parse(FileAccess.get_file_as_string(path)) != OK or not (parser.data is Dictionary):
		storage_errors.append(_storage_error("corrupted_settings", path, "settings file must contain an object"))
		return
	var parsed: Dictionary = parser.data
	mode = str(parsed.get("mode", "STRICT"))
	if mode != "STRICT" and mode != "EXPERIMENTAL":
		mode = "STRICT"
	type13_model = str(parsed.get("type13Model", "B"))
	var parsed_combat_model := str(parsed.get("combatModel", DEFAULT_COMBAT_MODEL))
	# Old settings saved the previous sequential selection as SEQUENTIAL_BP_V1; new
	# battles use the current rules version. Saved history records keep their own
	# combatModelVersion and replay under that saved version.
	if parsed_combat_model == "SEQUENTIAL_BP_V1":
		combat_model = "SEQUENTIAL_BP_V2"
		combat_model_version = "2"
	else:
		combat_model = parsed_combat_model if COMBAT_MODELS.has(parsed_combat_model) else DEFAULT_COMBAT_MODEL
		combat_model_version = str(parsed.get("combatModelVersion", combat_model_default_version(combat_model)))
	playback_speed = int(parsed.get("playbackSpeed", 1))
	engine_root.engine.set_mode(mode)
	engine_root.set_type13_model(type13_model)

# ---------- cards / equipment ----------

func root_cards() -> Array:
	return engine_root.cards.root_forms()

func card(hero_id) -> Variant:
	return engine_root.cards.form(hero_id)

func card_name(hero_id) -> String:
	var form = card(hero_id)
	if form == null:
		return str(hero_id)
	var name := str(form.get("name", "")).strip_edges()
	return name if name != "" else str(hero_id)

func card_skill_ids(form: Dictionary) -> Array:
	var out: Array = []
	for key in ["skill1", "skill2"]:
		var id := int(form.get(key, 0))
		if id > 0 and engine_root.skills_db.skill(id) != null:
			out.append(id)
	return out

func skill_text(skill_id) -> String:
	if description == null:
		return ""
	var resolved := description.resolve(skill_id, "vi")
	if resolved.get("status") != "RESOLVED":
		return "Không có mô tả"
	return str(resolved.get("text", ""))

func bond_entries(form: Dictionary) -> Array:
	return form.get("skill0", [])

func equipment_items() -> Array:
	var out: Array = []
	for key in engine_root.equipment.keys():
		var item = engine_root.equipment[key]
		if item is Dictionary:
			out.append({
				"id": int(item.get("eid", key)), "name": str(item.get("ename", "#" + str(key))),
				"attack": float(item.get("eattack", 0)), "defense": float(item.get("edefense", 0))
			})
	out.sort_custom(func(a, b): return int(a["id"]) < int(b["id"]))
	return out

# EXPERIMENTAL runtime integration policy: gearPower is the sum of eattack + edefense of
# the equipped items. The base equipment rows are VERIFIED_DATA from EquipmentInfo; the
# choice to use their sum as the single gearPower input of skill types 2/22 is INFERRED.
func equipment_power(equipment_ids) -> float:
	if not (equipment_ids is Array):
		return 0.0
	var total := 0.0
	for eid in equipment_ids:
		var parsed = _parse_int_id(eid)
		if parsed == null:
			continue
		var item = engine_root.equipment.get(str(int(parsed)))
		if item is Dictionary:
			total += float(item.get("eattack", 0)) + float(item.get("edefense", 0))
	return total

# Character identity is INFERRED from original form data. Explicit formation flags
# (true OR false) always override the derived value. See CHARACTER_VALIDATION_REPORT.md.
# Type 42 skill presence is NOT used as proof of Naruto identity (forms 15343/15346 are
# unresolved "Father&Son"/"Fire&Wind" forms with a type 42 skill and no Naruto name).
func is_naruto_form(form: Dictionary) -> bool:
	var name := str(form.get("name", "")).to_lower()
	return name.contains("naruto")

func is_commem_sasuke_form(form: Dictionary) -> bool:
	# Commemorative Susanoo Sasuke uses Susanoo 22348 (chain 15117 -> 16117 -> 17117).
	for key in ["skill1", "skill2"]:
		if int(form.get(key, 0)) == 22348:
			return true
	return engine_root.cards.root_of(form.get("heroId")) == "15117"

# ---------- validation (G11) ----------

func _validation_error(code: String, path: String, message: String, value = null) -> Dictionary:
	var out := {"code": code, "path": path, "message": message}
	if value != null:
		out["value"] = value
	return out

func _storage_error(code: String, path: String, message: String) -> Dictionary:
	return {"code": code, "path": path, "message": message}

func _parse_int_id(value) -> Variant:
	if typeof(value) == TYPE_INT:
		return int(value)
	if typeof(value) == TYPE_FLOAT:
		if not is_finite(float(value)) or float(value) != floor(float(value)):
			return null
		return int(value)
	if typeof(value) == TYPE_STRING:
		var text := str(value).strip_edges()
		if text.is_valid_int():
			return int(text)
		if text.is_valid_float():
			var number := float(text)
			if is_finite(number) and number == floor(number):
				return int(number)
	return null

func _validate_entry_identity(entry: Dictionary, path: String, errors: Array) -> void:
	if entry.has("isNaruto") and typeof(entry["isNaruto"]) != TYPE_BOOL:
		errors.append(_validation_error("invalid_identity_override", path + ".isNaruto", "isNaruto override must be a boolean", entry["isNaruto"]))
	if entry.has("isCommemSusanooSasuke") and typeof(entry["isCommemSusanooSasuke"]) != TYPE_BOOL:
		errors.append(_validation_error("invalid_identity_override", path + ".isCommemSusanooSasuke", "isCommemSusanooSasuke override must be a boolean", entry["isCommemSusanooSasuke"]))
	if entry.has("gender") and not (typeof(entry["gender"]) == TYPE_STRING and str(entry["gender"]) in ["M", "F"]):
		errors.append(_validation_error("invalid_gender_override", path + ".gender", "gender override must be 'M' or 'F'", entry["gender"]))

func _validate_level(value, path: String, errors: Array) -> void:
	var parsed = _parse_int_id(value)
	if parsed == null or int(parsed) < 1 or int(parsed) > MAX_LEVEL:
		errors.append(_validation_error("invalid_level", path, "level must be an integer between 1 and %d" % MAX_LEVEL, value))

func _validate_equipment(value, path: String, errors: Array) -> void:
	if not (value is Array):
		errors.append(_validation_error("invalid_equipment_list", path, "equipment must be an array", value))
		return
	for i in (value as Array).size():
		var parsed = _parse_int_id(value[i])
		if parsed == null or int(parsed) <= 0:
			errors.append(_validation_error("invalid_equipment_reference", "%s[%d]" % [path, i], "equipment id must be a positive integer", value[i]))
			continue
		if engine_root.equipment.get(str(int(parsed))) == null:
			errors.append(_validation_error("invalid_equipment_reference", "%s[%d]" % [path, i], "unknown equipment id", value[i]))

func validate_formation(formation) -> Dictionary:
	var errors: Array = []
	if not (formation is Dictionary):
		return {"ok": false, "errors": [_validation_error("corrupted_formation", "$", "formation must be an object")]}
	var data: Dictionary = formation
	if data.has("maxRounds"):
		var rounds = _parse_int_id(data["maxRounds"])
		if rounds == null or int(rounds) < 1 or int(rounds) > MAX_ROUNDS:
			errors.append(_validation_error("invalid_max_rounds", "$.maxRounds", "maxRounds must be an integer between 1 and %d" % MAX_ROUNDS, data["maxRounds"]))
	var seen_instances: Dictionary = {}
	for side in ["allies", "enemies"]:
		if not data.has(side) or data[side] == null:
			errors.append(_validation_error("missing_side", "$." + side, "formation is missing side '%s'" % side))
			continue
		if not (data[side] is Array):
			errors.append(_validation_error("invalid_side", "$." + side, "side '%s' must be an array" % side, data[side]))
			continue
		var side_array: Array = data[side]
		if side_array.size() > MAX_UNITS_PER_SIDE:
			errors.append(_validation_error("too_many_units", "$." + side, "side '%s' has more than %d units" % [side, MAX_UNITS_PER_SIDE]))
		if side_array.is_empty():
			errors.append(_validation_error("empty_side", "$." + side, "side '%s' must have at least one unit" % side))
		for index in side_array.size():
			var path := "$.%s[%d]" % [side, index]
			var entry = side_array[index]
			if not (entry is Dictionary):
				errors.append(_validation_error("corrupted_formation_entry", path, "unit entry must be an object", entry))
				continue
			var hero_value = entry.get("heroId")
			if hero_value == null or str(hero_value).strip_edges() == "":
				errors.append(_validation_error("missing_hero_id", path + ".heroId", "heroId is required", hero_value))
			else:
				var hero_id := str(hero_value).strip_edges()
				var form = card(hero_id)
				if form == null:
					errors.append(_validation_error("unknown_hero_id", path + ".heroId", "unknown hero id '%s'" % hero_id, hero_value))
				else:
					var root := engine_root.cards.root_of(hero_id)
					if entry.has("rootHeroId"):
						var root_value = entry["rootHeroId"]
						var root_text := "" if root_value == null else str(root_value).strip_edges()
						if root_text == "" or card(root_text) == null or root != root_text:
							errors.append(_validation_error("invalid_evolution_reference", path + ".rootHeroId", "rootHeroId does not match the evolution root '%s' of hero %s" % [root, hero_id], root_value))
					if entry.has("stageIndex"):
						var stage = _parse_int_id(entry["stageIndex"])
						var chain: Array = engine_root.cards.evolution_chain(root)
						if stage == null or int(stage) < 0 or int(stage) >= chain.size() or str(chain[int(stage)]) != hero_id:
							errors.append(_validation_error("invalid_evolution_reference", path + ".stageIndex", "stageIndex does not select hero %s in the evolution chain of root %s" % [hero_id, root], entry["stageIndex"]))
			if not entry.has("level"):
				errors.append(_validation_error("invalid_level", path + ".level", "level is required"))
			else:
				_validate_level(entry["level"], path + ".level", errors)
			if entry.has("equipment"):
				_validate_equipment(entry["equipment"], path + ".equipment", errors)
			_validate_entry_identity(entry, path, errors)
			if entry.has("instanceId"):
				var instance_text := str(entry["instanceId"]).strip_edges()
				if instance_text == "":
					errors.append(_validation_error("invalid_instance_id", path + ".instanceId", "instanceId must not be empty", entry["instanceId"]))
				elif seen_instances.has(instance_text):
					errors.append(_validation_error("duplicate_instance_id", path + ".instanceId", "duplicate instanceId '%s'" % instance_text, entry["instanceId"]))
				else:
					seen_instances[instance_text] = true
	return {"ok": errors.is_empty(), "errors": errors}

func validate_scenario(scenario) -> Dictionary:
	if not (scenario is Dictionary):
		return {"ok": false, "errors": [_validation_error("corrupted_scenario", "$", "scenario must be an object")]}
	var data: Dictionary = scenario
	if data.get("validationErrors") is Array and not (data["validationErrors"] as Array).is_empty():
		return {"ok": false, "errors": (data["validationErrors"] as Array).duplicate(true)}
	var errors: Array = []
	var seen_instances: Dictionary = {}
	for side in ["allies", "enemies"]:
		var units = data.get(side)
		if not (units is Array) or (units as Array).is_empty():
			errors.append(_validation_error("empty_side", "$." + side, "scenario side '%s' must have at least one unit" % side))
			continue
		for index in (units as Array).size():
			var path := "$.%s[%d]" % [side, index]
			var unit = units[index]
			if not (unit is Dictionary):
				errors.append(_validation_error("corrupted_scenario_entry", path, "unit must be an object", unit))
				continue
			var hero_value = unit.get("heroId")
			if hero_value == null or str(hero_value).strip_edges() == "":
				errors.append(_validation_error("missing_hero_id", path + ".heroId", "heroId is required", hero_value))
			elif card(str(hero_value).strip_edges()) == null:
				errors.append(_validation_error("unknown_hero_id", path + ".heroId", "unknown hero id '%s'" % str(hero_value), hero_value))
			if unit.has("level"):
				_validate_level(unit["level"], path + ".level", errors)
			if unit.has("equipment"):
				_validate_equipment(unit["equipment"], path + ".equipment", errors)
			if unit.has("instanceId"):
				var instance_text := str(unit["instanceId"]).strip_edges()
				if instance_text == "":
					errors.append(_validation_error("invalid_instance_id", path + ".instanceId", "instanceId must not be empty", unit["instanceId"]))
				elif seen_instances.has(instance_text):
					errors.append(_validation_error("duplicate_instance_id", path + ".instanceId", "duplicate instanceId '%s'" % instance_text, unit["instanceId"]))
				else:
					seen_instances[instance_text] = true
	return {"ok": errors.is_empty(), "errors": errors}

# ---------- formation -> scenario ----------

func scenario_from_formation(formation) -> Dictionary:
	var validation := validate_formation(formation)
	if not validation["ok"]:
		var safe_rounds := 10
		if formation is Dictionary and formation.get("maxRounds") != null:
			var parsed_rounds = _parse_int_id(formation["maxRounds"])
			if parsed_rounds != null:
				safe_rounds = clampi(int(parsed_rounds), 1, MAX_ROUNDS)
		return {"status": "INVALID_FORMATION", "allies": [], "enemies": [], "maxRounds": safe_rounds, "validationErrors": validation["errors"]}
	var allies: Array = []
	var enemies: Array = []
	for entry in formation.get("allies", []):
		var unit := _unit_from_entry(entry, "allies")
		if not unit.is_empty():
			allies.append(unit)
	for entry in formation.get("enemies", []):
		var unit := _unit_from_entry(entry, "enemies")
		if not unit.is_empty():
			enemies.append(unit)
	return {"allies": allies, "enemies": enemies, "maxRounds": int(_parse_int_id(formation.get("maxRounds", 10)))}

func _unit_from_entry(entry: Dictionary, side: String) -> Dictionary:
	var hero_id := str(entry.get("heroId", "")).strip_edges()
	var form = card(hero_id)
	if form == null:
		return {}
	var level := int(_parse_int_id(entry.get("level", 1)))
	var stats: Dictionary = StatCalculator.compute_stats(form, level, 0, engine_root.db.get("config", {}))
	# Battle BP is not recovered for C 8.1. This test BP uses the verified level ATK value
	# and is marked EXPERIMENTAL in every report.
	var power := maxf(1.0, float(stats.get("atk", 100)))
	# No fabricated fallback skills: a card without direct skill references stays skill-less.
	var skills := card_skill_ids(form)
	var equipment_ids: Array = []
	if entry.get("equipment") is Array:
		for eid in entry["equipment"]:
			equipment_ids.append(int(_parse_int_id(eid)))
	var gear_power := equipment_power(equipment_ids)
	var instance_id := str(entry.get("instanceId", "%s_%s" % [side, hero_id]))
	var root := engine_root.cards.root_of(hero_id)
	if entry.has("rootHeroId"):
		root = str(entry["rootHeroId"])
	var unit := {
		"instanceId": instance_id,
		"heroId": hero_id, "rootId": root,
		"id": instance_id,
		"name": card_name(hero_id), "power": power, "initialPower": power,
		"skills": skills, "gearPower": gear_power, "level": level,
		"equipment": equipment_ids
	}
	if entry.has("stageIndex"):
		unit["stageIndex"] = int(_parse_int_id(entry["stageIndex"]))
	var gender_value := int(form.get("gender", -1))
	if gender_value == 1:
		unit["gender"] = "M"
	elif gender_value == 0:
		unit["gender"] = "F"
	unit["isNaruto"] = is_naruto_form(form)
	unit["isCommemSusanooSasuke"] = is_commem_sasuke_form(form)
	# Explicit overrides win, including explicit false (G10).
	if entry.has("gender"):
		unit["gender"] = str(entry["gender"])
	if entry.has("isNaruto"):
		unit["isNaruto"] = bool(entry["isNaruto"])
	if entry.has("isCommemSusanooSasuke"):
		unit["isCommemSusanooSasuke"] = bool(entry["isCommemSusanooSasuke"])
	return unit

func run_battle(scenario: Dictionary, seed_value: int, battle_mode: String, model: String, combat_model_override: String = "", combat_model_version_override: String = "") -> Dictionary:
	# Validate before touching RNG, event log or battle state (G11).
	var validation := validate_scenario(scenario)
	if not validation["ok"]:
		return {"status": "INVALID_FORMATION", "mode": battle_mode, "reason": "invalid formation", "errors": validation["errors"]}
	var effective_model := combat_model_override if combat_model_override != "" else combat_model
	if not COMBAT_MODELS.has(effective_model):
		effective_model = DEFAULT_COMBAT_MODEL
	# Replay dispatch: an explicit saved combatModelVersion selects the rules version.
	var effective_version := ""
	if combat_model_version_override != "":
		effective_version = combat_model_version_override
	elif combat_model_override != "":
		effective_version = combat_model_default_version(effective_model)
	else:
		effective_version = combat_model_version
	engine_root.reset(seed_value)
	engine_root.set_type13_model(model)
	engine_root.engine.set_mode(battle_mode)
	var sim = engine_root.make_battle_simulator(int(scenario.get("maxRounds", 10)), 4, effective_model, int(scenario.get("maxConfrontations", 100)), int(scenario.get("maxRevivesPerUnit", 1)), effective_version)
	return sim.run(scenario)

# ---------- saved formations / history ----------

func save_formation(formation: Dictionary) -> void:
	formation["savedAt"] = Time.get_datetime_string_from_system()
	formations.append(formation)
	save_formations()

func save_formations() -> void:
	var path := formations_path()
	var f := FileAccess.open(path, FileAccess.WRITE)
	if f == null:
		storage_errors.append(_storage_error("write_failed", path, "cannot write formations file"))
		return
	f.store_string(JSON.stringify({"schema": "ninja-village/phase03/formations/v1", "formations": formations}, "\t"))
	f.close()

func load_formations() -> void:
	var path := formations_path()
	if not FileAccess.file_exists(path):
		return
	var text := FileAccess.get_file_as_string(path)
	var parser := JSON.new()
	if parser.parse(text) != OK or not (parser.data is Dictionary) or not (parser.data.get("formations") is Array):
		storage_errors.append(_storage_error("corrupted_saved_formations", path, "saved formations file must contain a formations array"))
		return
	formations = parser.data["formations"]

func add_history(record: Dictionary) -> void:
	history.push_front(record)
	while history.size() > MAX_HISTORY:
		history.pop_back()
	var path := history_path()
	var f := FileAccess.open(path, FileAccess.WRITE)
	if f == null:
		storage_errors.append(_storage_error("write_failed", path, "cannot write history file"))
		return
	f.store_string(JSON.stringify({"schema": "ninja-village/phase03/history/v1", "records": history}, "\t"))
	f.close()

func load_history() -> void:
	var path := history_path()
	if not FileAccess.file_exists(path):
		return
	var parser := JSON.new()
	if parser.parse(FileAccess.get_file_as_string(path)) == OK and parser.data is Dictionary and parser.data.get("records") is Array:
		history = parser.data["records"]
	else:
		storage_errors.append(_storage_error("corrupted_history", path, "history file must contain a records array"))

func clear_history() -> void:
	history = []
	var path := history_path()
	var f := FileAccess.open(path, FileAccess.WRITE)
	if f != null:
		f.store_string(JSON.stringify({"schema": "ninja-village/phase03/history/v1", "records": []}, "\t"))
		f.close()
