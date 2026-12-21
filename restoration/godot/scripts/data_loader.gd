# Extracted from EngineRoot. The caller selects a single source and version.
extends RefCounted

static func load_json(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		push_error("missing data file: " + path)
		return {}
	var text := FileAccess.get_file_as_string(path)
	var parsed = JSON.parse_string(text)
	if not (parsed is Dictionary):
		push_error("invalid JSON: " + path)
		return {}
	return parsed

static func equipment_by_id(equipment: Dictionary, item_id) -> Variant:
	if item_id is float and (not is_finite(item_id) or item_id != floor(item_id)):
		return null
	var key := str(int(item_id)) if item_id is float else str(item_id)
	return equipment.get(key)

static func parse_int_id(value) -> Variant:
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
