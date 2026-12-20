# Screen 3 - team formation: 1v1 / 3v3 / 5v5, levels, duplicate units, local save.
extends Control

var app
var params: Dictionary = {}
var size_selector: OptionButton
var mode_selector: OptionButton
var model_selector: OptionButton
var allies_box: VBoxContainer
var enemies_box: VBoxContainer
var status_label: Label
var team_size := 3
var ally_slots: Array = []
var enemy_slots: Array = []
var cards: Array = []

func _ready() -> void:
	var root := VBoxContainer.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_theme_constant_override("separation", 10)
	add_child(root)

	var header := HBoxContainer.new()
	root.add_child(header)
	header.add_child(UiKit.button("‹ Menu", func(): app.show_screen("menu")))
	header.add_child(UiKit.label("Đội hình thử nghiệm", 22, UiKit.ACCENT))

	var options := HBoxContainer.new()
	options.add_theme_constant_override("separation", 8)
	root.add_child(options)
	size_selector = OptionButton.new()
	size_selector.custom_minimum_size = Vector2(0, 44)
	size_selector.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	for label in ["1v1", "3v3", "5v5"]:
		size_selector.add_item(label)
	size_selector.select(1)
	size_selector.item_selected.connect(func(i):
		team_size = [1, 3, 5][i]
		_build_slots())
	options.add_child(size_selector)

	mode_selector = OptionButton.new()
	mode_selector.custom_minimum_size = Vector2(0, 44)
	mode_selector.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	mode_selector.add_item("STRICT")
	mode_selector.add_item("EXPERIMENTAL")
	mode_selector.select(0 if AppState.mode == "STRICT" else 1)
	mode_selector.item_selected.connect(func(i):
		AppState.set_mode("STRICT" if i == 0 else "EXPERIMENTAL")
		_update_status())
	options.add_child(mode_selector)

	model_selector = OptionButton.new()
	model_selector.custom_minimum_size = Vector2(0, 44)
	model_selector.add_item("Loại 13: B")
	model_selector.add_item("Loại 13: A")
	model_selector.select(0 if AppState.type13_model == "B" else 1)
	model_selector.item_selected.connect(func(i): AppState.set_type13("B" if i == 0 else "A"))
	options.add_child(model_selector)

	status_label = UiKit.label("", 13, UiKit.WARN)
	root.add_child(status_label)

	var scroll := UiKit.scroll(root)
	var content := VBoxContainer.new()
	content.add_theme_constant_override("separation", 12)
	content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(content)

	content.add_child(UiKit.label("Phe ta", 18, UiKit.ALLY))
	allies_box = VBoxContainer.new()
	allies_box.add_theme_constant_override("separation", 6)
	content.add_child(allies_box)

	content.add_child(UiKit.label("Phe địch", 18, UiKit.ENEMY))
	enemies_box = VBoxContainer.new()
	enemies_box.add_theme_constant_override("separation", 6)
	content.add_child(enemies_box)

	var buttons := HBoxContainer.new()
	buttons.add_theme_constant_override("separation", 8)
	root.add_child(buttons)
	buttons.add_child(UiKit.button("Lưu đội hình", func(): _save_formation()))
	buttons.add_child(UiKit.button("Bắt đầu trận", func(): _start_battle(), UiKit.ALLY))

	cards = AppState.root_cards()
	cards.sort_custom(func(a, b): return int(a.get("heroId", 0)) < int(b.get("heroId", 0)))
	_build_slots()
	_update_status()

func _update_status() -> void:
	if AppState.mode == "STRICT":
		status_label.text = "STRICT: mô phỏng chiến đấu bị từ chối. Chọn EXPERIMENTAL để chạy thử nghiệm."
		status_label.add_theme_color_override("font_color", UiKit.WARN)
	else:
		status_label.text = "EXPERIMENTAL: luật mô phỏng thử nghiệm, không phải công thức gốc."
		status_label.add_theme_color_override("font_color", UiKit.OK)

func _build_slots() -> void:
	UiKit.clear_children(allies_box)
	UiKit.clear_children(enemies_box)
	ally_slots = []
	enemy_slots = []
	for i in team_size:
		ally_slots.append(_make_slot(allies_box, "allies", i, i))
		enemy_slots.append(_make_slot(enemies_box, "enemies", i, (i + 1) % maxi(1, cards.size())))

func _make_slot(parent: Node, side: String, index: int, default_card_index: int) -> Dictionary:
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 6)
	parent.add_child(row)
	var picker := OptionButton.new()
	picker.custom_minimum_size = Vector2(0, 44)
	picker.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	picker.clip_text = true
	for form in cards:
		picker.add_item("%s · %s" % [AppState.card_name(form.get("heroId")), str(int(form.get("heroId", 0)))])
	picker.select(clampi(default_card_index, 0, maxi(0, cards.size() - 1)))
	row.add_child(picker)
	var level := SpinBox.new()
	level.min_value = 1
	level.max_value = 99
	level.value = 10
	level.custom_minimum_size = Vector2(96, 44)
	row.add_child(level)
	return {"picker": picker, "level": level, "side": side, "index": index}

func _collect_entries(slots: Array) -> Array:
	var out: Array = []
	for slot in slots:
		var picker: OptionButton = slot["picker"]
		var form: Dictionary = cards[picker.selected]
		out.append({
			"instanceId": "%s_%d" % [slot["side"], int(slot["index"]) + 1],
			"heroId": str(int(form.get("heroId", 0))),
			"level": int(slot["level"].value)
		})
	return out

func _current_formation() -> Dictionary:
	return {
		"name": "Đội hình %dv%d" % [team_size, team_size],
		"allies": _collect_entries(ally_slots),
		"enemies": _collect_entries(enemy_slots),
		"maxRounds": 10
	}

func _save_formation() -> void:
	AppState.save_formation(_current_formation())
	status_label.text = "Đã lưu đội hình vào bộ nhớ máy."
	status_label.add_theme_color_override("font_color", UiKit.OK)

func _start_battle() -> void:
	var formation := _current_formation()
	var scenario := AppState.scenario_from_formation(formation)
	var seed_value := 1 + (Time.get_ticks_msec() % 100000)
	app.show_screen("battle", {"scenario": scenario, "formation": formation, "seed": seed_value, "mode": AppState.mode, "model": AppState.type13_model})
