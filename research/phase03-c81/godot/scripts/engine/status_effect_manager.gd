# StatusEffectManager (buffs). Status names, durations and stacking are an EXPERIMENTAL
# remake policy. Exact client/server buff fields are UNKNOWN in the examined C 8.1 client.
class_name StatusEffectManager
extends RefCounted

var log_ref: BattleEventLog

func _init(log = null) -> void:
	log_ref = log

func apply(unit: Dictionary, status: String, source_skill_id = null, duration = null, meta: Dictionary = {}) -> Dictionary:
	if not unit.has("statuses") or typeof(unit["statuses"]) != TYPE_DICTIONARY:
		unit["statuses"] = {}
	var statuses: Dictionary = unit["statuses"]
	var prev = statuses.get(status)
	var entry: Dictionary
	if status == "poison":
		entry = (prev.duplicate(true) if prev is Dictionary else {})
		entry["sourceSkillId"] = source_skill_id
		entry["count"] = int(prev.get("count", 0) if prev is Dictionary else 0) + 1
	else:
		entry = {"sourceSkillId": source_skill_id, "duration": duration}
		for key in meta.keys():
			entry[key] = meta[key]
	statuses[status] = entry
	_record({
		"kind": "buff.apply", "unit": _unit_ref(unit), "skillId": source_skill_id, "status": status,
		"sourceSkillId": source_skill_id, "duration": entry.get("duration"), "before": prev if prev != null else null,
		"after": entry.duplicate(true)
	})
	return entry

func remove(unit: Dictionary, status: String, source_skill_id = null, reason: String = "removed") -> Variant:
	if not unit.has("statuses") or typeof(unit["statuses"]) != TYPE_DICTIONARY:
		unit["statuses"] = {}
	var statuses: Dictionary = unit["statuses"]
	var prev = statuses.get(status)
	statuses.erase(status)
	_record({
		"kind": "buff.remove", "unit": _unit_ref(unit), "skillId": source_skill_id, "status": status,
		"sourceSkillId": source_skill_id, "reason": reason, "before": prev if prev != null else null, "after": null
	})
	return prev

func has(unit: Dictionary, status: String) -> bool:
	var statuses = unit.get("statuses")
	if not (statuses is Dictionary):
		return false
	return statuses.get(status) != null

func get_status(unit: Dictionary, status: String) -> Variant:
	var statuses = unit.get("statuses")
	if not (statuses is Dictionary):
		return null
	return statuses.get(status)

func tick(unit: Dictionary) -> Array:
	var statuses = unit.get("statuses")
	if not (statuses is Dictionary):
		return []
	var expired: Array = []
	for status in statuses.keys():
		var entry = statuses[status]
		if not (entry is Dictionary):
			continue
		var duration = entry.get("duration")
		if typeof(duration) != TYPE_FLOAT and typeof(duration) != TYPE_INT:
			continue
		var before: Dictionary = entry.duplicate(true)
		entry["duration"] = float(duration) - 1.0
		var will_expire: bool = float(entry["duration"]) <= 0.0
		_record({
			"kind": "buff.tick", "unit": _unit_ref(unit), "status": status,
			"sourceSkillId": before.get("sourceSkillId"), "before": before,
			"after": entry.duplicate(true), "expired": will_expire
		})
		if will_expire:
			expired.append(status)
			statuses.erase(status)
			_record({
				"kind": "buff.expire", "unit": _unit_ref(unit), "status": status,
				"sourceSkillId": before.get("sourceSkillId"), "before": before, "after": null
			})
	return expired

func _unit_ref(unit: Dictionary) -> Variant:
	if unit.get("instanceId") != null:
		return unit["instanceId"]
	return unit.get("id")

func _record(event: Dictionary) -> void:
	if log_ref != null:
		log_ref.record(event)
