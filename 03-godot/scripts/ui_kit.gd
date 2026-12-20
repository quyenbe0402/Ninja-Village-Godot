class_name UiKit
extends RefCounted

## Helper dựng UI từ layout sinh ra bởi tools/gen_layout.py (EXML gốc trong APK).

const ATLASES := {
	"homeUI": ["res://egret/ui/homeUI.png", "res://egret/ui/homeUI.json"],
	"villageUI": ["res://egret/ui/villageUI.png", "res://egret/ui/villageUI.json"],
	"kuangUI": ["res://egret/ui/kuangUI.png", "res://egret/ui/kuangUI.json"],
	"iconUI": ["res://egret/ui/iconUI.png", "res://egret/ui/iconUI.json"],
	"commonUI": ["res://egret/ui/commonUI.png", "res://egret/ui/commonUI.json"],
	"listBuilding": ["res://egret/ui/listBuilding.png", "res://egret/ui/listBuilding.json"],
	"buildingUI": ["res://egret/ui/buildingUI.png", "res://egret/ui/buildingUI.json"],
	"ninjiaHeadUI": ["res://egret/ninjia/ninjiaHeadUI.png", "res://egret/ninjia/ninjiaHeadUI.json"],
	"backpackUI": ["res://egret/ui/backpackUI.png", "res://egret/ui/backpackUI.json"],
	"numberUI": ["res://egret/ui/numberUI.png", "res://egret/ui/numberUI.json"],
	"decoratorUI": ["res://egret/ui/decoratorUI.png", "res://egret/ui/decoratorUI.json"],
	"tools": ["res://egret/tools/tools.png", "res://egret/tools/tools.json"],
	"equipment": ["res://egret/equipment/equipment.png", "res://egret/equipment/equipment.json"],
	"gems": ["res://egret/gems/gems.png", "res://egret/gems/gems.json"],
}

## "villageUI_json.icon_zhao" → atlas;  "night_jpg" / "zhujiemian_bg1_png" → file rời
static func source_texture(source: String) -> Texture2D:
	if source == "":
		return null
	if source.find("_json.") > 0:
		var parts := source.split("_json.", true, 1)
		var frames := EgretAtlas.frames_of(_atlas_json(parts[0]))
		if frames.has(parts[1]):
			return EgretAtlas.tex(_atlas_png(parts[0]), _atlas_json(parts[0]), parts[1])
		return null
	if source.ends_with("_jpg"):
		var jpg := "res://egret/scene/%s.jpg" % source.trim_suffix("_jpg")
		return load(jpg) if ResourceLoader.exists(jpg) else null
	if source.ends_with("_png"):
		var png := "res://egret/scene/%s.png" % source.trim_suffix("_png")
		return load(png) if ResourceLoader.exists(png) else null
	return null

static func _atlas_png(group: String) -> String:
	return ATLASES[group][0] if ATLASES.has(group) else ""

static func _atlas_json(group: String) -> String:
	return ATLASES[group][1] if ATLASES.has(group) else ""

static func atlas(group: String, frame: String) -> Texture2D:
	if not ATLASES.has(group):
		return null
	return EgretAtlas.tex(ATLASES[group][0], ATLASES[group][1], frame)

static func place(parent: Node, node: Control, rect: Array) -> Control:
	var x := float(rect[0])
	var y := float(rect[1])
	var w := float(rect[2])
	var h := float(rect[3])
	node.position = Vector2(x, y)
	if w > 0.0 and h > 0.0:
		node.size = Vector2(w, h)
		node.custom_minimum_size = Vector2(w, h)
	parent.add_child(node)
	return node

static func sprite(parent: Node, tex: Texture2D, rect: Array, keep_aspect := false) -> TextureRect:
	var tr := TextureRect.new()
	tr.texture = tex
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED if keep_aspect else TextureRect.STRETCH_SCALE
	tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
	place(parent, tr, rect)
	return tr

static func label(parent: Node, txt: String, size: int, color: Color, pos: Vector2,
		outline := 3) -> Label:
	var lb := Label.new()
	lb.text = txt
	lb.add_theme_font_size_override("font_size", size)
	lb.add_theme_color_override("font_color", color)
	if outline > 0:
		lb.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.9))
		lb.add_theme_constant_override("outline_size", outline)
	lb.position = pos
	parent.add_child(lb)
	return lb

static func read_json(path: String) -> Variant:
	if not FileAccess.file_exists(path):
		push_warning("thiếu %s" % path)
		return null
	return JSON.parse_string(FileAccess.open(path, FileAccess.READ).get_as_text())
