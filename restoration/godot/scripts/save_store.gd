# Local JSON persistence for caller-supplied paths. Reading a damaged file never rewrites it.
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
