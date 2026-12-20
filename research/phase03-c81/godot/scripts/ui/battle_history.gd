# Screen 6 - battle history: saved local records, detail view, replay and clear.
extends Control

var app: Control
var params: Dictionary = {}
var list_box: VBoxContainer
var detail_box: VBoxContainer
var list_scroll: ScrollContainer
var detail_scroll: ScrollContainer
var clear_button: Button
var clear_armed := false

func _ready() -> void:
	var root := VBoxContainer.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_theme_constant_override("separation", 10)
	add_child(root)

	var header := HBoxContainer.new()
	root.add_child(header)
	header.add_child(UiKit.button("‹ Menu", func(): app.show_screen("menu")))
	header.add_child(UiKit.label("Lịch sử trận", 22, UiKit.ACCENT))
	var spacer := Control.new()
	spacer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header.add_child(spacer)
	clear_button = UiKit.button("Xóa lịch sử", func(): _clear_history(), UiKit.ENEMY)
	clear_button.disabled = AppState.history.is_empty()
	header.add_child(clear_button)

	list_scroll = UiKit.scroll(root)
	list_box = VBoxContainer.new()
	list_box.add_theme_constant_override("separation", 6)
	list_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_scroll.add_child(list_box)

	detail_scroll = UiKit.scroll(root)
	detail_box = VBoxContainer.new()
	detail_box.add_theme_constant_override("separation", 10)
	detail_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	detail_scroll.add_child(detail_box)
	detail_scroll.visible = false

	_build_list()

func _build_list() -> void:
	UiKit.clear_children(list_box)
	if AppState.needs_recovery(AppState.HISTORY_FILE):
		list_box.add_child(UiKit.label("Không đọc được toàn bộ lịch sử. Chỉ hiển thị các trận còn đọc được.", 14, UiKit.WARN))
	if AppState.history.is_empty():
		list_box.add_child(UiKit.label("Chưa có trận nào được lưu.", 15, UiKit.MUTED))
		return
	for i in AppState.history.size():
		var rec: Dictionary = AppState.history[i]
		var outcome := str(rec.get("outcome", ""))
		var outcome_color := UiKit.TEXT
		match outcome:
			"allies_win": outcome_color = UiKit.OK
			"enemies_win": outcome_color = UiKit.ENEMY
			"max_rounds", "draw": outcome_color = UiKit.WARN
		var title := "%s · %s" % [UiKit.outcome_text(outcome), str(rec.get("formationName", rec.get("scenario", {}).get("name", "Đội hình")))]
		var row := UiKit.button(title, func(): _show_detail(rec))
		row.alignment = HORIZONTAL_ALIGNMENT_LEFT
		list_box.add_child(row)
		list_box.add_child(UiKit.label(
			"  %s · seed %s · %s · model %s · %s v%s · %s vòng · %s sự kiện" % [
				str(rec.get("createdAt", "")), str(rec.get("seed", "")), str(rec.get("mode", "")),
				str(rec.get("type13Model", "")), str(rec.get("combatModel", "LEGACY_SKILL_SIM")),
				str(rec.get("combatModelVersion", "1")), str(rec.get("rounds", 0)),
				str(rec.get("eventCount", 0))], 12, outcome_color if outcome == "allies_win" else UiKit.MUTED))

func _show_detail(rec: Dictionary) -> void:
	list_scroll.visible = false
	detail_scroll.visible = true
	UiKit.clear_children(detail_box)
	detail_box.add_child(UiKit.button("‹ Danh sách", func():
		detail_scroll.visible = false
		list_scroll.visible = true))

	var outcome := str(rec.get("outcome", ""))
	detail_box.add_child(UiKit.label(UiKit.outcome_text(outcome), 24, UiKit.ACCENT))
	detail_box.add_child(UiKit.label(
		"%s · %s\nSeed %s · %s · loại 13 model %s · mô hình chiến đấu %s v%s · %s vòng" % [
			str(rec.get("createdAt", "")), str(rec.get("formationName", "")),
			str(rec.get("seed", "")), str(rec.get("mode", "")),
			str(rec.get("type13Model", "")), str(rec.get("combatModel", "LEGACY_SKILL_SIM")),
			str(rec.get("combatModelVersion", "1")), str(rec.get("rounds", 0))], 13, UiKit.MUTED))

	var summary: Dictionary = rec.get("summary", {})
	if not summary.is_empty():
		var panel := UiKit.panel(UiKit.PANEL)
		detail_box.add_child(panel)
		var box := UiKit.vbox(panel, 4)
		box.add_child(UiKit.label("Tóm tắt", 16))
		box.add_child(UiKit.label(
			"Thử: %s · Kích hoạt: %s · Áp dụng: %s · Chặn: %s · Bỏ qua: %s · Tổng sát thương: %d" % [
				str(summary.get("actionsAttempted", 0)), str(summary.get("actionsTriggered", 0)),
				str(summary.get("actionsApplied", 0)), str(summary.get("actionsBlocked", 0)),
				str(summary.get("actionsSkipped", 0)),
				int(round(float(summary.get("totalDamageDealt", 0.0))))], 13))

	var final_state: Dictionary = rec.get("finalState", {})
	if not final_state.is_empty():
		var panel := UiKit.panel(UiKit.PANEL_ALT)
		detail_box.add_child(panel)
		var box := UiKit.vbox(panel, 4)
		box.add_child(UiKit.label("Trạng thái cuối trận", 16))
		for side in [["allies", "Phe ta", UiKit.ALLY], ["enemies", "Phe địch", UiKit.ENEMY]]:
			box.add_child(UiKit.label(str(side[1]), 14, side[2]))
			for unit in final_state.get(side[0], []):
				var power := float(unit.get("power", 0.0))
				var initial := maxf(1.0, float(unit.get("initialPower", power)))
				var alive: bool = unit.get("alive", power > 0.0) == true and power > 0.0
				var name := AppState.card_name(unit.get("heroId", unit.get("id", "")))
				box.add_child(UiKit.label("%s  %d/%d BP%s" % [
					name, int(round(power)), int(round(initial)), "" if alive else "  (gục)"], 13,
					UiKit.TEXT if alive else UiKit.MUTED))

	var skill_counts: Dictionary = rec.get("skillCounts", {})
	if not skill_counts.is_empty():
		var panel := UiKit.panel(UiKit.PANEL_ALT)
		detail_box.add_child(panel)
		var box := UiKit.vbox(panel, 4)
		box.add_child(UiKit.label("Kỹ năng đã dùng", 16))
		var keys: Array = skill_counts.keys()
		keys.sort_custom(func(a, b): return int(a) < int(b))
		for key in keys:
			var skill = AppState.engine_root.skills_db.skill(int(key))
			var name := str(skill.get("name", "")) if skill != null else ""
			box.add_child(UiKit.label("%s · %s  ×%d" % [str(key), name, int(skill_counts[key])], 13))

	var buttons := HBoxContainer.new()
	buttons.add_theme_constant_override("separation", 6)
	detail_box.add_child(buttons)
	buttons.add_child(UiKit.button("Xem lại", func(): _replay(rec, int(rec.get("seed", 1))), UiKit.ALLY))
	buttons.add_child(UiKit.button("Seed mới", func(): _replay(rec, 1 + (Time.get_ticks_msec() % 100000))))
	buttons.add_child(UiKit.button("Đội hình", func(): app.show_screen("formation")))

	detail_box.add_child(UiKit.label(
		"Ghi chú: bản ghi chỉ chứa kết quả mô phỏng EXPERIMENTAL. Không có kết nối máy chủ.", 12, UiKit.MUTED))

func _replay(rec: Dictionary, new_seed: int) -> void:
	var scenario: Dictionary = rec.get("scenario", {})
	if scenario.is_empty():
		return
	var formation := {"name": str(rec.get("formationName", "Đội hình")), "allies": [], "enemies": [],
		"maxRounds": int(scenario.get("maxRounds", 10))}
	for entry in scenario.get("allies", []):
		formation["allies"].append({"heroId": str(entry.get("heroId", "")), "level": int(entry.get("level", 1))})
	for entry in scenario.get("enemies", []):
		formation["enemies"].append({"heroId": str(entry.get("heroId", "")), "level": int(entry.get("level", 1))})
	# Records saved before combat models existed have no combatModel field and replay with
	# LEGACY_SKILL_SIM, so old history stays compatible.
	app.show_screen("battle", {
		"scenario": scenario, "formation": formation, "seed": new_seed,
		"mode": str(rec.get("mode", AppState.mode)),
		"model": str(rec.get("type13Model", AppState.type13_model)),
		"combatModel": str(rec.get("combatModel", "LEGACY_SKILL_SIM")),
		"combatModelVersion": str(rec.get("combatModelVersion", "1"))
	})

func _clear_history() -> void:
	if not clear_armed:
		clear_armed = true
		clear_button.text = "Bấm lần nữa để xóa"
		return
	clear_armed = false
	if not AppState.clear_history():
		clear_button.text = "Xóa thất bại · Thử lại"
		return
	clear_button.text = "Xóa lịch sử"
	clear_button.disabled = true
	detail_scroll.visible = false
	list_scroll.visible = true
	_build_list()
