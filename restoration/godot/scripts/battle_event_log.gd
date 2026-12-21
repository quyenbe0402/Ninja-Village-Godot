# BattleEventLog - immutable, ordered battle events. Each record stores a deep copy.
class_name BattleEventLog
extends RefCounted

var events: Array

func _init(initial: Array = []) -> void:
	events = initial.duplicate(true)

func record(event: Dictionary) -> Dictionary:
	var e: Dictionary = event.duplicate(true)
	e["seq"] = events.size() + 1
	events.append(e)
	return e

func size() -> int:
	return events.size()

func slice(from_index: int) -> Array:
	return events.slice(from_index)

func to_array() -> Array:
	return events.duplicate(true)
