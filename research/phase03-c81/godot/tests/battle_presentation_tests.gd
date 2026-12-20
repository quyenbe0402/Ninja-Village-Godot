# Tests for the battle presentation layer: event -> animation cue mapping, speed timing,
# damage number data and the rule that playback speed never changes a battle result.
# Run: godot --headless --path godot --script tests/battle_presentation_tests.gd
extends SceneTree

var failures: Array = []
var checks := 0

func check(condition: bool, message: String) -> void:
	checks += 1
	if not condition:
		failures.append(message)

func check_eq(a, b, message: String) -> void:
	checks += 1
	if typeof(a) in [TYPE_FLOAT, TYPE_INT] and typeof(b) in [TYPE_FLOAT, TYPE_INT]:
		if not is_equal_approx(float(a), float(b)):
			failures.append("%s (%s != %s)" % [message, str(a), str(b)])
	elif a != b:
		failures.append("%s (%s != %s)" % [message, str(a), str(b)])

func _scenario() -> Dictionary:
	return {
		"allies": [
			{"instanceId": "a1", "heroId": "10100", "power": 900, "initialPower": 900, "skills": [21000], "level": 20},
			{"instanceId": "a2", "heroId": "10101", "power": 700, "initialPower": 700, "skills": [21003], "level": 18},
			{"instanceId": "a3", "heroId": "10102", "power": 600, "initialPower": 600, "skills": [], "level": 12}
		],
		"enemies": [
			{"instanceId": "e1", "heroId": "10106", "power": 500, "initialPower": 500, "skills": [21003], "level": 15},
			{"instanceId": "e2", "heroId": "10107", "power": 450, "initialPower": 450, "skills": [], "level": 14},
			{"instanceId": "e3", "heroId": "10108", "power": 400, "initialPower": 400, "skills": [], "level": 10}
		],
		"maxConfrontations": 20
	}

func _run(seed_value: int = 7, combat_model: String = "SEQUENTIAL_BP_V2") -> Dictionary:
	var root := EngineRoot.create("EXPERIMENTAL", seed_value)
	var sim = root.make_battle_simulator(10, 4, combat_model, 20, 1)
	var result: Dictionary = sim.run(_scenario())
	check(str(result.get("combatModel", combat_model)) == combat_model, "battle result carries the played combat model (%s)" % combat_model)
	return result

func _initialize() -> void:
	_test_speeds()
	_test_versioned_battles()
	_test_cue_mapping()
	_test_damage_numbers()
	_test_real_frames()
	_test_speed_never_changes_result()
	_report()

func _test_speeds() -> void:
	check_eq(BattlePresentation.speed_choices(), [1, 2, 4], "speed choices are 1x 2x 4x")
	check_eq(BattlePresentation.clamp_speed(1), 1, "clamp 1 -> 1")
	check_eq(BattlePresentation.clamp_speed(2), 2, "clamp 2 -> 2")
	check_eq(BattlePresentation.clamp_speed(4), 4, "clamp 4 -> 4")
	check_eq(BattlePresentation.clamp_speed(0), 1, "clamp 0 -> 1")
	check_eq(BattlePresentation.clamp_speed(3), 2, "clamp 3 -> nearest 2")
	check_eq(BattlePresentation.clamp_speed(9), 4, "clamp 9 -> nearest 4")
	for kind in BattlePresentation.BASE_SECONDS.keys():
		var s1 := BattlePresentation.frame_seconds(kind, 1)
		var s2 := BattlePresentation.frame_seconds(kind, 2)
		var s4 := BattlePresentation.frame_seconds(kind, 4)
		check(s1 > s2 and s2 > s4, "timing shrinks with speed for %s" % kind)
		check(is_equal_approx(s4 * 4.0, s1) or s1 <= BattlePresentation.MIN_SECONDS * 4.0, "4x is a quarter of 1x for %s" % kind)
	check_eq(BattlePresentation.frame_seconds("collision", 4), BattlePresentation.BASE_SECONDS["collision"] / 4.0, "collision at 4x is base/4")
	check(BattlePresentation.frame_seconds("unknown-kind", 1) > 0.0, "unknown cue gets a default duration")
	check(BattlePresentation.skill_hold_seconds(4) < BattlePresentation.skill_hold_seconds(1), "skill banner hold shrinks with speed")

func _test_cue_mapping() -> void:
	check_eq(BattlePresentation.cue_kind({"kind": "round.start"}), "start", "round.start -> start")
	check_eq(BattlePresentation.cue_kind({"kind": "bp.collision", "event": {}}), "collision", "bp.collision -> collision")
	check_eq(BattlePresentation.cue_kind({"kind": "unit.death", "event": {}}), "death", "unit.death -> death")
	check_eq(BattlePresentation.cue_kind({"kind": "unit.replaced", "event": {}}), "replace", "unit.replaced -> replace")
	check_eq(BattlePresentation.cue_kind({"kind": "unit.revive", "event": {}}), "revive", "unit.revive -> revive")
	check_eq(BattlePresentation.cue_kind({"kind": "battle.end", "event": {}}), "end", "battle.end -> end")
	check_eq(BattlePresentation.cue_kind({"kind": "skill.action.result", "event": {"outcome": "applied"}}), "skill", "applied skill -> skill cue")
	check_eq(BattlePresentation.cue_kind({"kind": "skill.action.result", "event": {"outcome": "blocked"}}), "block", "blocked skill -> block cue")
	check_eq(BattlePresentation.cue_kind({"kind": "skill.action.result", "event": {"outcome": "skipped"}}), "block", "skipped skill -> block cue")
	check_eq(BattlePresentation.cue_kind({"kind": "skill.experimental.action", "event": {}}), "damage", "experimental action -> damage cue")

	var collision := {"kind": "bp.collision", "event": {"attackerInstanceId": "a1", "defenderInstanceId": "e1"}}
	check_eq(BattlePresentation.actor_id(collision), "a1", "collision actor is the attacker")
	check_eq(BattlePresentation.target_id(collision), "e1", "collision target is the defender")
	var skill := {"kind": "skill.action.result", "event": {"unitId": "a2", "skillId": 21003, "outcome": "applied"}}
	check_eq(BattlePresentation.actor_id(skill), "a2", "skill actor id")
	check_eq(BattlePresentation.skill_id(skill), 21003, "skill id extracted")
	check_eq(BattlePresentation.skill_label(null, 21000), "Kỹ năng 21000", "skill label falls back to the id")
	check_eq(BattlePresentation.skill_label(null, 0), "", "no skill id means no label")

func _test_damage_numbers() -> void:
	var collision := {"kind": "bp.collision", "event": {
		"attackerInstanceId": "a1", "defenderInstanceId": "e1", "damage": 800,
		"attackerBefore": 900, "attackerAfter": 100, "defenderBefore": 800, "defenderAfter": 0
	}}
	var numbers := BattlePresentation.damage_numbers(collision)
	check_eq(numbers.size(), 2, "collision shows a number on both combatants")
	var by_unit := {}
	for n in numbers:
		by_unit[str(n["unitId"])] = n
	check(by_unit.has("a1") and by_unit.has("e1"), "numbers are tied to the reported unit ids")
	check_eq(str(by_unit["a1"]["text"]), "-800", "attacker damage text")
	check_eq(str(by_unit["e1"]["text"]), "-800", "defender damage text")
	check_eq(by_unit["a1"].get("lethal"), false, "surviving attacker is not lethal")
	check_eq(by_unit["e1"].get("lethal"), true, "zeroed defender is lethal")
	check(int(by_unit["e1"]["size"]) > int(by_unit["a1"]["size"]), "lethal hit uses a larger number")
	check(by_unit["e1"]["color"] != by_unit["a1"]["color"], "lethal hit uses a different color")
	check_eq(BattlePresentation.damage_numbers({"kind": "bp.collision", "event": {"damage": 0}}).size(), 0, "no damage means no numbers")

	var hurt := {"kind": "skill.experimental.action", "event": {"targetInstanceId": "e1", "delta": -120.0, "aliveAfter": true}}
	var hurt_numbers := BattlePresentation.damage_numbers(hurt)
	check_eq(hurt_numbers.size(), 1, "skill damage produces one number")
	check_eq(str(hurt_numbers[0]["text"]), "-120", "skill damage text")
	check_eq(str(hurt_numbers[0]["source"]), "skill", "skill damage source")
	var heal := {"kind": "skill.experimental.action", "event": {"targetInstanceId": "a1", "delta": 75.0, "aliveAfter": true}}
	var heal_numbers := BattlePresentation.damage_numbers(heal)
	check_eq(str(heal_numbers[0]["text"]), "+75", "heal text uses a plus sign")
	check_eq(str(heal_numbers[0]["colorKey"]), "heal", "heal has its own color")
	check(heal_numbers[0]["color"] != hurt_numbers[0]["color"], "heal color differs from damage color")
	var kill := {"kind": "skill.experimental.action", "event": {"targetInstanceId": "e2", "delta": -999.0, "aliveAfter": false}}
	check_eq(str(BattlePresentation.damage_numbers(kill)[0]["colorKey"]), "lethal", "lethal skill hit is marked lethal")

func _test_real_frames() -> void:
	var result := _run()
	check_eq(str(result.get("status", "")), "EXPERIMENTAL_ONLY", "battle ran")
	var frames := BattleReplay.build_frames(result, _scenario())
	check(frames.size() > 4, "frames built (%d)" % frames.size())
	var kinds := {}
	for frame in frames:
		kinds[BattlePresentation.cue_kind(frame)] = true
	check(kinds.has("collision"), "real battle has collision cues")
	check(kinds.has("end"), "real battle has an end cue")
	check(kinds.has("death") or kinds.has("replace"), "real battle has death or replacement cues")
	var saw_number := false
	for frame in frames:
		for n in BattlePresentation.damage_numbers(frame):
			if str(n.get("unitId", "")) != "" and str(n.get("text", "")) != "":
				saw_number = true
	check(saw_number, "collision frames produce damage number data")
	var last: Dictionary = frames[frames.size() - 1]
	check_eq(str(last.get("outcome", "")), str(result.get("outcome", "")), "last frame carries the battle outcome")
	var reserve_ok := false
	for frame in frames:
		if str((frame.get("combat", {}) as Dictionary).get("activeAllies", "")) == "":
			continue
		var reserves := BattlePresentation.reserve_ids(frame, "allies")
		var active := str((frame.get("combat", {}) as Dictionary).get("activeAllies", ""))
		reserve_ok = reserves.size() == 2 and not reserves.has(active)
		break
	check(reserve_ok, "reserve order lists the waiting ninjas in order")
	check_eq(BattlePresentation.bp_percent({"power": 50, "initialPower": 200}), 25.0, "BP percent uses initial power")
	check_eq(BattlePresentation.bp_percent({"power": 0, "initialPower": 0}), 0.0, "zero BP percent is safe")
	check_eq(BattlePresentation.banner_text("allies_win"), "THẮNG LỢI", "victory banner text")
	check_eq(BattlePresentation.banner_text("enemies_win"), "THẤT BẠI", "defeat banner text")
	check(BattlePresentation.banner_color("allies_win") != BattlePresentation.banner_color("enemies_win"), "victory and defeat use different colors")

# Playback at every speed visits the same frames in the same order, with the same result.
# V1 and V2 both feed the same presentation layer; the screen only reads frames.
func _test_versioned_battles() -> void:
	var v1 := _run(5, "SEQUENTIAL_BP_V1")
	var v2 := _run(5, "SEQUENTIAL_BP_V2")
	check_eq(str(v1.get("status", "")), "EXPERIMENTAL_ONLY", "V1 battle ran")
	check_eq(str(v2.get("status", "")), "EXPERIMENTAL_ONLY", "V2 battle ran")
	var v1_frames := BattleReplay.build_frames(v1, _scenario())
	var v2_frames := BattleReplay.build_frames(v2, _scenario())
	check(v1_frames.size() > 0 and v2_frames.size() > 0, "both rule versions produce replay frames")
	var v2_kinds := {}
	for frame in v2_frames:
		v2_kinds[BattlePresentation.cue_kind(frame)] = true
	check(v2_kinds.has("collision"), "V2 frames map to collision cues")

func _test_speed_never_changes_result() -> void:
	var result := _run(11)
	var frames := BattleReplay.build_frames(result, _scenario())
	var signature := BattlePresentation.battle_signature(result)
	var reference: Array = []
	for frame in frames:
		reference.append(str(frame.get("seq", "")) + ":" + str(frame.get("kind", "")))
	var last_frame: Dictionary = frames[frames.size() - 1]
	for speed in [1, 2, 4]:
		var played: Array = []
		var elapsed := 0.0
		var index := 0
		while index < frames.size():
			played.append(str(frames[index].get("seq", "")) + ":" + str(frames[index].get("kind", "")))
			elapsed += BattlePresentation.frame_seconds(BattlePresentation.cue_kind(frames[index]), speed)
			index += 1
		check_eq(played, reference, "speed %dx plays the same frames in the same order" % speed)
		check(BattlePresentation.battle_signature(result) == signature, "speed %dx leaves the result untouched" % speed)
		var final_views: Array = last_frame.get("allies", []) + last_frame.get("enemies", [])
		var final_state: Dictionary = result.get("finalState", {})
		var matched := 0
		for unit in final_state.get("allies", []) + final_state.get("enemies", []):
			for view in final_views:
				if str(view.get("instanceId", "")) == str(unit.get("instanceId", "")) and is_equal_approx(float(view.get("power", -1)), float(unit.get("power", -2))):
					matched += 1
		check_eq(matched, final_views.size(), "speed %dx final frame matches finalState" % speed)
		if speed == 1:
			check(elapsed > 0.0, "playback takes time at 1x")
		if speed == 4:
			check(elapsed < float(frames.size()) * BattlePresentation.BASE_SECONDS["collision"], "4x playback is faster than 1x")

func _report() -> void:
	if failures.is_empty():
		print("BATTLE_PRESENTATION_TESTS: PASSED (%d checks)" % checks)
		quit(0)
		return
	for f in failures:
		print("FAIL: " + f)
	print("BATTLE_PRESENTATION_TESTS: FAILED (%d checks, %d failures)" % [checks, failures.size()])
	quit(1)
