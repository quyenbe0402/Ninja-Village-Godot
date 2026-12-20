# CardDatabase - card forms, evolution chains and root cards from SKILL_DATABASE_C81.json.
# Original values are kept as data (no fabricated parameters).
class_name CardDatabase
extends RefCounted

var db: Dictionary
var forms: Dictionary = {}        # String(heroId) -> form Dictionary
var form_list: Array = []

func _init(database: Dictionary) -> void:
	db = database
	form_list = db.get("forms", [])
	for f in form_list:
		forms[_key(f.get("heroId"))] = f

static func _key(value) -> String:
	return str(int(value)) if value != null and typeof(value) in [TYPE_FLOAT, TYPE_INT] else str(value)

func form(id) -> Variant:
	if id == null:
		return null
	return forms.get(_key(id))

func all_forms() -> Array:
	return form_list

func root_forms() -> Array:
	return form_list.filter(func(f): return f.get("root") == true)

func evolution_chain(id) -> Array:
	var chain: Array = [_key(id)]
	var seen: Dictionary = {_key(id): true}
	var cur = form(id)
	while cur != null and float(cur.get("updateId", 0)) > 0.0:
		var next_id: String = _key(cur.get("updateId"))
		if seen.has(next_id):
			push_error("evolution cycle at " + next_id)
			break
		chain.append(next_id)
		seen[next_id] = true
		cur = form(next_id)
	return chain

func evolution_steps() -> Array:
	return db.get("evolutionSteps", [])

func root_of(id) -> String:
	var cur = form(id)
	if cur == null:
		return _key(id)
	var seen: Dictionary = {}
	while cur != null:
		var pid = cur.get("pid")
		var parent_key := ""
		if typeof(pid) in [TYPE_INT, TYPE_FLOAT]:
			parent_key = str(int(pid))
		elif pid != null:
			var text := str(pid).strip_edges()
			if text.is_valid_int():
				parent_key = str(int(text))
		if parent_key == "" or parent_key == "0" or seen.has(parent_key):
			break
		seen[parent_key] = true
		var parent = form(parent_key)
		if parent == null:
			break
		cur = parent
	return _key(cur.get("heroId")) if cur != null else _key(id)

func root_evolution_chain(id) -> Array:
	return evolution_chain(root_of(id))

func upgrade_candidates(form_id) -> Array:
	var f = form(form_id)
	if f == null:
		return []
	var out: Array = []
	for pair in f.get("updatedSkills", []):
		out.append({"skillId": int(pair[0]), "weight": float(pair[1])})
	return out

func bond_entries(form_id) -> Array:
	var f = form(form_id)
	if f == null:
		return []
	return f.get("skill0", [])

func counts() -> Dictionary:
	return db.get("counts", {})

# Display-only validation. The simulator does not rely on it, but the UI shows the result.
func summary() -> Dictionary:
	var roots := root_forms().size()
	var steps := evolution_steps().size()
	return {
		"forms": form_list.size(),
		"roots": roots,
		"evolutionSteps": steps,
		"formsWithData": forms.size()
	}
