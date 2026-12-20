# Local JSON persistence for BattleLab. Reading a damaged file never rewrites it.
extends RefCounted

var errors: Array = []
var _damaged := {}

func report(path: String, code: String, message: String) -> void:
	_damaged[path] = true
	errors.append({"code": code, "path": path, "message": message})

func read_object(path: String, error_code: String, array_key := "") -> Variant:
	if not FileAccess.file_exists(path):
		return null
	var parser := JSON.new()
	if parser.parse(FileAccess.get_file_as_string(path)) != OK or not parser.data is Dictionary:
		report(path, error_code, "expected a JSON object")
		return null
	if array_key != "" and not parser.data.get(array_key) is Array:
		report(path, error_code, "expected an array at " + array_key)
		return null
	_damaged.erase(path)
	return parser.data

func read_rows(path: String, key: String, error_code: String, validate := Callable()) -> Variant:
	var data = read_object(path, error_code, key)
	if data == null:
		return null
	var rows: Array = []
	for index in data[key].size():
		var row = data[key][index]
		if row is Dictionary and (not validate.is_valid() or validate.call(row)):
			rows.append(row)
		else:
			report(path, error_code, "invalid entry at %s[%d]" % [key, index])
	return rows

func needs_recovery(path: String) -> bool:
	return _damaged.has(path)

func _write_error(path: String, reason: String) -> bool:
	errors.append({"code": "write_failed", "path": path, "message": reason})
	return false

func save(path: String, data: Dictionary, preserve_damaged := true) -> bool:
	# A sibling on the same filesystem lets rename replace the old file in one step.
	var temp := path + ".pending"
	var file := FileAccess.open(temp, FileAccess.WRITE)
	if file == null:
		return _write_error(path, "cannot create temporary file")
	var encoded := JSON.stringify(data, "\t", false, true)
	var written := file.store_string(encoded)
	file.flush()
	var ok := written and file.get_error() == OK and file.get_position() == encoded.to_utf8_buffer().size()
	file.close()
	if not ok:
		DirAccess.remove_absolute(temp)
		return _write_error(path, "cannot finish temporary file")
	if preserve_damaged and _damaged.has(path) and FileAccess.file_exists(path):
		var backup := path + ".corrupt"
		var suffix := 0
		while FileAccess.file_exists(backup) or DirAccess.dir_exists_absolute(backup):
			suffix += 1
			backup = path + ".corrupt.%d" % suffix
		var original := FileAccess.get_sha256(path)
		if original.is_empty() or DirAccess.copy_absolute(path, backup) != OK or FileAccess.get_sha256(backup) != original:
			DirAccess.remove_absolute(temp)
			return _write_error(path, "cannot preserve original file")
	if DirAccess.rename_absolute(temp, path) != OK:
		DirAccess.remove_absolute(temp)
		return _write_error(path, "cannot replace save file")
	_damaged.erase(path)
	return true

static func _number(value) -> bool:
	if value is String:
		return value.is_valid_float() and is_finite(float(value))
	return (value is int or value is float) and is_finite(value)

# Check the values used directly by the history list, detail screen and replay
# controls. The simulator still validates game rules when a replay starts.
static func history_row(record: Dictionary) -> bool:
	for key in ["summary", "skillCounts", "triggeredCounts", "eventStats", "scenario", "finalState"]:
		if record.has(key) and not record[key] is Dictionary:
			return false
	if not _number(record.get("seed", 1)) or not _number(record.get("summary", {}).get("totalDamageDealt", 0)):
		return false
	for key in ["skillCounts", "triggeredCounts"]:
		for count in record.get(key, {}).values():
			if not _number(count):
				return false
	if record.has("eventStats"):
		for field in ["collisionLoss", "debtLoss", "applied", "expired", "removed"]:
			if not _number(record.eventStats.get(field)):
				return false
	var scenario: Dictionary = record.get("scenario", {})
	for key in ["maxRounds", "maxConfrontations", "maxRevivesPerUnit"]:
		if scenario.has(key) and not _number(scenario[key]):
			return false
	for state in [scenario, record.get("finalState", {})]:
		for side in ["allies", "enemies"]:
			var units = state.get(side, [])
			if not units is Array:
				return false
			for unit in units:
				if not unit is Dictionary:
					return false
				for key in ["level", "power", "initialPower"]:
					if unit.has(key) and not _number(unit[key]):
						return false
	return true
