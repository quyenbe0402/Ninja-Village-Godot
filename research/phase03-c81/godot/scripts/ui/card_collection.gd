# Screen 2 - card collection: browse, search, filter, evolution chain, stats, skills, bonds.
extends Control

var app
var params: Dictionary = {}
var list_box: VBoxContainer
var detail_box: VBoxContainer
var list_scroll: ScrollContainer
var detail_scroll: ScrollContainer
var search: LineEdit
var star_filter: OptionButton
var rows: Array = []

func _ready() -> void:
	var root := VBoxContainer.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.add_theme_constant_override("separation", 10)
	add_child(root)

	var header := HBoxContainer.new()
	root.add_child(header)
	header.add_child(UiKit.button("‹ Menu", func(): app.show_screen("menu")))
	header.add_child(UiKit.label("Bộ sưu tập thẻ", 22, UiKit.ACCENT))

	var filters := HBoxContainer.new()
	root.add_child(filters)
	search = LineEdit.new()
	search.placeholder_text = "Tìm theo tên hoặc ID"
	search.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	search.custom_minimum_size = Vector2(0, 44)
	search.text_changed.connect(func(_t): _apply_filter())
	filters.add_child(search)
	star_filter = OptionButton.new()
	star_filter.custom_minimum_size = Vector2(130, 44)
	star_filter.add_item("Tất cả sao")
	for s in range(1, 7):
		star_filter.add_item("%d sao" % s)
	star_filter.item_selected.connect(func(_i): _apply_filter())
	filters.add_child(star_filter)

	var count_label := UiKit.label("", 13, UiKit.MUTED)
	root.add_child(count_label)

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

	var cards := AppState.root_cards()
	cards.sort_custom(func(a, b): return int(a.get("heroId", 0)) < int(b.get("heroId", 0)))
	for form in cards:
		var row := UiKit.button("", func(): _show_detail(form))
		row.alignment = HORIZONTAL_ALIGNMENT_LEFT
		var star := int(form.get("star", 1))
		row.text = "%s   ·  %s  ·  %s" % [AppState.card_name(form.get("heroId")), str(int(form.get("heroId", 0))), UiKit.star_text(star)]
		list_box.add_child(row)
		rows.append({"form": form, "button": row})
	count_label.text = "%d thẻ gốc" % rows.size()
	_apply_filter()

func _apply_filter() -> void:
	var needle := search.text.strip_edges().to_lower()
	var star_index := star_filter.selected
	var shown := 0
	for entry in rows:
		var form: Dictionary = entry["form"]
		var name := AppState.card_name(form.get("heroId")).to_lower()
		var hero_id := str(int(form.get("heroId", 0)))
		var star_ok := star_index == 0 or int(form.get("star", 1)) == star_index
		var text_ok := needle == "" or name.contains(needle) or hero_id.contains(needle)
		var visible: bool = star_ok and text_ok
		entry["button"].visible = visible
		if visible:
			shown += 1
	if detail_scroll.visible:
		list_scroll.visible = false

func _show_detail(form: Dictionary) -> void:
	list_scroll.visible = false
	detail_scroll.visible = true
	UiKit.clear_children(detail_box)
	detail_box.add_child(UiKit.button("‹ Danh sách", func():
		detail_scroll.visible = false
		list_scroll.visible = true))

	var hero_id = form.get("heroId")
	var title := UiKit.panel(UiKit.PANEL)
	detail_box.add_child(title)
	var tv := UiKit.vbox(title, 4)
	tv.add_child(UiKit.label(AppState.card_name(hero_id), 24, UiKit.ACCENT))
	tv.add_child(UiKit.label("ID %s · %s · %s sao · hệ %s · nhóm %s" % [str(int(hero_id)), str(form.get("pid", "")), str(form.get("star", "")), str(form.get("style", "")), str(form.get("group", ""))], 14, UiKit.MUTED))

	# Base and growth statistics from the original database.
	var stats := UiKit.panel(UiKit.PANEL_ALT)
	detail_box.add_child(stats)
	var sv := UiKit.vbox(stats, 4)
	sv.add_child(UiKit.label("Chỉ số gốc (cấp 1) và tăng trưởng", 16, UiKit.TEXT))
	var level1: Dictionary = form.get("level1", {})
	var growth: Dictionary = form.get("growth", {})
	sv.add_child(UiKit.label("ATK %s  ·  DEF %s  ·  TOUGH %s" % [str(level1.get("atk", 0)), str(level1.get("def", 0)), str(level1.get("tough", 0))], 14))
	sv.add_child(UiKit.label("Mỗi cấp: +%s ATK  ·  +%s DEF  ·  +%s TOUGH" % [str(growth.get("atk", 0)), str(growth.get("def", 0)), str(growth.get("tough", 0))], 14))
	var lvl10 := StatCalculator.compute_stats(form, 10, 0, {})
	sv.add_child(UiKit.label("Cấp 10 (công thức đã xác minh): ATK %s · DEF %s · TOUGH %s" % [str(int(lvl10.get("atk", 0))), str(int(lvl10.get("def", 0))), str(int(lvl10.get("tough", 0)))], 13, UiKit.MUTED))

	# Evolution chain.
	var chain := AppState.engine_root.cards.evolution_chain(hero_id)
	var evo := UiKit.panel(UiKit.PANEL_ALT)
	detail_box.add_child(evo)
	var ev := UiKit.vbox(evo, 4)
	ev.add_child(UiKit.label("Chuỗi tiến hóa", 16))
	if chain.size() <= 1:
		ev.add_child(UiKit.label("Không có bước tiến hóa.", 13, UiKit.MUTED))
	else:
		for i in chain.size():
			var cid: String = chain[i]
			var cform = AppState.card(cid)
			var label := "%d. %s (%s)" % [i + 1, AppState.card_name(cid), cid]
			if i + 1 < chain.size():
				var next_form = AppState.card(chain[i + 1])
				var items := ""
				if cform != null and cform.get("updateItems") is Array:
					items = " · vật phẩm: %s" % str(cform["updateItems"])
				label += "  →  %s%s" % [AppState.card_name(chain[i + 1]), items]
			ev.add_child(UiKit.label(label, 14))

	# Skills with Vietnamese description where available.
	var skills := UiKit.panel(UiKit.PANEL_ALT)
	detail_box.add_child(skills)
	var kv := UiKit.vbox(skills, 6)
	kv.add_child(UiKit.label("Kỹ năng", 16))
	var skill_ids: Array = []
	for key in ["skill1", "skill2"]:
		var sid := int(form.get(key, 0))
		if sid > 0:
			skill_ids.append(sid)
	if skill_ids.is_empty():
		kv.add_child(UiKit.label("Thẻ này không tham chiếu kỹ năng trực tiếp.", 13, UiKit.MUTED))
	for sid in skill_ids:
		var skill = AppState.engine_root.skills_db.skill(sid)
		if skill == null:
			continue
		var type_text := "loại %d" % int(skill.get("type", -1))
		var phase: String = AppState.engine_root.engine.triggers.trigger_of(int(skill.get("type", -1)))
		kv.add_child(UiKit.label("%s · %s · %s · %s" % [str(int(sid)), str(skill.get("name", "")), type_text, phase], 14, UiKit.ACCENT))
		kv.add_child(UiKit.label(AppState.skill_text(sid), 13, UiKit.TEXT))

	# Bond information (display only, strict mode never applies it).
	var bonds := AppState.bond_entries(form)
	var bond_panel := UiKit.panel(UiKit.PANEL_ALT)
	detail_box.add_child(bond_panel)
	var bv := UiKit.vbox(bond_panel, 4)
	bv.add_child(UiKit.label("Duyên hệ (chỉ hiển thị)", 16))
	if bonds.is_empty():
		bv.add_child(UiKit.label("Không có dữ liệu duyên hệ.", 13, UiKit.MUTED))
	for b in bonds:
		if not (b is Array) or b.size() < 3:
			continue
		bv.add_child(UiKit.label("%s · điều kiện %s · thưởng %s" % [str(b[0]), str(b[1]), str(b[2])], 13))

	var note := UiKit.label("Giá trị gốc giữ nguyên từ dữ liệu C 8.1. Duyên hệ không được áp dụng trong STRICT.", 12, UiKit.MUTED)
	detail_box.add_child(note)
