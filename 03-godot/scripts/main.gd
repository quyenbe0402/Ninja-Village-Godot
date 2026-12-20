extends Control

## Điểm vào + chế độ chụp ảnh chấm mốc video.
##   godot --path 03-godot -- --shot=/tmp/m1.png
## Chế độ chụp dựng UI trong SubViewport 720x1280 để ảnh luôn đúng design size
## (cửa sổ trên desktop có thể bị WM cắt còn ~1131px chiều cao).

const DESIGN := Vector2i(720, 1280)

var screen: Control
var _vp: SubViewport

func _ready() -> void:
	var shot_path := ""
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--shot="):
			shot_path = arg.substr(7)

	if shot_path != "":
		_vp = SubViewport.new()
		_vp.size = DESIGN
		_vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
		_vp.transparent_bg = false
		add_child(_vp)
		screen = Control.new()
		screen.size = Vector2(DESIGN)
		_vp.add_child(screen)
	else:
		screen = Control.new()
		screen.set_anchors_preset(Control.PRESET_FULL_RECT)
		add_child(screen)

	var screen_name := ""
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--screen="):
			screen_name = arg.substr(9)
	_build_chrome()
	show_screen(screen_name)
	if shot_path != "":
		_capture(shot_path)

const SCREENS := ["village", "squad", "bag", "battle", "battle"]

## Thanh dưới + thanh thông báo: dựng 1 lần từ layout HomeUISkin, dùng cho mọi màn
func _build_chrome() -> void:
	var layout: Dictionary = UiKit.read_json("res://data/layout_home.json")
	if layout == null:
		return
	var index := 0
	for e in layout["elements"]:
		var tag := str(e.get("tag", ""))
		var src := str(e.get("source", ""))
		var rect: Array = e["rect"]
		if str(e.get("id", "")) == "gonggaolan":
			var bar := UiKit.sprite(screen, UiKit.atlas("homeUI", src), rect)
			bar.set_meta("village_only", true)
		elif tag == "ToggleButton":
			var btn := Button.new()
			btn.flat = true
			btn.focus_mode = Control.FOCUS_NONE
			UiKit.place(screen, btn, rect)
			var tex := UiKit.atlas("homeUI", src)
			if tex != null:
				UiKit.sprite(btn, tex, [0, 0, float(rect[2]), float(rect[3])])
			var idx := index
			btn.pressed.connect(func(): show_screen(SCREENS[idx]))
			index += 1
		elif str(e.get("id", "")) == "downUIBg":
			UiKit.sprite(screen, UiKit.atlas("homeUI", src), rect)
	var time_label := UiKit.label(screen, "System Time: 2017-11-15 18:21:43", 20,
		Color8(105, 105, 105), Vector2(47, 12), 0)
	time_label.set_meta("village_only", true)
	for child in screen.get_children():
		child.set_meta("chrome", true)

func show_screen(name: String) -> void:
	_clear()
	var view: Control = null
	match name:
		"bag":
			view = BagScreen.new()
		"squad":
			view = SquadScreen.new()
		"battle":
			view = BattleScreen.new()
		_:
			view = VillageScreen.new()
	if view != null:
		screen.add_child(view)
		screen.move_child(view, 0)
	# thanh thông báo + System Time chỉ thuộc màn làng
	for child in screen.get_children():
		if child.has_meta("village_only"):
			child.visible = (name == "" or name == "village")

func show_village() -> void:
	show_screen("village")

func _clear() -> void:
	# chỉ xoá màn nội dung, giữ chrome (thanh tab) đã dựng
	for child in screen.get_children():
		if not child.has_meta("chrome"):
			child.queue_free()

func _capture(path: String) -> void:
	await get_tree().create_timer(1.2).timeout
	await RenderingServer.frame_post_draw
	var tex := _vp.get_texture()
	var img := tex.get_image()
	var err := img.save_png(path)
	print("shot %s err=%d size=%dx%d" % [path, err, img.get_width(), img.get_height()])
	get_tree().quit()
