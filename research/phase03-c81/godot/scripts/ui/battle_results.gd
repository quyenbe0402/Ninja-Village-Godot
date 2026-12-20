# Screen 5 - battle results: outcome, summary, final units, skill usage and full event log.
extends Control

var app: Control
var params: Dictionary = {}
var payload: Dictionary = {}
var record: Dictionary = {}
var result: Dictionary = {}
var scenario: Dictionary = {}
var formation: Dictionary = {}
var seed_value := 1
var battle_mode := "EXPERIMENTAL"
var model := "B"
var combat_model := "LEGACY_SKILL_SIM"
var combat_model_version := "1"
var detail_box: VBoxContainer

func _ready() -> void:
	payload = params.get("payload", {})
	record = payload.get("record", {})
	result = payload.get("result", {})
	scenario = payload.get("scenario", {})
	formation = payload.get("formation", {})
	seed_value = int(payload.get("seed", record.get("seed", 1)))
	battle_mode = str(payload.get("mode", record.get("mode", "EXPERIMENTAL")))
	model = str(payload.get("model", record.get("type13Model", "B")))
	combat_model = str(payload.get("combatModel", record.get("combatModel", "LEGACY_SKILL_SIM")))
	combat_model_version = str(payload.get("combatModelVersion", record.get("combatModelVersion", "1")))

	var root := VBoxContainer.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_theme_constant_override("separation", 10)
	add_child(root)

	var header := HBoxContainer.new()
	root.add_child(header)
	header.add_child(UiKit.button("‹ Menu", func(): app.show_screen("menu")))
	header.add_child(UiKit.label("Kết quả trận", 22, UiKit.ACCENT))

	if payload.is_empty():
		root.add_child(UiKit.label("Không có dữ liệu trận.", 16, UiKit.MUTED))
		return

	var outcome := str(record.get("outcome", result.get("outcome", "")))
	var outcome_color := UiKit.TEXT
	match outcome:
		"allies_win": outcome_color = UiKit.OK
		"enemies_win": outcome_color = UiKit.ENEMY
		"max_rounds", "draw": outcome_color = UiKit.WARN
	root.add_child(UiKit.label(UiKit.outcome_text(outcome), 28, outcome_color))
	root.add_child(UiKit.label(
		"Seed %d · %s · loại 13 model %s · mô hình chiến đấu %s v%s · %d vòng · %s" % [
			seed_value, battle_mode, model, combat_model, combat_model_version, int(record.get("rounds", 0)),
			str(record.get("formationName", formation.get("name", "")))], 14, UiKit.MUTED))

	var scroll := UiKit.scroll(root)
	detail_box = VBoxContainer.new()
	detail_box.add_theme_constant_override("separation", 10)
	detail_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(detail_box)

	_build_summary(outcome)
	_build_units()
	_build_skills()
	_build_log()

	var buttons := HBoxContainer.new()
	buttons.add_theme_constant_override("separation", 6)
	root.add_child(buttons)
	buttons.add_child(UiKit.button("Xem lại", func(): _replay(seed_value), UiKit.ALLY))
	buttons.add_child(UiKit.button("Seed mới", func(): _replay(1 + (Time.get_ticks_msec() % 100000))))
	buttons.add_child(UiKit.button("Đội hình", func(): app.show_screen("formation")))
	buttons.add_child(UiKit.button("Lịch sử", func(): app.show_screen("history")))

func _build_summary(outcome: String) -> void:
	var summary: Dictionary = record.get("summary", result.get("summary", {}))
	var panel := UiKit.panel(UiKit.PANEL)
	detail_box.add_child(panel)
	var box := UiKit.vbox(panel, 4)
	box.add_child(UiKit.label("Tóm tắt", 17, UiKit.TEXT))
	box.add_child(UiKit.label("Kết quả: %s" % UiKit.outcome_text(outcome), 14))
	box.add_child(UiKit.label(
		"Vòng đã đấu: %s · Hành động thử: %s · Kích hoạt: %s · Áp dụng: %s · Bị chặn: %s · Bỏ qua: %s" % [
			str(summary.get("roundsPlayed", record.get("rounds", 0))),
			str(summary.get("actionsAttempted", 0)), str(summary.get("actionsTriggered", 0)),
			str(summary.get("actionsApplied", record.get("appliedCount", 0))),
			str(summary.get("actionsBlocked", 0)), str(summary.get("actionsSkipped", 0))], 13))
	var damage := float(summary.get("totalDamageDealt", 0.0))
	box.add_child(UiKit.label(
		"Tổng sát thương: %d · Sự kiện: %s · Trigger kích hoạt: %s · RNG đã dùng: %s" % [
			int(round(damage)), str(record.get("eventCount", (result.get("events", []) as Array).size())),
			str(summary.get("triggerAttempts", 0)),
			str((result.get("rngLog", []) as Array).size())], 13, UiKit.MUTED))

func _build_units() -> void:
	var final_state: Dictionary = record.get("finalState", result.get("finalState", {}))
	if final_state.is_empty():
		return
	var panel := UiKit.panel(UiKit.PANEL_ALT)
	detail_box.add_child(panel)
	var box := UiKit.vbox(panel, 4)
	box.add_child(UiKit.label("Trạng thái cuối trận", 17, UiKit.TEXT))
	for side in [["allies", "Phe ta", UiKit.ALLY], ["enemies", "Phe địch", UiKit.ENEMY]]:
		var key: String = side[0]
		var units: Array = final_state.get(key, [])
		box.add_child(UiKit.label(str(side[1]), 15, side[2]))
		if units.is_empty():
			box.add_child(UiKit.label("  (trống)", 13, UiKit.MUTED))
		for unit in units:
			var power := float(unit.get("power", 0.0))
			var initial := maxf(1.0, float(unit.get("initialPower", power)))
			var alive: bool = unit.get("alive", power > 0.0) == true and power > 0.0
			var statuses: Array = []
			if unit.get("statuses") is Dictionary:
				statuses = (unit["statuses"] as Dictionary).keys()
			var unit_name := AppState.card_name(unit.get("heroId", unit.get("id", "")))
			var line := "%s [%s]  %d/%d BP (%d%%)" % [
				unit_name, str(unit.get("instanceId", "")), int(round(power)), int(round(initial)),
				int(round(100.0 * power / initial))]
			if not statuses.is_empty():
				line += "  · " + ", ".join(statuses)
			if not alive:
				line += "  (gục)"
			box.add_child(UiKit.label(line, 13, UiKit.TEXT if alive else UiKit.MUTED))

func _build_skills() -> void:
	var counts: Dictionary = record.get("skillCounts", {})
	if counts.is_empty():
		return
	var panel := UiKit.panel(UiKit.PANEL_ALT)
	detail_box.add_child(panel)
	var box := UiKit.vbox(panel, 4)
	box.add_child(UiKit.label("Kỹ năng đã dùng", 17, UiKit.TEXT))
	var keys: Array = counts.keys()
	keys.sort_custom(func(a, b): return int(a) < int(b))
	for key in keys:
		var sid := int(key)
		var skill = AppState.engine_root.skills_db.skill(sid)
		var name := str(skill.get("name", "")) if skill != null else ""
		var type_text := "loại %d" % int(skill.get("type", -1)) if skill != null else ""
		box.add_child(UiKit.label("%s · %s · %s  ×%d" % [str(sid), name, type_text, int(counts[key])], 13))

func _build_log() -> void:
	var events: Array = result.get("events", [])
	if events.is_empty():
		return
	var panel := UiKit.panel(UiKit.PANEL_ALT)
	detail_box.add_child(panel)
	var box := UiKit.vbox(panel, 4)
	box.add_child(UiKit.label("Nhật ký sự kiện (%d)" % events.size(), 17, UiKit.TEXT))
	var text := ""
	for ev in events:
		var line := BattleReplay._text_for(ev)
		if line == "":
			line = str(ev.get("kind", ""))
		text += "V%s  %s\n" % [str(ev.get("round", 0)), line]
	var log_label := UiKit.label(text, 12, UiKit.MUTED)
	log_label.autowrap_mode = TextServer.AUTOWRAP_OFF
	box.add_child(log_label)

func _replay(new_seed: int) -> void:
	if scenario.is_empty():
		return
	app.show_screen("battle", {
		"scenario": scenario, "formation": formation, "seed": new_seed,
		"mode": battle_mode, "model": model,
		"combatModel": combat_model, "combatModelVersion": combat_model_version
	})
