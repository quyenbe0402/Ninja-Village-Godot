# AppState - autoload: data, settings, saved formations and battle history.
# All storage is local (user://). No network calls are made anywhere in this project.
extends Node

const FORMATIONS_PATH := "user://formations.json"
const HISTORY_PATH := "user://history.json"
const SETTINGS_PATH := "user://settings.json"
const MAX_HISTORY := 50

var engine_root: EngineRoot
var description: DescriptionResolver
var mode: String = "STRICT"
var type13_model: String = "B"
var playback_speed: int = 1
var formations: Array = []
var history: Array = []
var pending: Dictionary = {}

func _ready() -> void:
	engine_root = EngineRoot.create(mode, 1)
	description = DescriptionResolver.new(engine_root.cards, engine_root.skills_db, engine_root.db, engine_root.param_map)
	load_settings()
	load_formations()
	load_history()

func set_mode(new_mode: String) -> void:
	mode = new_mode
	engine_root.engine.set_mode(mode)
	save_settings()

func set_type13(model: String) -> void:
	type13_model = model
	engine_root.set_type13_model(model)
	save_settings()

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
		if typeof(eid) not in [TYPE_INT, TYPE_FLOAT] and typeof(eid) != TYPE_STRING:
			continue
		var item = engine_root.equipment.get(str(int(eid)))
		if item is Dictionary:
			total += float(item.get("eattack", 0)) + float(item.get("edefense", 0))
	return total

# Character identity is derived from original form data (name / skill references) and is
# marked INFERRED. Explicit formation flags can override it.
func is_naruto_form(form: Dictionary) -> bool:
	var name := str(form.get("name", "")).to_lower()
	if name.contains("naruto"):
		return true
	for key in ["skill1", "skill2"]:
		var skill = engine_root.skills_db.skill(int(form.get(key, 0)))
		if skill != null and int(skill.get("type", -1)) == 42:
			return true
	return false

func is_commem_sasuke_form(form: Dictionary) -> bool:
	# Commemorative Susanoo Sasuke uses Susanoo 22348 (chain 15117 -> 16117 -> 17117).
	for key in ["skill1", "skill2"]:
		if int(form.get(key, 0)) == 22348:
			return true
	return engine_root.cards.root_of(form.get("heroId")) == "15117"

func scenario_from_formation(formation: Dictionary) -> Dictionary:
	var allies: Array = []
	var enemies: Array = []
	for entry in formation.get("allies", []):
		allies.append(_unit_from_entry(entry, "allies"))
	for entry in formation.get("enemies", []):
		enemies.append(_unit_from_entry(entry, "enemies"))
	return {"allies": allies, "enemies": enemies, "maxRounds": int(formation.get("maxRounds", 10))}

func _unit_from_entry(entry: Dictionary, side: String) -> Dictionary:
	var hero_id := str(entry.get("heroId", ""))
	var form = card(hero_id)
	var level := int(entry.get("level", 1))
	var power := 100.0
	var stats := {}
	if form != null:
		stats = StatCalculator.compute_stats(form, level, 0, engine_root.db.get("config", {}))
		# Battle BP is not recovered for C 8.1. This test BP uses the verified level ATK value
		# and is marked EXPERIMENTAL in every report.
		power = maxf(1.0, float(stats.get("atk", 100)))
	# No fabricated fallback skills: a card without direct skill references stays skill-less.
	var skills := card_skill_ids(form) if form != null else []
	var gear_power := float(entry.get("gearPower", 0.0))
	if entry.get("equipment") is Array and not (entry["equipment"] as Array).is_empty():
		gear_power = equipment_power(entry["equipment"])
	var unit := {
		"instanceId": str(entry.get("instanceId", "%s_%s" % [side, hero_id])),
		"heroId": hero_id, "rootId": str(entry.get("rootHeroId", engine_root.cards.root_of(hero_id) if form != null else hero_id)),
		"id": str(entry.get("instanceId", hero_id)),
		"name": card_name(hero_id), "power": power, "initialPower": power,
		"skills": skills, "gearPower": gear_power, "level": level,
		"equipment": (entry.get("equipment", []) as Array).duplicate()
	}
	if form != null:
		var gender_value := int(form.get("gender", -1))
		if gender_value == 1:
			unit["gender"] = "M"
		elif gender_value == 0:
			unit["gender"] = "F"
		unit["isNaruto"] = is_naruto_form(form)
		unit["isCommemSusanooSasuke"] = is_commem_sasuke_form(form)
	if entry.get("gender") != null:
		unit["gender"] = str(entry["gender"])
	if entry.get("isNaruto") == true:
		unit["isNaruto"] = true
	if entry.get("isCommemSusanooSasuke") == true:
		unit["isCommemSusanooSasuke"] = true
	return unit

func run_battle(scenario: Dictionary, seed_value: int, battle_mode: String, model: String) -> Dictionary:
	engine_root.reset(seed_value)
	engine_root.set_type13_model(model)
	engine_root.engine.set_mode(battle_mode)
	var sim := engine_root.make_simulator(int(scenario.get("maxRounds", 10)), 4)
	return sim.run(scenario)

func save_formation(formation: Dictionary) -> void:
	formation["savedAt"] = Time.get_datetime_string_from_system()
	formations.append(formation)
	save_formations()

func save_formations() -> void:
	var f := FileAccess.open(FORMATIONS_PATH, FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify({"schema": "ninja-village/phase03/formations/v1", "formations": formations}, "\t"))
	f.close()

func load_formations() -> void:
	if not FileAccess.file_exists(FORMATIONS_PATH):
		return
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(FORMATIONS_PATH))
	if parsed is Dictionary and parsed.get("formations") is Array:
		formations = parsed["formations"]

func add_history(record: Dictionary) -> void:
	history.push_front(record)
	while history.size() > MAX_HISTORY:
		history.pop_back()
	var f := FileAccess.open(HISTORY_PATH, FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify({"schema": "ninja-village/phase03/history/v1", "records": history}, "\t"))
	f.close()

func load_history() -> void:
	if not FileAccess.file_exists(HISTORY_PATH):
		return
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(HISTORY_PATH))
	if parsed is Dictionary and parsed.get("records") is Array:
		history = parsed["records"]

func clear_history() -> void:
	history = []
	var f := FileAccess.open(HISTORY_PATH, FileAccess.WRITE)
	if f != null:
		f.store_string(JSON.stringify({"schema": "ninja-village/phase03/history/v1", "records": []}, "\t"))
		f.close()

func save_settings() -> void:
	var f := FileAccess.open(SETTINGS_PATH, FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify({"mode": mode, "type13Model": type13_model, "playbackSpeed": playback_speed}, "\t"))
	f.close()

func load_settings() -> void:
	if not FileAccess.file_exists(SETTINGS_PATH):
		return
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(SETTINGS_PATH))
	if not (parsed is Dictionary):
		return
	mode = str(parsed.get("mode", "STRICT"))
	if mode != "STRICT" and mode != "EXPERIMENTAL":
		mode = "STRICT"
	type13_model = str(parsed.get("type13Model", "B"))
	playback_speed = int(parsed.get("playbackSpeed", 1))
	engine_root.engine.set_mode(mode)
	engine_root.set_type13_model(type13_model)
