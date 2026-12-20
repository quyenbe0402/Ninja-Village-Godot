# Screen 3 - team formation: 1v1 / 3v3 / 5v5, evolution stage, equipment, saved formations.
extends Control

var app
var params: Dictionary = {}
var size_selector: OptionButton
var mode_selector: OptionButton
var model_selector: OptionButton
var combat_selector: OptionButton
var saved_selector: OptionButton
var allies_box: VBoxContainer
var enemies_box: VBoxContainer
var status_label: Label
var team_size := 3
var ally_slots: Array = []
var enemy_slots: Array = []
var cards: Array = []
var equipment: Array = []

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

	combat_selector = OptionButton.new()
	combat_selector.custom_minimum_size = Vector2(0, 44)
	combat_selector.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	combat_selector.add_item("Chiến đấu: LEGACY_SKILL_SIM")
	combat_selector.add_item("Chiến đấu: SEQUENTIAL_BP_V2 (thử nghiệm)")
	combat_selector.select(0 if AppState.combat_model == "LEGACY_SKILL_SIM" else 1)
	combat_selector.item_selected.connect(func(i):
		AppState.set_combat_model("LEGACY_SKILL_SIM" if i == 0 else "SEQUENTIAL_BP_V2")
		_update_status())
	options.add_child(combat_selector)

	var saved_row := HBoxContainer.new()
	saved_row.add_theme_constant_override("separation", 8)
	root.add_child(saved_row)
	saved_selector = OptionButton.new()
	saved_selector.custom_minimum_size = Vector2(0, 42)
	saved_selector.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	saved_row.add_child(saved_selector)
	saved_row.add_child(UiKit.button("Tải đội hình đã lưu", func(): _load_selected_formation()))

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
	equipment = AppState.equipment_items()
	_refresh_saved_list()
	_build_slots()
	_update_status()
	if AppState.needs_recovery(AppState.FORMATIONS_FILE):
		status_label.text += "\nMột phần dữ liệu đội hình không đọc được. Bản gốc sẽ được giữ khi lưu."

func _update_status() -> void:
	if AppState.mode == "STRICT":
		status_label.text = "STRICT: mô phỏng chiến đấu bị từ chối. Chọn EXPERIMENTAL để chạy thử nghiệm."
		status_label.add_theme_color_override("font_color", UiKit.WARN)
	else:
		status_label.text = "EXPERIMENTAL: luật mô phỏng thử nghiệm, không phải công thức gốc · mô hình chiến đấu %s v%s." % [AppState.combat_model, AppState.combat_model_version]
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
	var container := VBoxContainer.new()
	container.add_theme_constant_override("separation", 4)
	parent.add_child(container)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 6)
	container.add_child(row)
	var picker := OptionButton.new()
	picker.custom_minimum_size = Vector2(0, 44)
	picker.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	picker.clip_text = true
	for form in cards:
		picker.add_item("%s · %s" % [AppState.card_name(form.get("heroId")), str(int(form.get("heroId", 0)))])
	picker.select(clampi(default_card_index, 0, maxi(0, cards.size() - 1)))
	row.add_child(picker)
	var stage := OptionButton.new()
	stage.custom_minimum_size = Vector2(150, 44)
	stage.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	stage.clip_text = true
	row.add_child(stage)
	var sub := HBoxContainer.new()
	sub.add_theme_constant_override("separation", 6)
	container.add_child(sub)
	var level := SpinBox.new()
	level.min_value = 1
	level.max_value = 99
	level.value = 10
	level.custom_minimum_size = Vector2(96, 44)
	sub.add_child(level)
	var gear := OptionButton.new()
	gear.custom_minimum_size = Vector2(0, 44)
	gear.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	gear.clip_text = true
	gear.add_item("Không trang bị")
	for item in equipment:
		gear.add_item("%s (+%d/%d)" % [str(item["name"]), int(item["attack"]), int(item["defense"])])
	gear.select(0)
	sub.add_child(gear)
	var slot := {"picker": picker, "stage": stage, "level": level, "gear": gear, "side": side, "index": index}
	picker.item_selected.connect(func(_i): _populate_stages(slot))
	_populate_stages(slot)
	return slot

func _populate_stages(slot: Dictionary, select_hero_id: String = "") -> void:
	var picker: OptionButton = slot["picker"]
	var stage: OptionButton = slot["stage"]
	stage.clear()
	if picker.selected < 0 or picker.selected >= cards.size():
		return
	var root_form: Dictionary = cards[picker.selected]
	var chain: Array = AppState.engine_root.cards.evolution_chain(root_form.get("heroId"))
	var selected := 0
	for i in chain.size():
		var cid: String = chain[i]
		stage.add_item("%s · %s" % [AppState.card_name(cid), cid])
		if select_hero_id != "" and str(cid) == str(select_hero_id):
			selected = i
	stage.select(selected)

func _collect_entries(slots: Array) -> Array:
	var out: Array = []
	for slot in slots:
		var picker: OptionButton = slot["picker"]
		if picker.selected < 0 or picker.selected >= cards.size():
			continue
		var root_form: Dictionary = cards[picker.selected]
		var root_id := str(int(root_form.get("heroId", 0)))
		var chain: Array = AppState.engine_root.cards.evolution_chain(root_id)
		var stage_index := clampi(slot["stage"].selected, 0, maxi(0, chain.size() - 1))
		var hero_id: String = str(chain[stage_index]) if chain.size() > 0 else root_id
		var gear_index: int = slot["gear"].selected
		var gear_ids: Array = []
		if gear_index > 0 and gear_index - 1 < equipment.size():
			gear_ids.append(int(equipment[gear_index - 1]["id"]))
		out.append({
			"instanceId": "%s_%d" % [slot["side"], int(slot["index"]) + 1],
			"heroId": hero_id, "rootHeroId": root_id, "stageIndex": stage_index,
			"level": int(slot["level"].value), "equipment": gear_ids
		})
	return out

func _current_formation() -> Dictionary:
	return {
		"name": "Đội hình %dv%d" % [team_size, team_size],
		"allies": _collect_entries(ally_slots),
		"enemies": _collect_entries(enemy_slots),
		"maxRounds": 10
	}

func _refresh_saved_list() -> void:
	saved_selector.clear()
	if AppState.formations.is_empty():
		saved_selector.add_item("Chưa có đội hình đã lưu")
		saved_selector.disabled = true
		return
	saved_selector.disabled = false
	for i in AppState.formations.size():
		var f: Dictionary = AppState.formations[i]
		saved_selector.add_item("%s · %s" % [str(f.get("name", "Đội hình")), str(f.get("savedAt", ""))])
	if saved_selector.item_count > 0:
		saved_selector.select(saved_selector.item_count - 1)

func _save_formation() -> void:
	if not AppState.save_formation(_current_formation()):
		status_label.text = "Không thể lưu đội hình. Hãy kiểm tra bộ nhớ máy."
		status_label.add_theme_color_override("font_color", UiKit.ENEMY)
		return
	_refresh_saved_list()
	status_label.text = "Đã lưu đội hình vào bộ nhớ máy."
	status_label.add_theme_color_override("font_color", UiKit.OK)

func _load_selected_formation() -> void:
	if AppState.formations.is_empty() or saved_selector.selected < 0 or saved_selector.selected >= AppState.formations.size():
		return
	load_formation(AppState.formations[saved_selector.selected])

func load_formation(formation: Dictionary) -> void:
	var validation: Dictionary = AppState.validate_formation(formation)
	if not validation["ok"]:
		status_label.text = "Không tải được đội hình: %s" % _validation_summary(validation["errors"])
		status_label.add_theme_color_override("font_color", UiKit.ENEMY)
		return
	var allies: Array = formation.get("allies", [])
	var allies_count := allies.size()
	if allies_count <= 1:
		team_size = 1
	elif allies_count <= 3:
		team_size = 3
	else:
		team_size = 5
	size_selector.select([1, 3, 5].find(team_size))
	_build_slots()
	_apply_entries(ally_slots, allies)
	_apply_entries(enemy_slots, formation.get("enemies", []))
	status_label.text = "Đã tải đội hình đã lưu."
	status_label.add_theme_color_override("font_color", UiKit.OK)

func _apply_entries(slots: Array, entries: Array) -> void:
	for i in mini(slots.size(), entries.size()):
		var entry = entries[i]
		if not (entry is Dictionary):
			continue
		var slot: Dictionary = slots[i]
		var hero_id := str(entry.get("heroId", ""))
		var root_id := str(entry.get("rootHeroId", ""))
		if root_id == "" and AppState.card(hero_id) != null:
			root_id = AppState.engine_root.cards.root_of(hero_id)
		var card_index := -1
		for idx in cards.size():
			if str(int(cards[idx].get("heroId", 0))) == root_id:
				card_index = idx
				break
		if card_index >= 0:
			slot["picker"].select(card_index)
		_populate_stages(slot, hero_id)
		slot["level"].value = clampi(int(entry.get("level", 10)), 1, 99)
		var gear_index := 0
		var gear_ids = entry.get("equipment", [])
		if gear_ids is Array and gear_ids.size() > 0:
			var wanted := int(gear_ids[0])
			for g in equipment.size():
				if int(equipment[g]["id"]) == wanted:
					gear_index = g + 1
					break
		slot["gear"].select(gear_index)

func _validation_summary(errors: Array) -> String:
	var parts: Array = []
	for e in errors:
		if e is Dictionary:
			parts.append("%s (%s)" % [str(e.get("code", "error")), str(e.get("path", ""))])
	return ", ".join(parts) if not parts.is_empty() else "lỗi không xác định"

func _start_battle() -> void:
	var formation := _current_formation()
	var validation: Dictionary = AppState.validate_formation(formation)
	if not validation["ok"]:
		status_label.text = "Đội hình không hợp lệ: %s" % _validation_summary(validation["errors"])
		status_label.add_theme_color_override("font_color", UiKit.ENEMY)
		return
	var scenario := AppState.scenario_from_formation(formation)
	if scenario.get("status") == "INVALID_FORMATION":
		status_label.text = "Đội hình không hợp lệ: %s" % _validation_summary(scenario.get("validationErrors", []))
		status_label.add_theme_color_override("font_color", UiKit.ENEMY)
		return
	var seed_value := 1 + (Time.get_ticks_msec() % 100000)
	app.show_screen("battle", {"scenario": scenario, "formation": formation, "seed": seed_value, "mode": AppState.mode, "model": AppState.type13_model, "combatModel": AppState.combat_model, "combatModelVersion": AppState.combat_model_version})
