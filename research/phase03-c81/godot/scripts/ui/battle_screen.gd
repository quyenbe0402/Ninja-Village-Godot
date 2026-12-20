# Screen 4 - battle: teams, BP, statuses, event log, playback controls.
extends Control

const FRAME_SECONDS := 0.65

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
var unit_labels: Dictionary = {}
var play_button: Button
var speed_button: Button
var results_button: Button
var notice_box: VBoxContainer
var battle_box: VBoxContainer

func _ready() -> void:
	scenario = params.get("scenario", {})
	formation = params.get("formation", {})
	seed_value = int(params.get("seed", 1))
	battle_mode = str(params.get("mode", AppState.mode))
	model = str(params.get("model", AppState.type13_model))
	combat_model = str(params.get("combatModel", AppState.combat_model))
	combat_model_version = str(params.get("combatModelVersion", AppState.combat_model_version))
	speed = AppState.playback_speed

	var root := VBoxContainer.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_theme_constant_override("separation", 8)
	add_child(root)

	var header := HBoxContainer.new()
	root.add_child(header)
	header.add_child(UiKit.button("‹ Đội hình", func(): app.show_screen("formation")))
	round_label = UiKit.label("", 16, UiKit.MUTED)
	header.add_child(round_label)
	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header.add_child(spacer)
	outcome_label = UiKit.label("", 16, UiKit.ACCENT)
	header.add_child(outcome_label)

	notice_box = VBoxContainer.new()
	notice_box.add_theme_constant_override("separation", 8)
	root.add_child(notice_box)

	battle_box = VBoxContainer.new()
	battle_box.add_theme_constant_override("separation", 8)
	battle_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root.add_child(battle_box)

	combat_label = UiKit.label("", 13, UiKit.ACCENT)
	battle_box.add_child(combat_label)

	var teams := HBoxContainer.new()
	teams.add_theme_constant_override("separation", 8)
	battle_box.add_child(teams)
	teams.add_child(_team_panel("allies", "Phe ta", UiKit.ALLY))
	teams.add_child(_team_panel("enemies", "Phe địch", UiKit.ENEMY))

	log_label = RichTextLabel.new()
	log_label.bbcode_enabled = false
	log_label.scroll_following = true
	log_label.custom_minimum_size = Vector2(0, 220)
	log_label.size_flags_vertical = Control.SIZE_EXPAND_FILL
	log_label.add_theme_font_size_override("normal_font_size", 13)
	battle_box.add_child(log_label)

	var controls := HBoxContainer.new()
	controls.add_theme_constant_override("separation", 6)
	root.add_child(controls)
	play_button = UiKit.button("Tạm dừng", func(): _toggle_play(), UiKit.ALLY)
	controls.add_child(play_button)
	controls.add_child(UiKit.button("Từng bước", func(): _step()))
	speed_button = UiKit.button("Tốc độ x%d" % speed, func(): _cycle_speed())
	controls.add_child(speed_button)
	controls.add_child(UiKit.button("Chạy lại (cùng seed)", func(): _start(true)))
	controls.add_child(UiKit.button("Seed mới", func(): _start(false)))
	results_button = UiKit.button("Kết quả", func(): _open_results(), UiKit.OK)
	controls.add_child(results_button)

	_start(true)

func _team_panel(side: String, title: String, color: Color) -> Control:
	var panel := UiKit.panel(UiKit.PANEL)
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var box := UiKit.vbox(panel, 4)
	box.add_child(UiKit.label(title, 15, color))
	var units: Array = scenario.get(side, [])
	for unit in units:
		var id := str(unit.get("instanceId", ""))
		var label := UiKit.label("", 13)
		box.add_child(label)
		unit_labels[id] = label
	return panel

func _start(same_seed: bool) -> void:
	if not same_seed:
		seed_value = 1 + (Time.get_ticks_msec() % 1000000)
	saved = false
	UiKit.clear_children(notice_box)
	frames = []
	frame_index = 0
	playing = false
	accumulator = 0.0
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
	if not AppState.engine_root.log_ref.events.is_empty():
		pass
	frames = BattleReplay.build_frames(result, scenario)
	log_label.clear()
	active_ids = {"allies": "", "enemies": ""}
	combat_label.text = ""
	round_label.text = "Seed %d · %s · loại 13 model %s · mô hình chiến đấu %s" % [seed_value, battle_mode, model, combat_model]
	outcome_label.text = ""
	_apply_frame(0)
	frame_index = 0
	playing = true
	play_button.text = "Tạm dừng"

func _process(delta: float) -> void:
	if not playing or frames.is_empty():
		return
	accumulator += delta * float(speed)
	while accumulator >= FRAME_SECONDS:
		accumulator -= FRAME_SECONDS
		if frame_index + 1 >= frames.size():
			playing = false
			play_button.text = "Phát"
			_finish()
			return
		frame_index += 1
		_apply_frame(frame_index)

func _apply_frame(index: int) -> void:
	if frames.is_empty():
		return
	var frame: Dictionary = frames[index]
	var combat: Dictionary = frame.get("combat", {})
	active_ids = {"allies": str(combat.get("activeAllies", "")), "enemies": str(combat.get("activeEnemies", ""))}
	round_label.text = "Seed %d · vòng %d · %s · model %s · %s" % [seed_value, int(frame.get("round", 0)), battle_mode, model, combat_model]
	for side in ["allies", "enemies"]:
		for view in frame.get(side, []):
			var id := str(view.get("instanceId", ""))
			if not unit_labels.has(id):
				continue
			var power := float(view.get("power", 0))
			var initial := maxf(1.0, float(view.get("initialPower", power)))
			var pct := int(round(100.0 * power / initial))
			var statuses: Array = view.get("statuses", [])
			var status_text := "" if statuses.is_empty() else " · " + ", ".join(statuses)
			var alive: bool = view.get("alive", true) == true
			var alive_text := "" if alive else "  (gục)"
			var role_text := ""
			if combat_model.begins_with("SEQUENTIAL_BP_") and alive:
				role_text = "  [đang đấu]" if str(active_ids[side]) == id else "  [dự bị]"
			var name := str(view.get("name", ""))
			if name == "":
				name = id
			unit_labels[id].text = "%s%s  %d/%d BP (%d%%)%s%s" % [name, role_text, int(round(power)), int(round(initial)), pct, status_text, alive_text]
			unit_labels[id].add_theme_color_override("font_color", UiKit.TEXT if alive else UiKit.MUTED)
	if combat_model.begins_with("SEQUENTIAL_BP_"):
		var reserve_a: Array = combat.get("reservesAllies", [])
		var reserve_e: Array = combat.get("reservesEnemies", [])
		var collision_text := "chưa có"
		if combat.get("lastCollision") is Dictionary and not (combat["lastCollision"] as Dictionary).is_empty():
			var c: Dictionary = combat["lastCollision"]
			collision_text = "%s (%d) vs %s (%d), còn %d/%d" % [
				str(c.get("attackerInstanceId", "")), int(round(float(c.get("attackerBefore", 0)))),
				str(c.get("defenderInstanceId", "")), int(round(float(c.get("defenderBefore", 0)))),
				int(round(float(c.get("attackerAfter", 0)))), int(round(float(c.get("defenderAfter", 0))))]
		var winner := str(combat.get("winnerSide", "")) if combat.get("winnerSide") != null else ""
		combat_label.text = "%s v%s · đang đấu: %s vs %s · dự bị: %d/%d · va chạm: %d (%s) · gục: %d · thay thế: %d · thắng: %s%s" % [
			combat_model, combat_model_version,
			str(combat.get("activeAllies", "")) if str(combat.get("activeAllies", "")) != "" else "-",
			str(combat.get("activeEnemies", "")) if str(combat.get("activeEnemies", "")) != "" else "-",
			reserve_a.size(), reserve_e.size(), int(combat.get("collisionCount", 0)), collision_text,
			(combat.get("deadUnits", []) as Array).size(), int(combat.get("replacementCount", 0)),
			winner if winner != "" else "chưa", " · giới hạn an toàn" if combat.get("safetyLimitReached", false) == true else ""]
	var text := str(frame.get("text", ""))
	if text != "":
		log_label.append_text("V%d  %s\n" % [int(frame.get("round", 0)), text])
	if index == frames.size() - 1:
		_finish()

func _finish() -> void:
	var outcome := str(result.get("outcome", ""))
	outcome_label.text = UiKit.outcome_text(outcome)
	results_button.disabled = false
	if not saved:
		saved = true
		var record := BattleReplay.to_record(result, scenario, seed_value, battle_mode, model, combat_model, combat_model_version)
		record["formationName"] = str(formation.get("name", ""))
		AppState.pending = {"record": record, "result": result, "scenario": scenario, "formation": formation, "seed": seed_value, "mode": battle_mode, "model": model, "combatModel": combat_model, "combatModelVersion": combat_model_version}
		AppState.add_history(record)

func _toggle_play() -> void:
	playing = not playing
	play_button.text = "Tạm dừng" if playing else "Phát"

func _step() -> void:
	playing = false
	play_button.text = "Phát"
	if frame_index + 1 < frames.size():
		frame_index += 1
		_apply_frame(frame_index)

func _cycle_speed() -> void:
	speed = 2 if speed == 1 else (4 if speed == 2 else 1)
	AppState.playback_speed = speed
	AppState.save_settings()
	speed_button.text = "Tốc độ x%d" % speed
	play_button.text = "Tạm dừng" if playing else "Phát"

func _open_results() -> void:
	if AppState.pending.is_empty():
		_finish()
	if AppState.pending.is_empty():
		return
	app.show_screen("results", {"payload": AppState.pending})
