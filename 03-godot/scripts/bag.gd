class_name BagScreen
extends Control

## M2 — túi đồ, dựng theo `PlayerBackpackWindowSkin.exml` + code `PlayerBackpackWindow`.
##   tab dọc: (2,125) Items · (2,295) Ninjas · (2,465) Equips · (2,635) Stones, 97.5x193.5
##   scroller lưới: [98, 131.75, 615, 785]
##   panel chi tiết: y=912.5 h=217.5, tên (90,950), mô tả (30,1002.5)
## Dữ liệu: data/Tools_En.json (bảng thật bóc từ APK).

const GRID_RECT := [98.0, 131.75, 615.0, 785.0]
const TAB_Y := [125.0, 295.0, 465.0, 635.0]
const TAB_FRAMES := [
	["backpackUI", "button_daoju", "button_daoju_anxia"],
	["backpackUI", "button_renzhe", "button_renzhe_anxia"],
	["backpackUI", "button_zhuangbei", "button_zhuangbei_anxia"],
	["backpackUI", "baoshi_normal", "baoshi_pressed"],
]

var _tab := 0
var _grid: Control
var _tool_rows: Array = []

func _ready() -> void:
	_build_frame()
	var tab := 0
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--tab="):
			tab = int(arg.substr(6))
	_select_tab(tab)

# ---------------------------------------------------------------- khung màn
func _build_frame() -> void:
	var skin: Dictionary = UiKit.read_json("res://data/skins/PlayerBackpackWindowSkin.json")
	if skin != null:
		for e in skin["elements"]:
			var id := str(e.get("id", ""))
			var src := str(e.get("source", ""))
			var rect: Array = e["rect"]
			if id == "bg":
				continue
			if e.get("text", "") != "":
				var c: Array = e.get("color", [255, 255, 255])
				UiKit.label(self, str(e["text"]), int(e.get("size", 20)),
					Color8(int(c[0]), int(c[1]), int(c[2])),
					Vector2(float(rect[0]), float(rect[1])))
			elif src != "" and str(e.get("tag", "")) == "Image":
				UiKit.sprite(self, UiKit.source_texture(src), rect)

	# nền giấy (bg_jpg) nằm dưới cùng
	var bg := UiKit.sprite(self, load("res://egret/scene/bg.jpg"), [0, 0, 720, 1280])
	bg.z_index = -10

	# 4 tab dọc
	for i in TAB_FRAMES.size():
		var frame: Array = TAB_FRAMES[i]
		var tex := UiKit.atlas(str(frame[0]), str(frame[1]))
		var btn := Button.new()
		btn.flat = true
		btn.focus_mode = Control.FOCUS_NONE
		UiKit.place(self, btn, [2, TAB_Y[i], 97.5, 193.5])
		if tex != null:
			UiKit.sprite(btn, tex, [0, 0, 97.5, 193.5], true)
		var idx := i
		btn.pressed.connect(func(): _select_tab(idx))
		print("DBG tab", i, " pos=", btn.position, " size=", btn.size, " vis=", btn.visible, " children=", btn.get_child_count())

	# lưới + panel chi tiết
	_grid = Control.new()
	UiKit.place(self, _grid, GRID_RECT)
	_grid.clip_contents = true

	UiKit.sprite(self, UiKit.source_texture("decoratorUI_json.bg2_shuoming"), [0, 912.5, 720, 217.5])

	# số liệu trên cụm gpTop (skin để trống text — game đổ dữ liệu vào bằng code)
	UiKit.label(self, "1176m", 18, Color(1, 0.95, 0.7), Vector2(250, 30), 2)
	UiKit.label(self, "157k", 18, Color(1, 0.95, 0.7), Vector2(250, 70), 2)
	UiKit.label(self, "31/417", 15, Color(1, 0.95, 0.7), Vector2(520, 36), 2)
	UiKit.label(self, "1/1", 15, Color(1, 0.95, 0.7), Vector2(530, 75), 2)

func _select_tab(index: int) -> void:
	print("DBG build done, children=", get_child_count())
	_tab = index
	for child in _grid.get_children():
		child.queue_free()
	match index:
		0:
			_fill_tools()
		1:
			_fill_ninjas()
		2:
			_fill_equips()
		3:
			_fill_gems()

# ---------------------------------------------------------------- tab Items
func _fill_tools() -> void:
	var table = UiKit.read_json("res://data/Tools_En.json")
	if table == null:
		table = {}
	var ids: Array = []
	for key in table.keys():
		var row: Dictionary = table[key]
		if int(row.get("ttype", 0)) == 0:
			ids.append(key)
	ids.sort_custom(func(a, b): return int(a) < int(b))
	ids = ids.slice(0, 15)

	var cols := 3
	var cell := 150.0
	var pad := 24.0
	for i in ids.size():
		var row: Dictionary = table[str(ids[i])]
		var x := 20.0 + float(i % cols) * (cell + pad)
		var y := 10.0 + float(i / cols) * (cell + pad)
		_make_tool_cell(str(ids[i]), row, x, y, cell)

	_show_detail(ids)

func _fill_ninjas() -> void:
	var table: Dictionary = UiKit.read_json("res://data/NinjiaInfo_En.json")
	var ids: Array = []
	for key in table.keys():
		ids.append(key)
	ids.sort_custom(func(a, b): return int(table[b]["nstar"]) < int(table[a]["nstar"]))
	ids = ids.slice(0, 15)
	for i in ids.size():
		var row: Dictionary = table[str(ids[i])]
		var x := 20.0 + float(i % 3) * 174.0
		var y := 10.0 + float(i / 3) * 174.0
		var cell := Control.new()
		UiKit.place(_grid, cell, [x, y, 150, 186])
		var frame := UiKit.atlas("kuangUI", "kuang1")
		if frame != null:
			UiKit.sprite(cell, frame, [0, 0, 150, 150])
		var head := UiKit.atlas("ninjiaHeadUI", "n_%s" % str(ids[i]))
		if head != null:
			UiKit.sprite(cell, head, [16, 16, 118, 118], true)
		var stars := ""
		for n in int(row.get("nstar", 1)):
			stars += "★"
		UiKit.label(cell, stars, 14, Color(1, 0.85, 0.25), Vector2(6, 126), 2)
		UiKit.label(cell, str(row.get("nname", "")), 13, Color(1, 0.96, 0.82), Vector2(0, 152), 2)
	_show_custom_detail("Ninjas", "Chọn một ninja để xem chi tiết (mở tab BArray).")

func _fill_equips() -> void:
	var table: Dictionary = UiKit.read_json("res://data/EquipmentInfo_En.json")
	var ids: Array = []
	for key in table.keys():
		ids.append(key)
	ids.sort_custom(func(a, b): return int(table[b]["estar"]) < int(table[a]["estar"]))
	ids = ids.slice(0, 15)
	for i in ids.size():
		var row: Dictionary = table[str(ids[i])]
		var x := 20.0 + float(i % 3) * 174.0
		var y := 10.0 + float(i / 3) * 174.0
		var cell := Control.new()
		UiKit.place(_grid, cell, [x, y, 150, 186])
		var frame := UiKit.atlas("kuangUI", "kuang1")
		if frame != null:
			UiKit.sprite(cell, frame, [0, 0, 150, 150])
		var icon := UiKit.atlas("equipment", "e_%s" % str(ids[i]))
		if icon != null:
			UiKit.sprite(cell, icon, [18, 18, 114, 114], true)
		var stars := ""
		for n in int(row.get("estar", 1)):
			stars += "★"
		UiKit.label(cell, stars, 14, Color(1, 0.85, 0.25), Vector2(6, 126), 2)
		UiKit.label(cell, str(row.get("ename", "")), 13, Color(1, 0.96, 0.82), Vector2(0, 152), 2)
	_show_custom_detail("Equips", "Trang bị: tấn công %s / phòng thủ %s" % [
		str(table[str(ids[0])].get("eattack", 0)), str(table[str(ids[0])].get("edefense", 0))])

func _fill_gems() -> void:
	var frames: Dictionary = EgretAtlas.frames_of("res://egret/gems/gems.json")
	var keys: Array = frames.keys()
	keys.sort()
	for i in mini(keys.size(), 15):
		var x := 20.0 + float(i % 3) * 174.0
		var y := 10.0 + float(i / 3) * 174.0
		var cell := Control.new()
		UiKit.place(_grid, cell, [x, y, 150, 186])
		var frame := UiKit.atlas("kuangUI", "kuang1")
		if frame != null:
			UiKit.sprite(cell, frame, [0, 0, 150, 150])
		var gem := UiKit.atlas("gems", str(keys[i]))
		if gem != null:
			UiKit.sprite(cell, gem, [18, 18, 114, 114], true)
		UiKit.label(cell, str(keys[i]), 13, Color(1, 0.96, 0.82), Vector2(0, 152), 2)
	_show_custom_detail("Stones", "Đá quý trong túi (atlas gems của bản gốc).")

func _show_custom_detail(title: String, detail: String) -> void:
	UiKit.label(self, title, 22, Color(1, 0.95, 0.8), Vector2(90, 946), 2)
	UiKit.label(self, detail, 16, Color(0.96, 0.92, 0.82), Vector2(30, 1000), 2)

func _make_tool_cell(tool_id: String, row: Dictionary, x: float, y: float, size: float) -> void:
	var cell := Control.new()
	UiKit.place(_grid, cell, [x, y, size, size + 36])

	# khung vàng lấy từ ToolControlSkin (kuangUI.kuang1)
	var frame := UiKit.atlas("kuangUI", "kuang1")
	if frame != null:
		UiKit.sprite(cell, frame, [0, 0, size, size])

	var icon := UiKit.atlas("tools", "t_%s" % tool_id)
	if icon != null:
		UiKit.sprite(cell, icon, [size * 0.12, size * 0.12, size * 0.76, size * 0.76], true)

	# số sao (tstar) + số lượng
	var star := int(row.get("tstar", 1))
	var stars := ""
	for i in star:
		stars += "★"
	UiKit.label(cell, stars, 14, Color(1, 0.85, 0.25), Vector2(6, size - 24), 2)
	var count := 12 + (int(tool_id) * 7) % 88
	UiKit.label(cell, "x%d" % count, 16, Color(1, 0.95, 0.7), Vector2(size - 48, 4), 3)
	UiKit.label(cell, str(row.get("tname", "")), 13, Color(1, 0.96, 0.82), Vector2(0, size + 2), 2)

func _show_detail(ids: Array) -> void:
	if ids.is_empty():
		return
	var table: Dictionary = UiKit.read_json("res://data/Tools_En.json")
	var row: Dictionary = table[str(ids[0])]
	UiKit.label(self, str(row.get("tname", "")), 22, Color(1, 0.95, 0.8), Vector2(90, 946), 2)
	var text := str(row.get("tdes", ""))
	if text == "":
		text = str(row.get("tsdes", ""))
	var desc := UiKit.label(self, text.substr(0, 200), 16, Color(0.96, 0.92, 0.82),
		Vector2(30, 994), 2)
	desc.size = Vector2(500, 80)
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	var use := Button.new()
	use.text = "Use"
	use.add_theme_font_size_override("font_size", 20)
	use.add_theme_color_override("font_color", Color(0.15, 0.2, 0.05))
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.55, 0.85, 0.25)
	sb.border_color = Color(0.95, 0.95, 0.6)
	sb.set_border_width_all(3)
	sb.set_corner_radius_all(20)
	use.add_theme_stylebox_override("normal", sb)
	UiKit.place(self, use, [560, 1000, 130, 52])
