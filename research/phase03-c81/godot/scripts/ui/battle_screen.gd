# Screen 4 - battle: visual arena (cards, portraits, BP bars, effects, reserves),
# event log and playback controls. Playback is driven only by replay frames built
# from engine events, so speed and skipping can never change the battle result.
extends Control

var app
var params: Dictionary = {}
var scenario: Dictionary = {}
var formation: Dictionary = {}
var seed_value := 1
var battle_mode := "STRICT"
var model := "B"
var combat_model := "LEGACY_SKILL_SIM"
var combat_model_version := "1"
var result: Dictionary = {}
var combat_label: Label
var active_ids := {"allies": "", "enemies": ""}
var frames: Array = []
var frame_index := 0
var playing := false
var accumulator := 0.0
var speed := 1
var saved := false

var round_label: Label
var outcome_label: Label
var log_label: RichTextLabel
var play_button: Button
var results_button: Button
var skip_button: Button
var speed_buttons: Dictionary = {}
var notice_box: VBoxContainer
var battle_box: VBoxContainer
var arena: BattleArena

func _ready() -> void:
	scenario = params.get("scenario", {})
	formation = params.get("formation", {})
	seed_value = int(params.get("seed", 1))
	battle_mode = str(params.get("mode", AppState.mode))
	model = str(params.get("model", AppState.type13_model))
	combat_model = str(params.get("combatModel", AppState.combat_model))
	combat_model_version = str(params.get("combatModelVersion", AppState.combat_model_version))
	speed = BattlePresentation.clamp_speed(AppState.playback_speed)

	var root := VBoxContainer.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_theme_constant_override("separation", 6)
	add_child(root)

	var header := HBoxContainer.new()
	header.add_theme_constant_override("separation", 6)
	root.add_child(header)
	header.add_child(UiKit.button("‹ Đội hình", func(): app.show_screen("formation")))
	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header.add_child(spacer)
	outcome_label = UiKit.label("", 15, UiKit.ACCENT)
	outcome_label.autowrap_mode = TextServer.AUTOWRAP_OFF
	outcome_label.clip_text = true
	outcome_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	outcome_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	header.add_child(outcome_label)

	round_label = UiKit.label("", 13, UiKit.MUTED)
	root.add_child(round_label)

	notice_box = VBoxContainer.new()
	notice_box.add_theme_constant_override("separation", 8)
	root.add_child(notice_box)

	battle_box = VBoxContainer.new()
	battle_box.add_theme_constant_override("separation", 6)
	battle_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root.add_child(battle_box)

	arena = BattleArena.new()
	arena.size_flags_vertical = Control.SIZE_EXPAND_FILL
	arena.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	arena.custom_minimum_size = Vector2(0, 600)
	battle_box.add_child(arena)
	arena.setup(scenario, combat_model)
	arena.set_speed(speed)
	arena.results_requested.connect(_open_results)
	arena.replay_requested.connect(func(): _start(true))

	combat_label = UiKit.label("", 12, UiKit.ACCENT)
	combat_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	combat_label.custom_minimum_size = Vector2(0, 42)
	combat_label.clip_text = true
	battle_box.add_child(combat_label)

	log_label = RichTextLabel.new()
	log_label.bbcode_enabled = false
	log_label.scroll_following = true
	log_label.custom_minimum_size = Vector2(0, 104)
	log_label.clip_contents = true
	log_label.add_theme_font_size_override("normal_font_size", 13)
	battle_box.add_child(log_label)

	var controls := VBoxContainer.new()
	controls.add_theme_constant_override("separation", 4)
	root.add_child(controls)

	var speed_row := HBoxContainer.new()
	speed_row.add_theme_constant_override("separation", 4)
	controls.add_child(speed_row)
	var speed_caption := UiKit.label("Tốc độ", 12, UiKit.MUTED)
	speed_caption.autowrap_mode = TextServer.AUTOWRAP_OFF
	speed_row.add_child(speed_caption)
	for value in BattlePresentation.speed_choices():
		var b := UiKit.button("%dx" % int(value), func(): _set_speed(int(value)))
		b.custom_minimum_size = Vector2(54, 38)
		b.add_theme_font_size_override("font_size", 14)
		speed_row.add_child(b)
		speed_buttons[int(value)] = b
	var speed_spacer := Control.new()
	speed_spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	speed_row.add_child(speed_spacer)
	skip_button = UiKit.button("Bỏ qua ⏭", func(): _skip_to_end(), UiKit.WARN)
	skip_button.custom_minimum_size = Vector2(110, 38)
	skip_button.add_theme_font_size_override("font_size", 14)
	speed_row.add_child(skip_button)

	var controls_row := HBoxContainer.new()
	controls_row.add_theme_constant_override("separation", 4)
	controls.add_child(controls_row)
	play_button = UiKit.button("Tạm dừng", func(): _toggle_play(), UiKit.ALLY)
	play_button.custom_minimum_size = Vector2(84, 40)
	play_button.add_theme_font_size_override("font_size", 14)
	controls_row.add_child(play_button)
	var step_button := UiKit.button("Bước", func(): _step())
	step_button.custom_minimum_size = Vector2(64, 40)
	step_button.add_theme_font_size_override("font_size", 14)
	controls_row.add_child(step_button)
	var replay_button := UiKit.button("Chạy lại", func(): _start(true))
	replay_button.custom_minimum_size = Vector2(74, 40)
	replay_button.add_theme_font_size_override("font_size", 14)
	controls_row.add_child(replay_button)
	var seed_button := UiKit.button("Seed mới", func(): _start(false))
	seed_button.custom_minimum_size = Vector2(78, 40)
	seed_button.add_theme_font_size_override("font_size", 14)
	controls_row.add_child(seed_button)
	results_button = UiKit.button("Kết quả", func(): _open_results(), UiKit.OK)
	results_button.custom_minimum_size = Vector2(70, 40)
	results_button.add_theme_font_size_override("font_size", 14)
	controls_row.add_child(results_button)

	_update_speed_buttons()
	_start(true)

func _start(same_seed: bool) -> void:
	if not same_seed:
		seed_value = 1 + (Time.get_ticks_msec() % 1000000)
	saved = false
	UiKit.clear_children(notice_box)
	frames = []
	frame_index = 0
	playing = false
	accumulator = 0.0
	log_label.clear()
	outcome_label.text = ""
	arena.reset_stage()
	AppState.engine_root.reset(seed_value)
	result = AppState.run_battle(scenario, seed_value, battle_mode, model, combat_model, combat_model_version)
	if result.has("combatModel"):
		combat_model = str(result["combatModel"])
	if result.has("combatModelVersion"):
		combat_model_version = str(result["combatModelVersion"])
	if result.get("status") == "UNSUPPORTED":
		battle_box.visible = false
		round_label.text = "STRICT"
		outcome_label.text = "Từ chối mô phỏng"
		notice_box.add_child(UiKit.label("STRICT không chạy mô phỏng nhiều vòng.", 20, UiKit.WARN))
		notice_box.add_child(UiKit.label(
			"Engine chỉ chạy khi bạn chọn EXPERIMENTAL. Đây là mô phỏng thử nghiệm dựa trên mô tả kỹ năng, " +
			"không phải công thức chiến đấu gốc của C 8.1.", 14))
		notice_box.add_child(UiKit.button("Chuyển sang EXPERIMENTAL và chạy", func():
			AppState.set_mode("EXPERIMENTAL")
			battle_mode = "EXPERIMENTAL"
			_start(true), UiKit.WARN))
		return
	if result.get("status") != "EXPERIMENTAL_ONLY":
		battle_box.visible = false
		var detail := str(result.get("reason", result.get("status")))
		if result.get("errors") is Array and not (result["errors"] as Array).is_empty():
			var codes: Array = []
			for e in result["errors"]:
				if e is Dictionary:
					codes.append(str(e.get("code", "error")))
			detail = ", ".join(codes)
		notice_box.add_child(UiKit.label("Không chạy được trận: %s" % detail, 16, UiKit.ENEMY))
		return
	battle_box.visible = true
	frames = BattleReplay.build_frames(result, scenario)
	combat_label.text = ""
	round_label.text = "Seed %d · %s · loại 13 model %s · %s v%s" % [seed_value, battle_mode, model, combat_model, combat_model_version]
	if frames.is_empty():
		_finish()
		return
	_apply_frame(0)
	frame_index = 0
	playing = true
	play_button.text = "Tạm dừng"

func _process(delta: float) -> void:
	if not playing or frames.is_empty():
		return
	accumulator += delta
	var guard := 0
	while accumulator >= _frame_seconds_at(frame_index):
		accumulator -= _frame_seconds_at(frame_index)
		if frame_index + 1 >= frames.size():
			playing = false
			play_button.text = "Phát"
			_finish()
			return
		frame_index += 1
		_apply_frame(frame_index)
		guard += 1
		if guard > 64:
			accumulator = 0.0
			break

func _frame_seconds_at(index: int) -> float:
	if index < 0 or index >= frames.size():
		return 0.1
	return BattlePresentation.frame_seconds(BattlePresentation.cue_kind(frames[index]), speed)

func _apply_frame(index: int, animate: bool = true, add_log: bool = true) -> void:
	if frames.is_empty() or index < 0 or index >= frames.size():
		return
	var frame: Dictionary = frames[index]
	var combat: Dictionary = frame.get("combat", {})
	active_ids = {"allies": str(combat.get("activeAllies", "")), "enemies": str(combat.get("activeEnemies", ""))}
	round_label.text = "Seed %d · lượt %d · %s · %s v%s · tốc độ %dx" % [
		seed_value, int(frame.get("round", 0)), battle_mode, combat_model, combat_model_version, speed]
	arena.apply_frame(frame, frames[index - 1] if index > 0 else frame, animate)
	_update_combat_label(frame)
	var text := str(frame.get("text", ""))
	if text != "" and add_log:
		log_label.append_text("L%d  %s\n" % [int(frame.get("round", 0)), text])
	if index == frames.size() - 1 and not animate:
		_finish()

func _update_combat_label(frame: Dictionary) -> void:
	var combat: Dictionary = frame.get("combat", {})
	if combat.is_empty():
		combat_label.text = ""
		return
	var reserve_a: Array = combat.get("reservesAllies", [])
	var reserve_e: Array = combat.get("reservesEnemies", [])
	var winner := str(combat.get("winnerSide", "")) if combat.get("winnerSide") != null else ""
	combat_label.text = "%s v%s · đấu: %s vs %s · dự bị %d/%d\nva chạm %d · gục %d · thay thế %d · thắng: %s%s" % [
		combat_model, combat_model_version,
		str(combat.get("activeAllies", "")) if str(combat.get("activeAllies", "")) != "" else "-",
		str(combat.get("activeEnemies", "")) if str(combat.get("activeEnemies", "")) != "" else "-",
		reserve_a.size(), reserve_e.size(), int(combat.get("collisionCount", 0)),
		(combat.get("deadUnits", []) as Array).size(), int(combat.get("replacementCount", 0)),
		winner if winner != "" else "chưa", " · giới hạn an toàn" if combat.get("safetyLimitReached", false) == true else ""]

func _finish() -> void:
	var outcome := str(result.get("outcome", ""))
	outcome_label.text = UiKit.outcome_text(outcome)
	results_button.disabled = false
	if not frames.is_empty():
		_update_combat_label(frames[frames.size() - 1])
		arena.apply_frame(frames[frames.size() - 1], frames[frames.size() - 1], false)
	var rounds := int((result.get("summary", {}) as Dictionary).get("roundsPlayed", 0))
	var detail := "Seed %d · %d lượt · %s v%s" % [seed_value, rounds, combat_model, combat_model_version]
	if not arena.victory_visible():
		arena.show_victory(outcome, detail)
	if not saved:
		saved = true
		var record := BattleReplay.to_record(result, scenario, seed_value, battle_mode, model, combat_model, combat_model_version)
		record["formationName"] = str(formation.get("name", ""))
		AppState.pending = {"record": record, "result": result, "scenario": scenario, "formation": formation, "seed": seed_value, "mode": battle_mode, "model": model, "combatModel": combat_model, "combatModelVersion": combat_model_version}
		if not AppState.add_history(record):
			outcome_label.text += " · Không lưu được lịch sử"

func _toggle_play() -> void:
	if playing:
		playing = false
		play_button.text = "Phát"
		return
	if frames.is_empty():
		return
	if frame_index >= frames.size() - 1:
		_start(true)
		return
	playing = true
	play_button.text = "Tạm dừng"

func _step() -> void:
	playing = false
	play_button.text = "Phát"
	if frame_index + 1 < frames.size():
		frame_index += 1
		_apply_frame(frame_index)
	else:
		_finish()

func _set_speed(value: int) -> void:
	speed = BattlePresentation.clamp_speed(value)
	AppState.playback_speed = speed
	AppState.save_settings()
	arena.set_speed(speed)
	_update_speed_buttons()
	accumulator = 0.0

func _update_speed_buttons() -> void:
	for value in speed_buttons.keys():
		var b: Button = speed_buttons[value]
		var selected := int(value) == speed
		var color := UiKit.ACCENT if selected else UiKit.PANEL_ALT
		b.add_theme_stylebox_override("normal", UiKit.style(color))
		b.add_theme_stylebox_override("hover", UiKit.style(color.lightened(0.12)))
		b.add_theme_stylebox_override("pressed", UiKit.style(color.darkened(0.15)))
		b.add_theme_color_override("font_color", Color("0a0f1a") if selected else UiKit.TEXT)

func _skip_to_end() -> void:
	if frames.is_empty():
		return
	playing = false
	play_button.text = "Phát"
	accumulator = 0.0
	var from := frame_index + 1
	for i in range(from, frames.size()):
		var text := str(frames[i].get("text", ""))
		if text != "":
			log_label.append_text("L%d  %s\n" % [int(frames[i].get("round", 0)), text])
	frame_index = frames.size() - 1
	_apply_frame(frame_index, false, false)
	_finish()

func _open_results() -> void:
	if AppState.pending.is_empty():
		_finish()
	if AppState.pending.is_empty():
		return
	app.show_screen("results", {"payload": AppState.pending})
