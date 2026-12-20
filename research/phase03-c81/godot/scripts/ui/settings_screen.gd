# Screen 7 - settings: simulation mode, type 13 model, playback speed. Saved to user://.
extends Control

var app: Control
var params: Dictionary = {}
var mode_selector: OptionButton
var model_selector: OptionButton
var combat_selector: OptionButton
var speed_selector: OptionButton
var status_label: Label

func _ready() -> void:
	var root := VBoxContainer.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_theme_constant_override("separation", 12)
	add_child(root)

	var header := HBoxContainer.new()
	root.add_child(header)
	header.add_child(UiKit.button("‹ Menu", func(): app.show_screen("menu")))
	header.add_child(UiKit.label("Cài đặt", 22, UiKit.ACCENT))

	var scroll := UiKit.scroll(root)
	var content := VBoxContainer.new()
	content.add_theme_constant_override("separation", 12)
	content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(content)

	var mode_panel := UiKit.panel(UiKit.PANEL)
	content.add_child(mode_panel)
	var mode_box := UiKit.vbox(mode_panel, 6)
	mode_box.add_child(UiKit.label("Chế độ mô phỏng", 17))
	mode_box.add_child(UiKit.label(
		"STRICT (mặc định) từ chối mô phỏng chiến đấu vì chưa có công thức gốc được kiểm chứng. " +
		"EXPERIMENTAL chạy mô phỏng thử nghiệm dựa trên mô tả kỹ năng, không phải công thức gốc.", 13, UiKit.MUTED))
	mode_selector = OptionButton.new()
	mode_selector.custom_minimum_size = Vector2(0, 44)
	mode_selector.add_item("STRICT")
	mode_selector.add_item("EXPERIMENTAL")
	mode_selector.select(0 if AppState.mode == "STRICT" else 1)
	mode_selector.item_selected.connect(func(i):
		var ok := AppState.set_mode("STRICT" if i == 0 else "EXPERIMENTAL")
		_flash(ok, "Đã lưu chế độ %s." % AppState.mode))
	mode_box.add_child(mode_selector)

	var model_panel := UiKit.panel(UiKit.PANEL)
	content.add_child(model_panel)
	var model_box := UiKit.vbox(model_panel, 6)
	model_box.add_child(UiKit.label("Mô hình kỹ năng loại 13", 17))
	model_box.add_child(UiKit.label(
		"Chọn cách xử lý kỹ năng loại 13 (model A hoặc B). Cả hai đều là EXPERIMENTAL_ONLY.", 13, UiKit.MUTED))
	model_selector = OptionButton.new()
	model_selector.custom_minimum_size = Vector2(0, 44)
	model_selector.add_item("Model B")
	model_selector.add_item("Model A")
	model_selector.select(0 if AppState.type13_model == "B" else 1)
	model_selector.item_selected.connect(func(i):
		var ok := AppState.set_type13("B" if i == 0 else "A")
		_flash(ok, "Đã lưu loại 13 model %s." % AppState.type13_model))
	model_box.add_child(model_selector)

	var combat_panel := UiKit.panel(UiKit.PANEL)
	content.add_child(combat_panel)
	var combat_box := UiKit.vbox(combat_panel, 6)
	combat_box.add_child(UiKit.label("Mô hình chiến đấu", 17))
	combat_box.add_child(UiKit.label(
		"LEGACY_SKILL_SIM (mặc định) giữ mô hình cũ. SEQUENTIAL_BP_V2 là mô hình tuần tự thử nghiệm " +
		"(EXPERIMENTAL_ONLY), không phải công thức gốc C 8.1. Bản ghi cũ V1 vẫn chạy lại theo luật V1.", 13, UiKit.MUTED))
	combat_selector = OptionButton.new()
	combat_selector.custom_minimum_size = Vector2(0, 44)
	combat_selector.add_item("LEGACY_SKILL_SIM")
	combat_selector.add_item("SEQUENTIAL_BP_V2 (thử nghiệm)")
	combat_selector.select(0 if AppState.combat_model == "LEGACY_SKILL_SIM" else 1)
	combat_selector.item_selected.connect(func(i):
		var ok := AppState.set_combat_model("LEGACY_SKILL_SIM" if i == 0 else "SEQUENTIAL_BP_V2")
		_flash(ok, "Đã lưu mô hình chiến đấu %s v%s." % [AppState.combat_model, AppState.combat_model_version]))
	combat_box.add_child(combat_selector)

	var speed_panel := UiKit.panel(UiKit.PANEL)
	content.add_child(speed_panel)
	var speed_box := UiKit.vbox(speed_panel, 6)
	speed_box.add_child(UiKit.label("Tốc độ phát lại trận", 17))
	speed_selector = OptionButton.new()
	speed_selector.custom_minimum_size = Vector2(0, 44)
	for value in [1, 2, 4]:
		speed_selector.add_item("x%d" % value)
	var speed_index := [1, 2, 4].find(AppState.playback_speed)
	speed_selector.select(speed_index if speed_index >= 0 else 0)
	speed_selector.item_selected.connect(func(i):
		AppState.playback_speed = [1, 2, 4][i]
		var ok := AppState.save_settings()
		_flash(ok, "Đã lưu tốc độ x%d." % AppState.playback_speed))
	speed_box.add_child(speed_selector)

	var info := UiKit.panel(UiKit.PANEL_ALT)
	content.add_child(info)
	var info_box := UiKit.vbox(info, 4)
	info_box.add_child(UiKit.label("Dữ liệu cục bộ", 16))
	info_box.add_child(UiKit.label(
		("Đội hình đã lưu: %d\nLịch sử trận: %d\n" +
		"Toàn bộ dữ liệu nằm trong thư mục người dùng của ứng dụng (user://). " +
		"Không có kết nối mạng.") % [AppState.formations.size(), AppState.history.size()], 13, UiKit.MUTED))

	status_label = UiKit.label("", 13, UiKit.OK)
	root.add_child(status_label)
	if AppState.needs_recovery(AppState.SETTINGS_FILE):
		status_label.add_theme_color_override("font_color", UiKit.WARN)
		status_label.text = "Đã dùng giá trị mặc định cho cài đặt không đọc được."

func _flash(ok: bool, text: String) -> void:
	status_label.add_theme_color_override("font_color", UiKit.OK if ok else UiKit.ENEMY)
	status_label.text = text if ok else "Chỉ áp dụng trong phiên này vì không ghi được cài đặt."
