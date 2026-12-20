# SkillDatabase - canonical skill records and the direct-collection index.
class_name SkillDatabase
extends RefCounted

var db: Dictionary
var skills: Dictionary = {}
var param_map: Dictionary
var direct_skill_ids: Array = []
var direct_types: Array = []

func _init(database: Dictionary, parameters: Dictionary) -> void:
	db = database
	param_map = parameters
	var raw_skills: Dictionary = db.get("skills", {})
	for id in raw_skills.keys():
		skills[str(int(id))] = raw_skills[id]
	var ids: Array = []
	for id in skills.keys():
		var s: Dictionary = skills[id]
		if s.get("inDirectCollection") == true:
			ids.append(int(id))
	ids.sort()
	direct_skill_ids = ids
	var types: Dictionary = {}
	for id in direct_skill_ids:
		types[int(skills[str(id)]["type"])] = true
	var type_list: Array = types.keys()
	type_list.sort()
	direct_types = type_list

func skill(id) -> Variant:
	if id == null:
		return null
	return skills.get(str(int(id)) if typeof(id) in [TYPE_FLOAT, TYPE_INT] else str(id))

func all_direct_skills() -> Array:
	var out: Array = []
	for id in direct_skill_ids:
		out.append(skills[str(id)])
	return out

func skills_of_type(skill_type: int) -> Array:
	return all_direct_skills().filter(func(s): return int(s["type"]) == skill_type)

func description_template(skill_type: int, lang: String) -> String:
	var desc: Dictionary = db.get("skill_desc", {})
	var key := "vn" if lang == "vi" else lang
	var table = desc.get(key) if desc.get(key) != null else desc.get("en", [])
	if skill_type >= 0 and skill_type < table.size():
		var t = table[skill_type]
		return t if typeof(t) == TYPE_STRING else ""
	return ""
