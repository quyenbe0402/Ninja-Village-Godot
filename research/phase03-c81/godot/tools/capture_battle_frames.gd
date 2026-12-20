# capture_battle_frames - renders the real battle screen and saves PNG frames.
# Run (windowed, needs a display):
#   NINJA_VILLAGE_TEST_STORAGE=1 NINJA_CAPTURE_DIR=/path/out \
#     godot --path research/phase03-c81/godot res://tools/capture_battle_frames.tscn -- --mode=frames
# Modes: frames (key moments), video (one full battle, many frames).
extends Node

const CAPTURE_SIZE := Vector2i(720, 1280)

var out_dir := ""
var main: Control
var battle: Control
# Render into an offscreen viewport so the PNGs keep the project base size (720x1280)
# even when the desktop window is smaller than that.
var viewport: SubViewport

func _ready() -> void:
	out_dir = OS.get_environment("NINJA_CAPTURE_DIR")
	if out_dir == "":
		out_dir = ProjectSettings.globalize_path("user://battle-capture")
	DirAccess.make_dir_recursive_absolute(out_dir)
	var mode := "frames"
	for arg in OS.get_cmdline_user_args():
		if str(arg).begins_with("--mode="):
			mode = str(arg).substr("--mode=".length())
	viewport = SubViewport.new()
	viewport.size = CAPTURE_SIZE
	viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(viewport)
	main = load("res://scenes/main.tscn").instantiate()
	viewport.add_child(main)
	main.position = Vector2.ZERO
	main.size = Vector2(CAPTURE_SIZE)
	await _frames_settle(4)
	AppState.set_mode("EXPERIMENTAL")
	var formation := _formation()
	var scenario: Dictionary = AppState.scenario_from_formation(formation)
	if scenario.get("status") == "INVALID_FORMATION":
		print("CAPTURE_ERROR invalid formation")
		get_tree().quit(2)
		return
	main.show_screen("battle", {
		"scenario": scenario, "formation": formation, "seed": 12345,
		"mode": "EXPERIMENTAL", "model": "B",
		"combatModel": "SEQUENTIAL_BP_V2", "combatModelVersion": "2"
	})
	await _frames_settle(6)
	battle = main.current_screen
	battle.playing = false
	battle.play_button.text = "Phát"
	await _frames_settle(2)
	if mode == "video":
		await _capture_video()
	else:
		await _capture_frames()
	print("CAPTURE_DONE " + out_dir)
	get_tree().quit(0)

func _formation() -> Dictionary:
	return {
		"name": "Ghi hình 3v3",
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

func _frames_settle(count: int) -> void:
	for i in count:
		await get_tree().process_frame

func _wait(seconds: float) -> void:
	await get_tree().create_timer(seconds).timeout
	await get_tree().process_frame

func _snapshot() -> Image:
	await RenderingServer.frame_post_draw
	return viewport.get_texture().get_image()

func _save(file_name: String) -> void:
	var image := await _snapshot()
	var path := out_dir.path_join(file_name)
	var err := image.save_png(path)
	print("SAVED %s %dx%d (%s)" % [path, image.get_width(), image.get_height(), "ok" if err == OK else str(err)])

func _apply_and_capture(index: int, file_name: String, wait: float) -> void:
	battle.playing = false
	battle.frame_index = index
	battle._apply_frame(index, true)
	await _wait(wait)
	await _save(file_name)

func _find_index(kind: String, extra: Dictionary = {}) -> int:
	for i in battle.frames.size():
		var frame: Dictionary = battle.frames[i]
		if str(frame.get("kind", "")) != kind:
			continue
		var ok := true
		var ev: Dictionary = frame.get("event", {}) if frame.get("event") is Dictionary else {}
		for key in extra.keys():
			if str(ev.get(key, "")) != str(extra[key]):
				ok = false
				break
		if ok:
			return i
	return -1

func _capture_frames() -> void:
	battle._set_speed(1)
	print("FRAMES %d" % battle.frames.size())
	await _apply_and_capture(0, "01-battle-start.png", 0.35)

	var skill_index := _find_index("skill.action.result", {"outcome": "applied"})
	if skill_index >= 0:
		await _apply_and_capture(skill_index, "02-skill-activation.png", 0.40)

	var collision_index := _find_index("bp.collision")
	if collision_index >= 0:
		await _apply_and_capture(collision_index, "03-impact-damage.png", 0.55)

	var death_index := _find_index("unit.death")
	if death_index >= 0:
		await _apply_and_capture(death_index, "04-death.png", 0.55)

	var replace_index := _find_index("unit.replaced")
	if replace_index >= 0:
		await _apply_and_capture(replace_index, "05-replacement.png", 0.50)

	battle._skip_to_end()
	await _wait(0.9)
	await _save("06-battle-end.png")
	await _capture_defeat()

# A second battle where the enemy wins, so the defeat overlay is part of the evidence.
func _capture_defeat() -> void:
	var formation := {
		"name": "Ghi hình thất bại",
		"maxRounds": 10,
		"allies": [
			{"instanceId": "allies_1", "heroId": "10103", "level": 3},
			{"instanceId": "allies_2", "heroId": "10171", "level": 3},
			{"instanceId": "allies_3", "heroId": "10106", "level": 3}
		],
		"enemies": [
			{"instanceId": "enemies_1", "heroId": "15142", "level": 40},
			{"instanceId": "enemies_2", "heroId": "15117", "level": 40},
			{"instanceId": "enemies_3", "heroId": "10100", "level": 40}
		]
	}
	var scenario: Dictionary = AppState.scenario_from_formation(formation)
	if scenario.get("status") == "INVALID_FORMATION":
		print("CAPTURE_ERROR defeat formation invalid")
		return
	main.show_screen("battle", {
		"scenario": scenario, "formation": formation, "seed": 777,
		"mode": "EXPERIMENTAL", "model": "B",
		"combatModel": "SEQUENTIAL_BP_V2", "combatModelVersion": "2"
	})
	await _frames_settle(6)
	var defeat: Control = main.current_screen
	defeat.playing = false
	await _frames_settle(2)
	defeat._skip_to_end()
	await _wait(1.1)
	print("DEFEAT OUTCOME %s" % str(defeat.result.get("outcome", "")))
	await _save("07-defeat.png")

func _capture_video() -> void:
	var video_dir := out_dir.path_join("video")
	DirAccess.make_dir_recursive_absolute(video_dir)
	battle._set_speed(2)
	battle._start(true)
	await _frames_settle(3)
	battle._set_speed(2)
	var index := 0
	while not battle.arena.victory_visible() and index < 320:
		await _wait(0.10)
		var image := await _snapshot()
		image.save_png(video_dir.path_join("frame_%04d.png" % index))
		index += 1
	# Keep recording while the victory overlay fades in, so the clip does not end early.
	for i in 18:
		await _wait(0.10)
		var late_image := await _snapshot()
		late_image.save_png(video_dir.path_join("frame_%04d.png" % index))
		index += 1
	print("VIDEO_FRAMES %d" % index)
