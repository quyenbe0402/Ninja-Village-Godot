class_name BattleScreen
extends Control

## M5 — trận auto-battle, dựng theo cấu trúc video mốc #2 (f2):
##   nền sân đấu + 5 ninja bên trái (HP xanh) + quái bên phải (HP đỏ + tên)
##   trên trái: AUTO · x2 · wave x/3     hai bên: ATK/DEF
##   damage popup chữ nổi (tên chiêu, -DEF, -ATK) bay lên rồi mờ dần
## Asset: egret/battle/battle_bg.jpg + atlas battleUI + ninjiaHeadUI.

const ALLY_IDS := [108, 127, 129, 101, 90]
const ALLY_HP := 14000.0
const ENEMY_HP := 26000.0

var _ally_bars: Array = []
var _enemy_bar: ProgressBar
var _popup_layer: Control
var _wave := 1
var _auto := true

func _ready() -> void:
	_build_background()
	_build_hud()
	_build_fighters()
	_popup_layer = Control.new()
	UiKit.place(self, _popup_layer, [0, 0, 720, 1280])
	_popup_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_start_loop()

# ---------------------------------------------------------------- nền + HUD
func _build_background() -> void:
	var bg := UiKit.sprite(self, load("res://egret/battle/battle_bg.jpg"), [0, 0, 720, 1280])
	if bg.texture == null:
		bg.modulate = Color(0.2, 0.05, 0.05)
	# tối hai bên cho dễ đọc chữ
	var veil := ColorRect.new()
	veil.color = Color(0.05, 0.0, 0.0, 0.25)
	UiKit.place(self, veil, [0, 0, 720, 1280])

func _build_hud() -> void:
	# AUTO / x2
	UiKit.label(self, "AUTO", 20, Color(1, 0.95, 0.6) if _auto else Color(0.6, 0.6, 0.6), Vector2(24, 1130), 3)
	UiKit.label(self, "x2", 20, Color(1, 0.95, 0.6), Vector2(120, 1130), 3)
	# wave
	UiKit.label(self, "wave %d/%d" % [_wave, 3], 18, Color(1, 0.9, 0.6), Vector2(24, 170), 3)
	# ATK/DEF hai bên
	UiKit.label(self, "ATK 6931", 18, Color(1, 0.95, 0.7), Vector2(24, 960), 3)
	UiKit.label(self, "DEF 5511", 18, Color(1, 0.95, 0.7), Vector2(24, 990), 3)

	# tên quái + thanh máu đỏ
	UiKit.label(self, "Lava Monster", 20, Color(1, 0.9, 0.75), Vector2(470, 250), 3)
	_enemy_bar = _make_bar(Vector2(450, 280), Vector2(230, 22), Color(0.85, 0.12, 0.10))
	_enemy_bar.max_value = ENEMY_HP
	_enemy_bar.value = ENEMY_HP

func _make_bar(pos: Vector2, size: Vector2, color: Color) -> ProgressBar:
	var bar := ProgressBar.new()
	bar.show_percentage = false
	bar.position = pos
	bar.size = size
	bar.custom_minimum_size = size
	var fill := StyleBoxFlat.new()
	fill.bg_color = color
	fill.set_corner_radius_all(8)
	var back := StyleBoxFlat.new()
	back.bg_color = Color(0.08, 0.04, 0.04, 0.9)
	back.set_corner_radius_all(8)
	bar.add_theme_stylebox_override("fill", fill)
	bar.add_theme_stylebox_override("background", back)
	add_child(bar)
	return bar

# ---------------------------------------------------------------- lực lượng
func _build_fighters() -> void:
	for i in ALLY_IDS.size():
		var x := 40.0 + float(i) * 128.0
		var head := UiKit.atlas("ninjiaHeadUI", "n_%d" % int(ALLY_IDS[i]))
		if head != null:
			UiKit.sprite(self, head, [x, 700 + float(i % 2) * 40, 120, 120])
		var bar := _make_bar(Vector2(x + 4, 826 + float(i % 2) * 40), Vector2(112, 14), Color(0.25, 0.8, 0.25))
		bar.max_value = ALLY_HP
		bar.value = ALLY_HP
		_ally_bars.append(bar)

	var boss := UiKit.atlas("ninjiaHeadUI", "n_21")
	if boss != null:
		UiKit.sprite(self, boss, [470, 330, 200, 200])

# ---------------------------------------------------------------- vòng lặp test
func _start_loop() -> void:
	_loop()

func _loop() -> void:
	while is_inside_tree():
		await get_tree().create_timer(0.9).timeout
		if not is_inside_tree():
			return
		_tick()

func _tick() -> void:
	# quái mất máu + popup sát thương
	_enemy_bar.value = max(0.0, _enemy_bar.value - 1800.0)
	_popup("Chakra Enhanced Strength", Vector2(420, 360), Color(1, 0.9, 0.35))
	_popup("DEF -5511", Vector2(470, 420), Color(0.85, 0.95, 1.0))
	if _enemy_bar.value <= 0.0:
		_wave += 1
		_enemy_bar.value = ENEMY_HP
		if _wave > 3:
			_wave = 1
	# đồng đội cũng bị đánh
	for bar in _ally_bars:
		bar.value = max(0.0, bar.value - randf() * 900.0)
		if bar.value <= 0.0:
			bar.value = ALLY_HP

func _popup(text: String, pos: Vector2, color: Color) -> void:
	var lb := UiKit.label(_popup_layer, text, 24, color, pos, 4)
	lb.modulate.a = 1.0
	var tween := create_tween()
	tween.set_parallel(true)
	tween.tween_property(lb, "position", pos + Vector2(0, -90), 1.2)
	tween.tween_property(lb, "modulate:a", 0.0, 1.2)
	tween.chain().tween_callback(lb.queue_free)
