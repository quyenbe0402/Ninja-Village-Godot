# Drives the real battle screen playback loop: 1x/2x/4x on V1 and V2, skip,
# replacement continuity and effect routing by instanceId.
# Run: NINJA_VILLAGE_TEST_STORAGE=1 godot --headless --path godot res://tests/battle_playback_tests.tscn
extends Node

var failures: Array = []
var checks := 0
var app_stub: Node

class ScreenStub:
	extends Node
	var opened: Array = []
	func show_screen(name: String, _params: Dictionary = {}) -> void:
		opened.append(name)

func _ready() -> void:
	app_stub = ScreenStub.new()
	add_child(app_stub)
	AppState.set_mode("EXPERIMENTAL")
	AppState.set_combat_model("SEQUENTIAL_BP_V2")
	await _test_speeds_and_versions()
	await _test_skip()
	await _test_replacement_continuity()
	await _test_effect_routing()
	await _test_reserve_display()
	_report()

func check(condition: bool, message: String) -> void:
	checks += 1
	if not condition:
		failures.append(message)

func check_eq(a, b, message: String) -> void:
	checks += 1
	if str(a) != str(b):
		failures.append("%s (%s != %s)" % [message, str(a), str(b)])

func _formation() -> Dictionary:
	return {
		"name": "Playback test",
		"maxRounds": 10,
		"allies": [
			{"instanceId": "allies_1", "heroId": "10100", "level": 30},
			{"instanceId": "allies_2", "heroId": "15142", "level": 28},
			{"instanceId": "allies_3", "heroId": "15117", "level": 26}
		],
		"enemies": [
			{"instanceId": "enemies_1", "heroId": "10171", "level": 8},
			{"instanceId": "enemies_2", "heroId": "10106", "level": 12},
			{"instanceId": "enemies_3", "heroId": "10103", "level": 10}
		]
	}

func _make_battle(model: String, seed_value: int, formation: Dictionary) -> Control:
	var scenario: Dictionary = AppState.scenario_from_formation(formation)
	var screen = load("res://scripts/ui/battle_screen.gd").new()
	screen.app = app_stub
	screen.params = {
		"scenario": scenario, "formation": formation, "seed": seed_value,
		"mode": "EXPERIMENTAL", "model": "B",
		"combatModel": model, "combatModelVersion": "2" if model.ends_with("_V2") else "1"
	}
	add_child(screen)
	await get_tree().process_frame
	await get_tree().process_frame
	return screen

# Runs the real _process loop with a fixed step and reports the simulated time.
func _run_loop(screen: Control, speed: int) -> Dictionary:
	screen.set_process(false)
	screen._set_speed(speed)
	screen.playing = true
	screen.play_button.text = "Tạm dừng"
	var step := 0.02
	var elapsed := 0.0
	var steps := 0
	while screen.playing and steps < 500000:
		screen._process(step)
		elapsed += step
		steps += 1
	return {"elapsed": elapsed, "steps": steps}

func _log_lines(screen: Control) -> Array:
	var text := str(screen.log_label.get_parsed_text())
	var out: Array = []
	for line in text.split("\n"):
		if str(line).strip_edges() != "":
			out.append(str(line))
	return out

func _test_speeds_and_versions() -> void:
	var signature_by_model := {}
	var frames_by_model := {}
	var elapsed_by_speed := {}
	for model in ["SEQUENTIAL_BP_V1", "SEQUENTIAL_BP_V2"]:
		elapsed_by_speed[model] = {}
		for speed in [1, 2, 4]:
			var screen := await _make_battle(model, 12345, _formation())
			var frames_count: int = screen.frames.size()
			check(frames_count > 0, "%s at %dx builds replay frames" % [model, speed])
			var timing := await _run_loop(screen, speed)
			check_eq(screen.frame_index, frames_count - 1, "%s at %dx reaches the last frame" % [model, speed])
			check_eq(screen.playing, false, "%s at %dx stops playback at the end" % [model, speed])
			check(screen.arena.victory_visible(), "%s at %dx shows the victory overlay" % [model, speed])
			check(str(screen.outcome_label.text) != "", "%s at %dx sets the outcome label" % [model, speed])
			var signature := BattlePresentation.battle_signature(screen.result)
			if not signature_by_model.has(model):
				signature_by_model[model] = signature
				frames_by_model[model] = frames_count
			check_eq(signature, signature_by_model[model], "%s at %dx keeps the battle result" % [model, speed])
			check_eq(frames_count, frames_by_model[model], "%s at %dx keeps the frame count" % [model, speed])
			var lines := _log_lines(screen)
			var expected := 0
			for frame in screen.frames:
				if str(frame.get("text", "")) != "":
					expected += 1
			check_eq(lines.size(), expected, "%s at %dx logs every frame in order" % [model, speed])
			elapsed_by_speed[model][speed] = float(timing["elapsed"])
			screen.queue_free()
			await get_tree().process_frame
	# Speed only changes timing.
	for model in elapsed_by_speed.keys():
		var times: Dictionary = elapsed_by_speed[model]
		check(times[1] > times[2] and times[2] > times[4], "%s playback gets faster with speed (%s)" % [model, str(times)])

func _test_skip() -> void:
	var screen := await _make_battle("SEQUENTIAL_BP_V2", 12345, _formation())
	screen.set_process(false)
	var signature := BattlePresentation.battle_signature(screen.result)
	await get_tree().process_frame
	# Advance a few frames, then skip in the middle of playback.
	screen.playing = true
	screen._process(0.8)
	screen._skip_to_end()
	check_eq(screen.frame_index, screen.frames.size() - 1, "skip lands on the last frame")
	check_eq(screen.playing, false, "skip stops playback")
	check(screen.arena.victory_visible(), "skip shows the victory overlay")
	check_eq(BattlePresentation.battle_signature(screen.result), signature, "skip never changes the battle result")
	var lines := _log_lines(screen)
	var expected := 0
	for frame in screen.frames:
		if str(frame.get("text", "")) != "":
			expected += 1
	check_eq(lines.size(), expected, "skip keeps every log line")
	check(str(screen.log_label.get_parsed_text()).contains(str(screen.frames[screen.frames.size() - 1].get("text", ""))), "skip logs the final event")
	screen.queue_free()
	await get_tree().process_frame

func _test_replacement_continuity() -> void:
	var screen := await _make_battle("SEQUENTIAL_BP_V2", 12345, _formation())
	screen.set_process(false)
	var frames: Array = screen.frames
	var replacements := {}
	var replaced_at := {}
	var saw_replacement := false
	for i in frames.size():
		var frame: Dictionary = frames[i]
		if str(frame.get("kind", "")) != "unit.replaced":
			continue
		var ev: Dictionary = frame.get("event", {})
		var incoming = ev.get("replacementInstanceId")
		if incoming == null:
			continue
		var side := str(ev.get("side", ""))
		var eliminated := str(ev.get("eliminatedInstanceId", ev.get("eliminated", "")))
		replacements[eliminated] = {"side": side, "incoming": str(incoming), "at": i}
		replaced_at[side] = i
		saw_replacement = true
	check(saw_replacement, "V2 seed 12345 has a replacement to test")
	# Replay the frames through the real arena; the old card must never come back.
	for i in frames.size():
		screen._apply_frame(i, false, false)
		var combat: Dictionary = frames[i].get("combat", {})
		for side in ["allies", "enemies"]:
			if not replaced_at.has(side) or i < int(replaced_at[side]):
				continue
			var active := str(combat.get("activeAllies" if side == "allies" else "activeEnemies", ""))
			check(not replacements.has(active) or int(replacements[active]["at"]) >= i,
				"frame %d keeps the eliminated %s off stage" % [i, side])
			var incoming := str(replacements.get(_eliminated_of(replacements, side, i), {}).get("incoming", ""))
			if incoming != "":
				check_eq(screen.arena.shown[side], incoming, "frame %d keeps the incoming %s on stage" % [i, side])
	# Immediate follow-up frames keep the same card, name, badge and reserve list.
	for side in replaced_at.keys():
		var at := int(replaced_at[side])
		var info: Dictionary = replacements[_eliminated_of(replacements, side, at)]
		var incoming: String = str(info["incoming"])
		for offset in [1, 2, 3]:
			var index: int = at + int(offset)
			if index >= frames.size():
				break
			screen._apply_frame(index, false, false)
			var card: CombatCard = screen.arena.cards[side]
			check_eq(str(card.view.get("instanceId", "")), incoming, "%s card stays after replacement (frame %d)" % [side, index])
			check_eq(str(card.badge_label.text), "ĐANG ĐẤU", "%s badge stays active after replacement (frame %d)" % [side, index])
			check(not BattlePresentation.reserve_ids(frames[index], side).has(card.view.get("instanceId", "")), "%s incoming ninja is not listed as reserve" % side)
			var view := BattlePresentation.card_of(frames[index], incoming)
			check_eq(str(card.name_label.text), str(view.get("name", "")), "%s card name follows the incoming ninja" % side)
	screen.queue_free()
	await get_tree().process_frame

func _eliminated_of(replacements: Dictionary, side: String, index: int) -> String:
	var best := ""
	var best_at := -1
	for eliminated in replacements.keys():
		var info: Dictionary = replacements[eliminated]
		if str(info["side"]) != side:
			continue
		if int(info["at"]) <= index and int(info["at"]) > best_at:
			best_at = int(info["at"])
			best = str(eliminated)
	return best

func _test_effect_routing() -> void:
	var screen := await _make_battle("SEQUENTIAL_BP_V2", 12345, _formation())
	screen.set_process(false)
	screen._apply_frame(0, false, false)
	var frames: Array = screen.frames
	# Find a real skill hit whose target is not the ninja shown on that side.
	var off_pair := -1
	var off_pair_id := ""
	for i in frames.size():
		var frame: Dictionary = frames[i]
		if str(frame.get("kind", "")) != "skill.experimental.action":
			continue
		for number in BattlePresentation.damage_numbers(frame):
			var unit_id := str(number.get("unitId", ""))
			var side := BattlePresentation.side_of(frame, unit_id)
			if side != "" and str(screen.arena.shown[side]) != unit_id:
				off_pair = i
				off_pair_id = unit_id
				break
		if off_pair >= 0:
			break
	if off_pair >= 0:
		screen._apply_frame(off_pair, true, false)
		check_eq(screen.arena.last_effect_unit, off_pair_id, "skill damage is routed to its own ninja")
		var side := BattlePresentation.side_of(frames[off_pair], off_pair_id)
		var displayed := str(screen.arena.cards[side].view.get("instanceId", ""))
		check(displayed != off_pair_id, "off-pair damage does not use the other fighter's card")
		check_eq(screen.arena.last_effect_is_card, false, "off-pair damage flashes its reserve chip")
	# Synthetic frames prove the routing rule even if this battle has no off-pair hit.
	var start_frame: Dictionary = frames[0]
	var fake_target := "allies_2"
	var fake := start_frame.duplicate(true)
	fake["kind"] = "skill.experimental.action"
	fake["event"] = {"unitId": "allies_1", "targetInstanceId": fake_target, "delta": -120.0, "aliveAfter": true, "skillId": 21000}
	fake["combat"] = {"activeAllies": "allies_1", "activeEnemies": "enemies_1", "reservesAllies": ["allies_2", "allies_3"], "reservesEnemies": []}
	screen.arena.apply_frame(fake, fake, true)
	check_eq(screen.arena.last_effect_unit, fake_target, "synthetic off-pair hit is routed by instanceId")
	check_eq(screen.arena.last_effect_is_card, false, "synthetic off-pair hit uses the reserve chip")
	check_eq(str(screen.arena.cards["allies"].view.get("instanceId", "")), "allies_1", "synthetic off-pair hit leaves the fighter card alone")
	var death := start_frame.duplicate(true)
	death["kind"] = "unit.death"
	death["event"] = {"targetUnitId": "allies_2"}
	death["combat"] = fake["combat"]
	screen.arena.apply_frame(death, death, true)
	check_eq(screen.arena.last_effect_unit, "allies_2", "death is routed by instanceId")
	check_eq(screen.arena.last_effect_is_card, false, "off-pair death does not kill the fighter card")
	check_eq(str(screen.arena.cards["allies"].view.get("instanceId", "")), "allies_1", "off-pair death leaves the fighter card alive")
	screen.queue_free()
	await get_tree().process_frame

func _test_reserve_display() -> void:
	var screen := await _make_battle("SEQUENTIAL_BP_V2", 12345, _formation())
	screen.set_process(false)
	screen._apply_frame(0, false, false)
	var shown_ally := str(screen.arena.shown["allies"])
	check(shown_ally != "", "start frame shows an ally")
	var chips: Array = screen.arena.reserve_left.get_children()
	check(chips.size() > 0, "reserve strip lists waiting allies")
	if chips.size() > 0:
		var first: String = str((chips[0].get_child(0) as Label).text)
		check(first.begins_with("▶ 1."), "next reserve entry is numbered 1 and marked (%s)" % first)
	for i in chips.size():
		var text: String = str((chips[i].get_child(0) as Label).text)
		check(not text.contains(shown_ally), "reserve list does not repeat the shown ninja")
		check(not text.begins_with("%d." % (i + 2)), "reserve numbering is sequential from 1")
	screen.queue_free()
	await get_tree().process_frame

func _report() -> void:
	if failures.is_empty():
		print("BATTLE_PLAYBACK_TESTS: PASSED (%d checks)" % checks)
		get_tree().quit(0)
		return
	for f in failures:
		print("FAIL: " + f)
	print("BATTLE_PLAYBACK_TESTS: FAILED (%d checks, %d failures)" % [checks, failures.size()])
	get_tree().quit(1)
