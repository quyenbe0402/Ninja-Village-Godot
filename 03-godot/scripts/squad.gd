class_name SquadScreen
extends Control

## M4 — khu đội hình, dựng theo `SquadAreaSkin.exml`:
##   dải cuộn đội hình  scrSquadNinjia [109.25,124.08,610.17,165]
##   chân dung giữa    imgCurrentNinjia [168,391,384,384]
##   bảng tên           [193.5,867,333,84]  + txtNinjiaName (294, 903.94)
##   ô trang bị         gpNinjiaEquipment [450,391.5,270,555]
##   ô kỹ năng          gpNinjiaSkill     [7.5,526.5,255,420]
##   gpAbility          [15,0,690,75]

const ROSTER_IDS := [108, 127, 129, 101, 90, 46, 12, 7]
var _current := 0

func _ready() -> void:
	_build()

func _build() -> void:
	var bg := UiKit.sprite(self, load("res://egret/scene/bg.jpg"), [0, 0, 720, 1280])
	bg.z_index = -10
	UiKit.sprite(self, load("res://egret/scene/zhujiemian_bg1.png"), [0, 0, 720, 180])

	var skin: Dictionary = UiKit.read_json("res://data/skins/SquadAreaSkin.json")
	if skin != null:
		for e in skin["elements"]:
			var src := str(e.get("source", ""))
			if e.get("text", "") != "":
				var c: Array = e.get("color", [255, 255, 255])
				var r: Array = e["rect"]
				UiKit.label(self, str(e["text"]), int(e.get("size", 20)),
					Color8(int(c[0]), int(c[1]), int(c[2])), Vector2(float(r[0]), float(r[1])))
			elif src != "" and str(e.get("tag", "")) == "Image" and not src.begins_with("{"):
				UiKit.sprite(self, UiKit.source_texture(src), e["rect"])

	# dải giấy cuộn chứa 8 chân dung
	UiKit.sprite(self, UiKit.atlas("commonUI", "juanzhou2_2"), [0, 104, 720, 225])
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 6)
	UiKit.place(self, row, [110, 124, 610, 165])
	for i in ROSTER_IDS.size():
		var head := UiKit.atlas("ninjiaHeadUI", "n_%d" % int(ROSTER_IDS[i]))
		var card := Button.new()
		card.flat = true
		card.focus_mode = Control.FOCUS_NONE
		card.custom_minimum_size = Vector2(148, 160)
		row.add_child(card)
		var idx := i
		card.pressed.connect(func(): _select(idx))
		if head != null:
			UiKit.sprite(card, head, [4, 0, 140, 140])
		UiKit.label(card, "Lv 120", 14, Color(1, 0.96, 0.75), Vector2(44, 138))

	_show_ninja(0)

func _select(index: int) -> void:
	var old := get_node_or_null("CurrentNinja")
	if old != null:
		old.queue_free()
	for child in get_children():
		if str(child.name).begins_with("Dynamic"):
			child.queue_free()
	_show_ninja(index)

func _show_ninja(index: int) -> void:
	_current = index
	var id := int(ROSTER_IDS[index])
	var head := UiKit.atlas("ninjiaHeadUI", "n_%d" % id)
	if head != null:
		var big := TextureRect.new()
		big.texture = head
		big.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		big.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		UiKit.place(self, big, [168, 380, 384, 384])
		big.name = "CurrentNinja"

	# bảng tên
	var plaque := UiKit.sprite(self, UiKit.atlas("commonUI", "renwumingzibg"), [193.5, 867, 333, 84])
	plaque.name = "DynamicPlaque"
	var name_label := UiKit.label(self, _ninja_name(id), 26, Color(1, 0.95, 0.7), Vector2(230, 890), 3)
	name_label.name = "DynamicName"

	# ô trang bị: 4 khung (ARMS/ARMOR ×2) theo bố cục gpNinjiaEquipment
	var slot_pos := [[480.0, 404.0], [480.0, 660.0], [610.0, 404.0], [610.0, 660.0]]
	var slot_kind := ["ADD ARMS", "ADD ARMORS", "ADD ARMS", "ADD ARMORS"]
	for i in slot_pos.size():
		var p: Array = slot_pos[i]
		var frame := UiKit.atlas("kuangUI", "kuang1")
		if frame != null:
			UiKit.sprite(self, frame, [float(p[0]), float(p[1]), 125, 125])
		UiKit.label(self, str(slot_kind[i]), 12, Color(1, 0.93, 0.7),
			Vector2(float(p[0]) + 8, float(p[1]) + 52), 2)

	# kỹ năng: 2 skill chính + 4 magic (khung + tên)
	var skill_pos := [[30.0, 545.0], [30.0, 690.0], [150.0, 545.0], [150.0, 690.0]]
	for i in skill_pos.size():
		var p: Array = skill_pos[i]
		var frame := UiKit.atlas("kuangUI", "kuang1")
		if frame != null:
			UiKit.sprite(self, frame, [float(p[0]), float(p[1]), 110, 110])
		UiKit.label(self, "Skill %d" % (i + 1), 12, Color(1, 0.93, 0.7),
			Vector2(float(p[0]) + 10, float(p[1]) + 82), 2)

	# gpAbility: Attack / Defense / Exploit
	UiKit.sprite(self, UiKit.atlas("commonUI", "wenzi_bg1"), [15, 34, 690, 37.5])
	UiKit.sprite(self, UiKit.atlas("villageUI", "icon_gongji"), [15, 15, 75, 75])
	UiKit.sprite(self, UiKit.atlas("villageUI", "icon_fangyu"), [247, 15, 75, 75])
	UiKit.sprite(self, UiKit.atlas("villageUI", "icon_zhangong"), [457, 15, 75, 75])
	UiKit.label(self, "117230", 20, Color(1, 0.96, 0.7), Vector2(95, 34), 2)
	UiKit.label(self, "380094", 20, Color(1, 0.96, 0.7), Vector2(327, 34), 2)
	UiKit.label(self, "34m", 20, Color(1, 0.96, 0.7), Vector2(537, 34), 2)

func _ninja_name(id: int) -> String:
	var table: Dictionary = UiKit.read_json("res://data/NinjiaInfo_En.json")
	if table != null and table.has(str(id)):
		return str(table[str(id)].get("nname", "Ninja"))
	return "Ninja %d" % id
