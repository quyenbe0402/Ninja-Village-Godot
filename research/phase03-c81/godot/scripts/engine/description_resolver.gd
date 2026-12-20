# DescriptionResolver - display text for a skill. Display mapping is verified from the client
# screen path; battle formulas are not verified here.
class_name DescriptionResolver
extends RefCounted

var cards: CardDatabase
var skills_db: SkillDatabase
var db: Dictionary
var param_map: Dictionary

func _init(p_cards: CardDatabase, p_skills: SkillDatabase, p_db: Dictionary, p_params: Dictionary) -> void:
	cards = p_cards
	skills_db = p_skills
	db = p_db
	param_map = p_params

func resolve(skill_id, lang: String = "vi") -> Dictionary:
	var skill: Dictionary = skills_db.skill(skill_id)
	if skill == null:
		return {"skillId": int(skill_id), "status": "MISSING_SKILL", "text": null, "missing": ["skill"]}
	var key := "vn" if lang == "vi" else lang
	var template := skills_db.description_template(int(skill["type"]), lang)
	if template == "":
		return {"skillId": int(skill_id), "type": int(skill["type"]), "status": "MISSING_TEMPLATE", "text": null, "missing": ["template"]}
	var mapping: Dictionary = param_map.get("types", {}).get(str(int(skill["type"])), {})
	var args: Array = mapping.get("display_args", [])
	var raw_values: Array = []
	for a in args:
		raw_values.append(skill.get(a))
	var shown: Array = []
	for v in raw_values:
		if typeof(v) in [TYPE_FLOAT, TYPE_INT]:
			shown.append(floor(float(v)))
		else:
			shown.append(v)
	var text: String = template
	var missing: Array = []
	var regex := RegEx.new()
	regex.compile("\\{@(\\d+)[^}]*\\}")
	var matches := regex.search_all(text)
	# Replace from the end so earlier offsets stay valid.
	for i in range(matches.size() - 1, -1, -1):
		var m := matches[i]
		var n := int(m.get_string(1))
		var idx := n - 1
		var replacement := m.get_string(0)
		if idx < 0 or idx >= shown.size():
			missing.append(n)
		else:
			replacement = str(shown[idx]) if typeof(shown[idx]) != TYPE_FLOAT else str(int(shown[idx]))
		text = text.substr(0, m.get_start()) + replacement + text.substr(m.get_end())
	return {
		"skillId": int(skill_id), "type": int(skill["type"]), "name": skill.get("name"), "lang": lang,
		"status": "RESOLVED", "text": text, "template": template, "args": args,
		"rawValues": raw_values, "shownValues": shown, "missing": missing
	}
