# Stat formulas verified from the APK C 8.1 libgame.so ARM64 paths used by the research layer.
# Ported 1:1 from research/phase03-c81/engine/stats.mjs.
class_name StatCalculator
extends RefCounted

static func compute_stats(form: Dictionary, level: int, rebirth: int = 0, config = null) -> Dictionary:
	if level < 1:
		push_error("bad level")
		return {}
	var level1: Dictionary = form.get("level1", {})
	var growth: Dictionary = form.get("growth", {})
	var atk: float = floor(float(level1.get("atk", 0)) + float(growth.get("atk", 0)) * float(level - 1))
	var def: float = floor(float(level1.get("def", 0)) + float(growth.get("def", 0)) * float(level - 1))
	var tough: float = floor(float(level1.get("tough", 0)) + float(growth.get("tough", 0)) * float(level - 1))
	var out := {"atk": atk, "def": def, "tough": tough, "level": level, "rebirth": rebirth, "multiplier": 1.0}
	if rebirth > 0:
		var coefs = null
		if config is Dictionary:
			coefs = config.get("rebirth", {}).get("rebirthBasisCoefficient")
		if coefs == null or not (coefs is Array) or rebirth > coefs.size():
			push_error("rebirth out of config range")
			return out
		var m: float = coefs[rebirth - 1]
		out["atk"] = floor(atk * m)
		out["def"] = floor(def * m)
		out["multiplier"] = m
	return out
