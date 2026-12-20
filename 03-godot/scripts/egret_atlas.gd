class_name EgretAtlas
extends RefCounted

## Đọc atlas kiểu Egret: sheet .png + .json {"frames": {...}} → AtlasTexture.
## Dùng: EgretAtlas.tex("res://egret/ui/homeUI.png", "res://egret/ui/homeUI.json", "downUIBg")

static var _frames: Dictionary = {}

static func frames_of(json_path: String) -> Dictionary:
	if _frames.has(json_path):
		return _frames[json_path]
	var out: Dictionary = {}
	if FileAccess.file_exists(json_path):
		var f := FileAccess.open(json_path, FileAccess.READ)
		if f != null:
			var parsed = JSON.parse_string(f.get_as_text())
			if parsed is Dictionary:
				out = parsed.get("frames", {})
	_frames[json_path] = out
	return out

static func tex(sheet_png: String, json_path: String, frame: String) -> Texture2D:
	var frames := frames_of(json_path)
	if not frames.has(frame):
		return null
	var fr: Dictionary = frames[frame]
	var sheet: Texture2D = load(sheet_png)
	if sheet == null:
		return null
	var at := AtlasTexture.new()
	at.atlas = sheet
	at.region = Rect2(float(fr.get("x", 0)), float(fr.get("y", 0)),
		float(fr.get("w", 0)), float(fr.get("h", 0)))
	at.filter_clip = true
	return at
