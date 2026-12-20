# DeterministicRNG - offline remake policy.
# This is NOT a recovered C 8.1 RNG. It is an LCG with the same constants as the
# JavaScript reference engine, so both implementations draw identical numbers.
class_name DeterministicRNG
extends RefCounted

const UINT32 = 4294967296

var seed_value: int
var state: int
var scripted
var draws: Array = []

func _init(p_seed: int = 1, p_script = null) -> void:
	seed_value = p_seed & 0xFFFFFFFF
	state = seed_value
	scripted = p_script
	draws = []

func next_uint32() -> int:
	state = (1664525 * state + 1013904223) & 0xFFFFFFFF
	return state

func draw(limit: int = 100) -> int:
	if limit <= 0 or limit > UINT32:
		push_error("limit must be an integer between 1 and 2^32")
		return 0
	if scripted != null:
		if draws.size() >= scripted.size():
			push_error("scripted draw exhausted")
			return 0
		var raw_scripted = int(scripted[draws.size()])
		if raw_scripted < 0 or raw_scripted >= limit:
			push_error("bad scripted draw")
			return 0
		draws.append({"raw": raw_scripted, "limit": limit, "value": raw_scripted})
		return raw_scripted
	var cutoff: int = UINT32 - (UINT32 % limit)
	while true:
		var raw: int = next_uint32()
		if raw < cutoff:
			var value: int = int(floor(float(raw) / (float(cutoff) / float(limit))))
			draws.append({"raw": raw, "limit": limit, "value": value})
			return value
	return 0

# percent may be fractional; compares against a 0..10000 uniform draw.
func chance(percent: float) -> bool:
	if percent < 0.0 or percent > 100.0:
		push_error("bad percent")
		return false
	return draw(10000) < int(round(percent * 100.0))
