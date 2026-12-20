# TriggerManager - phase mapping for direct skill types. Inferred from skill_desc text.
class_name TriggerManager
extends RefCounted

const TRIGGER_BY_TYPE := {
	0: "during_battle", 1: "during_battle", 2: "during_battle", 3: "during_battle", 4: "during_battle",
	5: "during_battle", 7: "during_battle", 10: "on_death", 13: "during_battle", 14: "during_battle",
	15: "passive", 16: "reaction", 19: "during_battle", 20: "during_battle", 21: "on_victory",
	22: "during_battle", 30: "on_death", 31: "during_battle", 32: "after_battle", 33: "during_battle",
	34: "during_battle", 35: "during_battle", 37: "during_battle", 38: "during_battle",
	41: "during_battle", 42: "passive"
}
const PHASE_ORDER := ["reaction", "during_battle", "passive", "on_death", "on_victory", "after_battle"]

func trigger_of(skill_type: int) -> String:
	return TRIGGER_BY_TYPE.get(skill_type, "UNKNOWN")

func types_for_phase(phase: String) -> Array:
	var out: Array = []
	for t in TRIGGER_BY_TYPE.keys():
		if TRIGGER_BY_TYPE[t] == phase:
			out.append(t)
	return out
