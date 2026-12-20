class_name VillageScreen
extends Control

## Màn làng — dựng theo đúng nguồn trong APK 1.0.6:
##   data/layout_village.json  ← VillageAreaSkin.exml
##   data/layout_home.json     ← HomeUISkin.exml
##   data/village_buttons.json ← code VillageArea (toạ độ nút đặt bằng code)
## LƯU Ý: công trình trong làng là DragonBones (building_<id>_<lv>_ske_dbmv);
## ở mốc M1 dùng sprite tĩnh lb_* của atlas listBuilding làm stand-in.

# Giá trị người chơi lấy từ frame mốc 06-tai-lieu/video/f1/021.jpg
const PLAYER := {
	"name": "Forever Mirin", "vip": 7, "level": 120,
	"exp_cur": 2, "exp_max": 1289, "gold": "1176m", "gem": "157k",
	"energy": 31, "energy_max": 417, "bp": "1/1",
	"attack": "117230", "defense": "380094", "exploit": "34m",
	"roster": [108, 127, 129, 101, 90],
}

const VILLAGE_OFFSET_Y := 48.0   # Main.baseViewArea.y

var screen_root: Control

func _ready() -> void:
	screen_root = Control.new()
	screen_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(screen_root)
	_build_village()


# ---------------------------------------------------------------- vùng làng
func _build_village() -> void:
	var area := Control.new()
	area.position = Vector2(0, VILLAGE_OFFSET_Y)
	area.size = Vector2(720, 1166)
	screen_root.add_child(area)

	var back := ColorRect.new()
	back.color = Color(0.03, 0.04, 0.08)
	UiKit.place(area, back, [0, 0, 720, 1166])
	back.z_index = -3

	var layout: Dictionary = UiKit.read_json("res://data/layout_village.json")
	if layout == null:
		return

	# nền + dải giấy: lấy theo đúng rect trong skin, ảnh thật night.jpg
	for e in layout["elements"]:
		var id := str(e.get("id", ""))
		var src := str(e.get("source", ""))
		if id == "imgBuildingBg":
			var bg := UiKit.sprite(area, load("res://egret/scene/night.jpg"), e["rect"])
			bg.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
			bg.z_index = -2
		elif id == "imgPlayerInfo":
			var band := UiKit.sprite(area, UiKit.source_texture(src), e["rect"])
			band.z_index = -1
		elif e.get("text", "") != "":
			var c: Array = e.get("color", [255, 255, 255])
			var rect: Array = e["rect"]
			UiKit.label(area, str(e.get("text", "")), int(e.get("size", 20)),
				Color8(int(c[0]), int(c[1]), int(c[2])),
				Vector2(float(rect[0]), float(rect[1])))
		elif src != "" and str(e.get("tag", "")) == "Image":
			UiKit.sprite(area, UiKit.source_texture(src), e["rect"])

	# nền đất: mỗi "trang" trong scrListBuilding dùng night-1/day-1 (480x188 ×1.5)
	UiKit.sprite(area, load("res://egret/scene/night-1.png"), [0, 1166.0 - 282.0, 720, 282.0])

	# toà nhà stand-in (M1) — chờ DragonBones
	var buildings := [
		["lb_13", 0.05, 1040.0, 150.0],
		["lb_7", 0.22, 1030.0, 160.0],
		["lb_4", 0.47, 1010.0, 230.0],
		["lb_11", 0.73, 1020.0, 180.0],
		["lb_15", 0.91, 1050.0, 135.0],
	]
	for item in buildings:
		var t := UiKit.atlas("listBuilding", str(item[0]))
		if t == null:
			continue
		var w := float(item[3])
		var h: float = w * float(t.get_height()) / max(1.0, float(t.get_width()))
		UiKit.sprite(area, t, [720.0 * float(item[1]) - w * 0.5, float(item[2]) - h * 0.5, w, h], true)

	_build_top_bar(area)
	_build_roster(area)
	_build_side_buttons(area)

## gpInfo + gpAbility đã có rect trong layout; ở đây chỉ chồng nội dung động.
func _build_top_bar(area: Control) -> void:
	var info := Control.new()
	UiKit.place(area, info, [0, 0, 720, 90])

	UiKit.sprite(info, UiKit.atlas("iconUI", "vip"), [7.5, 0, 63, 63])
	UiKit.label(info, str(PLAYER["name"]), 25, Color(0.98, 0.91, 0.36), Vector2(93, 10))
	UiKit.sprite(info, UiKit.atlas("kuangUI", "dengjibg"), [0, 48, 306, 63])
	UiKit.sprite(info, UiKit.atlas("kuangUI", "tiaobg1"), [109.5, 55.5, 186, 28.5])
	UiKit.sprite(info, UiKit.atlas("kuangUI", "tiao_jingyan"), [109.5, 55.5, 186, 28.5])
	UiKit.label(info, "%d/%d" % [int(PLAYER["exp_cur"]), int(PLAYER["exp_max"])], 14,
		Color(0.98, 0.9, 0.76), Vector2(148, 60))
	UiKit.label(info, "Lv %d" % int(PLAYER["level"]), 20, Color(1, 0.95, 0.75), Vector2(12, 68))

	# vàng / ngọc
	UiKit.sprite(info, UiKit.atlas("kuangUI", "jinbibg"), [318, 7.5, 180, 33])
	UiKit.sprite(info, UiKit.atlas("iconUI", "jinbi"), [318, 3, 45, 45])
	UiKit.label(info, str(PLAYER["gold"]), 19, Color(1, 0.95, 0.7), Vector2(366, 10))
	UiKit.sprite(info, UiKit.atlas("kuangUI", "jinbibg"), [318, 52.5, 180, 33])
	UiKit.sprite(info, UiKit.atlas("iconUI", "zuanshi"), [318, 49.5, 45, 45])
	UiKit.label(info, str(PLAYER["gem"]), 19, Color(1, 0.95, 0.7), Vector2(366, 55))

	# energy / physical (B.P)
	UiKit.sprite(info, UiKit.atlas("iconUI", "jingli"), [477, 13.5, 52.5, 27])
	UiKit.sprite(info, UiKit.atlas("kuangUI", "tiaobg2"), [536, 15, 180, 34.5])
	UiKit.sprite(info, UiKit.atlas("kuangUI", "tiao_jingli"), [536, 15, 180, 34.5])
	UiKit.label(info, "%d/%d" % [int(PLAYER["energy"]), int(PLAYER["energy_max"])], 13,
		Color(0.98, 0.9, 0.76), Vector2(600, 22))
	UiKit.sprite(info, UiKit.atlas("iconUI", "tili"), [477, 60, 51, 27])
	UiKit.sprite(info, UiKit.atlas("kuangUI", "tiaobg2"), [536, 57, 180, 34.5])
	UiKit.label(info, str(PLAYER["bp"]), 13, Color(0.98, 0.9, 0.76), Vector2(612, 64))

	# gpAbility (38, 102.97) scale 1.5 — Attack/Defense/Exploit
	var abil := Control.new()
	UiKit.place(area, abil, [38, 102.97, 645, 75])
	UiKit.sprite(abil, UiKit.atlas("commonUI", "wenzi_bg1"), [0, 19.5, 630, 37.5])
	UiKit.sprite(abil, UiKit.atlas("villageUI", "icon_gongji"), [0, 0, 75, 75])
	UiKit.sprite(abil, UiKit.atlas("villageUI", "icon_fangyu"), [195, 0, 75, 75])
	UiKit.sprite(abil, UiKit.atlas("villageUI", "icon_zhangong"), [390, 0, 75, 75])
	UiKit.label(abil, str(PLAYER["attack"]), 22, Color(1, 0.96, 0.7), Vector2(80, 24))
	UiKit.label(abil, str(PLAYER["defense"]), 22, Color(1, 0.96, 0.7), Vector2(275, 24))
	UiKit.label(abil, str(PLAYER["exploit"]), 22, Color(1, 0.96, 0.7), Vector2(470, 24))

## scrVillageNinjia: rect lấy từ layout; item là chân dung ninja thật (ninjiaHeadUI)
func _build_roster(area: Control) -> void:
	var layout: Dictionary = UiKit.read_json("res://data/layout_village.json")
	var rect := [48.0, 187.0, 628.0, 135.0]
	for e in layout["elements"]:
		if str(e.get("id", "")) == "scrVillageNinjia":
			rect = e["rect"]
			break
	var row := HBoxContainer.new()
	UiKit.place(area, row, [float(rect[0]), float(rect[1]), float(rect[2]), float(rect[3])])
	row.add_theme_constant_override("separation", 7)
	var ids: Array = PLAYER["roster"]
	for i in ids.size():
		var card := Control.new()
		card.custom_minimum_size = Vector2(118, 132)
		row.add_child(card)
		var head := UiKit.atlas("ninjiaHeadUI", "n_%d" % int(ids[i]))
		if head != null:
			UiKit.sprite(card, head, [6, 2, 106, 106])
		UiKit.label(card, "Lv %d" % int(PLAYER["level"]), 14, Color(1, 0.96, 0.75), Vector2(34, 104))

## Nút hai bên: toạ độ từ code VillageArea (x=5; right = width - w*scale - 5)
func _build_side_buttons(area: Control) -> void:
	var data: Dictionary = UiKit.read_json("res://data/village_buttons.json")
	if data == null:
		return
	for side in ["left", "right"]:
		for b in data[side]:
			var w := float(b["w"]) * float(b["scale"])
			var h := float(b["h"]) * float(b["scale"])
			var x := 5.0 if side == "left" else 720.0 - w - 5.0
			var holder := Control.new()
			UiKit.place(area, holder, [x, float(b["y"]), w, h])
			var btn := Button.new()
			btn.flat = true
			btn.focus_mode = Control.FOCUS_NONE
			UiKit.place(holder, btn, [0, 0, w, h])
			var tex := UiKit.atlas("villageUI", str(b["frame"]))
			if tex != null:
				UiKit.sprite(btn, tex, [0, 0, w, h])
			var action := str(b.get("action", ""))
			if action != "":
				btn.pressed.connect(func(): _on_side_button(action))
			if int(b.get("badge", 0)) > 0:
				UiKit.label(holder, str(int(b["badge"])), 20, Color(1, 0.25, 0.2), Vector2(0, -6), 4)

func _on_side_button(action: String) -> void:
	var main := get_tree().current_scene
	if main == null or not main.has_method("show_screen"):
		return
	match action:
		"bag", "shop", "messages":
			main.show_screen("bag")
		"pumping", "activity", "fortune":
			main.show_screen("squad")
		"feedback":
			main.show_screen("battle")

# ---------------------------------------------------------------- (chrome ở main.gd)
func _build_home_skin() -> void:
	var layout: Dictionary = UiKit.read_json("res://data/layout_home.json")
	if layout == null:
		return
	for e in layout["elements"]:
		var tag := str(e.get("tag", ""))
		var src := str(e.get("source", ""))
		if tag == "ToggleButton":
			var rect: Array = e["rect"]
			var btn := Button.new()
			btn.flat = true
			btn.focus_mode = Control.FOCUS_NONE
			UiKit.place(screen_root, btn, rect)
			var tex := UiKit.source_texture(src)
			if tex == null:
				tex = UiKit.atlas("homeUI", src)
			if tex != null:
				UiKit.sprite(btn, tex, [0, 0, float(rect[2]), float(rect[3])])
		elif tag == "Image" and src != "":
			UiKit.sprite(screen_root, UiKit.source_texture(src), e["rect"])
		elif e.get("text", "") != "":
			var c: Array = e.get("color", [105, 105, 105])
			var rect: Array = e["rect"]
			UiKit.label(screen_root, str(e.get("text", "")), int(e.get("size", 20)),
				Color8(int(c[0]), int(c[1]), int(c[2])),
				Vector2(float(rect[0]), float(rect[1])), 0)

	# thời gian hệ thống như game gốc (lbSystemTime = lbTitle.x + lbTitle.width + 5)
	UiKit.label(screen_root, "System Time:", 20, Color8(105, 105, 105), Vector2(47, 12), 0)
	UiKit.label(screen_root, "2017-11-15 18:21:43", 20, Color8(105, 105, 105), Vector2(170, 12), 0)
