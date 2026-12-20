# BattleUnit - typed view of one battle participant for the UI and formation screens.
# The simulator kernel keeps plain dictionaries so it stays byte-comparable with the
# JavaScript reference engine; this class converts between the two representations.
class_name BattleUnit
extends RefCounted

var instance_id: String
var hero_id: String
var root_id: String
var side: String
var power: float
var initial_power: float
var alive: bool
var skill_ids: Array = []
var gear_power: float = 0.0
var is_naruto: bool = false
var is_commem_sasuke: bool = false
var level: int = 1
var rebirth: int = 0
var display_name: String = ""

static func from_spec(spec: Dictionary, p_side: String, fallback_id: String) -> BattleUnit:
	var u := BattleUnit.new()
	u.side = p_side
	u.instance_id = str(spec.get("instanceId", fallback_id))
	u.hero_id = str(spec.get("heroId", spec.get("id", fallback_id)))
	u.root_id = str(spec.get("rootId", u.hero_id))
	u.power = float(spec.get("power", 0))
	u.initial_power = float(spec.get("initialPower", u.power))
	u.alive = spec.get("alive", u.power > 0.0) and u.power > 0.0
	u.skill_ids = spec.get("skills", []).duplicate()
	u.gear_power = float(spec.get("gearPower", 0))
	u.is_naruto = spec.get("isNaruto", false) == true
	u.is_commem_sasuke = spec.get("isCommemSusanooSasuke", false) == true
	u.level = int(spec.get("level", 1))
	u.rebirth = int(spec.get("rebirth", 0))
	u.display_name = str(spec.get("name", ""))
	return u

func to_spec() -> Dictionary:
	var spec := {
		"instanceId": instance_id, "heroId": hero_id, "rootId": root_id, "id": instance_id,
		"power": power, "initialPower": initial_power, "alive": alive, "skills": skill_ids.duplicate(),
		"gearPower": gear_power, "level": level, "rebirth": rebirth
	}
	if is_naruto:
		spec["isNaruto"] = true
	if is_commem_sasuke:
		spec["isCommemSusanooSasuke"] = true
	if display_name != "":
		spec["name"] = display_name
	return spec

static func from_state(unit: Dictionary) -> BattleUnit:
	var u := BattleUnit.new()
	u.instance_id = str(unit.get("instanceId", ""))
	u.hero_id = str(unit.get("heroId", ""))
	u.root_id = str(unit.get("rootId", ""))
	u.side = str(unit.get("side", ""))
	u.power = float(unit.get("power", 0))
	u.initial_power = float(unit.get("initialPower", u.power))
	u.alive = unit.get("alive", false) == true and u.power > 0.0
	u.skill_ids = (unit.get("skills", []) as Array).duplicate()
	u.gear_power = float(unit.get("gearPower", 0))
	u.is_naruto = unit.get("isNaruto", false) == true
	u.is_commem_sasuke = unit.get("isCommemSusanooSasuke", false) == true
	return u

func status_names() -> Array:
	return []

func power_text() -> String:
	return "%d" % int(round(power))
