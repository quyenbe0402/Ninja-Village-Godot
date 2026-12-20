# CombatCard - one combatant: portrait, name, level/type, BP bar and state effects.
# Presentation only. It renders the replay frame view and never computes battle values.
class_name CombatCard
extends Panel

signal impact_finished

const CARD_SIZE := Vector2(210, 240)

var side := "allies"
var view: Dictionary = {}
var active := false
var dead := false
var edge_color := Color("3d8bfd")

var portrait: NinjaPortrait
var name_label: Label
var meta_label: Label
var type_label: Label
var badge_label: Label
var status_label: Label
var bar_bg: ProgressBar
var bar_ghost: ProgressBar
var bar_fill: ProgressBar
var bar_pct: Label
var bp_label: Label
var skills_label: Label
var ko_label: Label
var flash: ColorRect

var _built := false
var _bp_tween: Tween
var _ghost_tween: Tween
var _state_tween: Tween
var _base_modulate := Color(1, 1, 1, 1)

func setup(p_side: String) -> void:
	side = p_side
	edge_color = UiKit.ALLY if side == "allies" else UiKit.ENEMY
	custom_minimum_size = CARD_SIZE
	size = CARD_SIZE
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_build()
	_style()

func _build() -> void:
	if _built:
		return
	_built = true
	portrait = NinjaPortrait.new()
	portrait.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(portrait)

	name_label = _label(14, UiKit.TEXT)
	name_label.clip_text = true
	name_label.autowrap_mode = TextServer.AUTOWRAP_OFF

	meta_label = _label(11, UiKit.MUTED)
	type_label = _label(11, UiKit.ACCENT)
	badge_label = _label(10, UiKit.ACCENT)
	status_label = _label(10, UiKit.MUTED)
	status_label.clip_text = true
	status_label.autowrap_mode = TextServer.AUTOWRAP_OFF

	bar_bg = _bar()
	bar_ghost = _bar()
	bar_fill = _bar()
	bar_pct = _label(12, UiKit.TEXT)
	bar_pct.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	bar_pct.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	bp_label = _label(11, UiKit.MUTED)
	bp_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	skills_label = _label(9, UiKit.MUTED)
	skills_label.clip_text = true
	skills_label.autowrap_mode = TextServer.AUTOWRAP_OFF

	ko_label = _label(16, UiKit.ENEMY)
	ko_label.text = "GỤC"
	ko_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	ko_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	ko_label.add_theme_constant_override("outline_size", 5)
	ko_label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.75))
	ko_label.rotation = -0.14
	ko_label.visible = false

	flash = ColorRect.new()
	flash.color = Color(1, 1, 1, 0.0)
	flash.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(flash)

	_layout()

func _label(font_size: int, color: Color) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", font_size)
	l.add_theme_color_override("font_color", color)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	l.autowrap_mode = TextServer.AUTOWRAP_OFF
	add_child(l)
	return l

func _bar() -> ProgressBar:
	var b := ProgressBar.new()
	b.min_value = 0.0
	b.max_value = 100.0
	b.show_percentage = false
	b.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(b)
	return b

func _style() -> void:
	var sb := UiKit.style(UiKit.PANEL, 14)
	sb.border_width_left = 2
	sb.border_width_right = 2
	sb.border_width_top = 2
	sb.border_width_bottom = 2
	sb.border_color = edge_color.darkened(0.15)
	sb.shadow_color = Color(0, 0, 0, 0.35)
	sb.shadow_size = 6
	add_theme_stylebox_override("panel", sb)

	var empty := UiKit.style(Color(1, 1, 1, 0.08), 8)
	empty.content_margin_left = 0
	empty.content_margin_right = 0
	empty.content_margin_top = 0
	empty.content_margin_bottom = 0
	var ghost := UiKit.style(Color("ffd24a").darkened(0.25), 8)
	ghost.content_margin_left = 0
	ghost.content_margin_right = 0
	ghost.content_margin_top = 0
	ghost.content_margin_bottom = 0
	var fill := UiKit.style(edge_color, 8)
	fill.content_margin_left = 0
	fill.content_margin_right = 0
	fill.content_margin_top = 0
	fill.content_margin_bottom = 0
	bar_bg.add_theme_stylebox_override("background", empty)
	bar_bg.add_theme_stylebox_override("fill", empty)
	bar_ghost.add_theme_stylebox_override("background", empty)
	bar_ghost.add_theme_stylebox_override("fill", ghost)
	bar_fill.add_theme_stylebox_override("background", empty)
	bar_fill.add_theme_stylebox_override("fill", fill)

func _notification(what: int) -> void:
	if what == NOTIFICATION_RESIZED:
		_layout()

func _layout() -> void:
	if not _built:
		return
	var w := size.x
	var h := size.y
	var pad := 10.0
	var portrait_size := Vector2(minf(80.0, w * 0.40), minf(80.0, w * 0.40))
	portrait.position = Vector2(pad, pad)
	portrait.size = portrait_size
	var text_left := pad + portrait_size.x + 8.0
	var text_width := maxf(40.0, w - text_left - pad)
	name_label.position = Vector2(text_left, pad - 2.0)
	name_label.size = Vector2(text_width, 20.0)
	meta_label.position = Vector2(text_left, pad + 18.0)
	meta_label.size = Vector2(text_width, 16.0)
	type_label.position = Vector2(text_left, pad + 36.0)
	type_label.size = Vector2(text_width, 16.0)
	badge_label.position = Vector2(text_left, pad + 54.0)
	badge_label.size = Vector2(text_width, 14.0)
	status_label.position = Vector2(pad, pad + portrait_size.y + 4.0)
	status_label.size = Vector2(w - pad * 2.0, 14.0)

	var bar_y := h - 88.0
	bar_bg.position = Vector2(pad, bar_y)
	bar_bg.size = Vector2(w - pad * 2.0, 20.0)
	bar_ghost.position = bar_bg.position
	bar_ghost.size = bar_bg.size
	bar_fill.position = bar_bg.position
	bar_fill.size = bar_bg.size
	bar_pct.position = bar_bg.position
	bar_pct.size = bar_bg.size
	bp_label.position = Vector2(pad, bar_y + 20.0)
	bp_label.size = Vector2(w - pad * 2.0, 16.0)
	skills_label.position = Vector2(pad, bar_y + 36.0)
	skills_label.size = Vector2(w - pad * 2.0, 14.0)
	ko_label.position = portrait.position + Vector2(portrait.size.x * 0.5 - 34.0, portrait.size.y * 0.5 - 13.0)
	ko_label.size = Vector2(68.0, 26.0)
	ko_label.pivot_offset = ko_label.size * 0.5
	flash.position = Vector2.ZERO
	flash.size = size
	pivot_offset = size * 0.5

func initials_of(name: String) -> String:
	var parts := name.strip_edges().split(" ", false)
	var out := ""
	for p in parts:
		if out.length() >= 2:
			break
		out += p.substr(0, 1).to_upper()
	return out if out != "" else "?"

func apply_view(p_view: Dictionary, meta: Dictionary, is_active: bool, animate: bool, speed: int) -> void:
	if not _built:
		_build()
		_style()
	view = p_view
	active = is_active
	var unit_name := str(p_view.get("name", p_view.get("instanceId", "")))
	if unit_name == "":
		unit_name = str(p_view.get("instanceId", ""))
	name_label.text = unit_name
	var level := int(meta.get("level", 0))
	var star := int(meta.get("star", 0))
	var meta_parts: Array = []
	if level > 0:
		meta_parts.append("Lv.%d" % level)
	if star > 0:
		meta_parts.append(UiKit.star_text(star))
	meta_label.text = " · ".join(meta_parts)
	type_label.text = str(meta.get("styleText", ""))
	var alive_now: bool = p_view.get("alive", true) == true and float(p_view.get("power", 0)) > 0.0
	dead = not alive_now
	if dead:
		badge_label.text = ""
	elif is_active:
		badge_label.text = "ĐANG ĐẤU"
	else:
		badge_label.text = "DỰ BỊ"
	badge_label.add_theme_color_override("font_color", UiKit.ACCENT if is_active else UiKit.MUTED)
	var statuses: Array = p_view.get("statuses", [])
	status_label.text = "" if statuses.is_empty() else "Hiệu ứng: " + ", ".join(statuses)
	skills_label.text = str(meta.get("skillsText", ""))
	portrait.set_ninja(UiKit.ALLY if side == "allies" else UiKit.ENEMY, initials_of(unit_name))

	var target := BattlePresentation.bp_percent(p_view)
	var seconds := 0.35 / maxf(1.0, float(speed))
	if animate:
		if _bp_tween != null and _bp_tween.is_valid():
			_bp_tween.kill()
		if _ghost_tween != null and _ghost_tween.is_valid():
			_ghost_tween.kill()
		_bp_tween = create_tween()
		_bp_tween.tween_property(bar_fill, "value", target, seconds)
		_ghost_tween = create_tween()
		_ghost_tween.tween_property(bar_ghost, "value", target, seconds * 2.4)
	else:
		bar_fill.value = target
		bar_ghost.value = target
	bar_pct.text = "%d%%" % int(round(target))
	bp_label.text = "%d / %d BP" % [int(round(float(p_view.get("power", 0)))), int(round(float(p_view.get("initialPower", 0))))]
	portrait.set_state(dead, is_active)
	ko_label.visible = dead

func reset_state() -> void:
	dead = false
	ko_label.visible = false
	modulate = _base_modulate
	rotation = 0.0
	scale = Vector2.ONE
	if portrait != null:
		portrait.set_state(false, false)

func play_hit(lethal: bool, speed: int) -> void:
	var seconds := 0.35 / maxf(1.0, float(speed))
	if _state_tween != null and _state_tween.is_valid():
		_state_tween.kill()
	_state_tween = create_tween()
	var flash_color := Color("ff6b5e") if not lethal else Color("ffd24a")
	flash.color = Color(flash_color.r, flash_color.g, flash_color.b, 0.30)
	_state_tween.tween_property(flash, "color:a", 0.0, seconds)
	_state_tween.parallel().tween_property(self, "rotation", 0.05, seconds * 0.25)
	_state_tween.tween_property(self, "rotation", -0.04, seconds * 0.25)
	_state_tween.tween_property(self, "rotation", 0.0, seconds * 0.5)
	portrait.pulse()

func play_skill(speed: int) -> void:
	var seconds := 0.6 / maxf(1.0, float(speed))
	portrait.pulse()
	var ring := Panel.new()
	ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var sb := UiKit.style(Color(0, 0, 0, 0), 999)
	sb.border_width_left = 3
	sb.border_width_right = 3
	sb.border_width_top = 3
	sb.border_width_bottom = 3
	sb.border_color = UiKit.ACCENT
	ring.add_theme_stylebox_override("panel", sb)
	add_child(ring)
	ring.position = portrait.position - Vector2(6, 6)
	ring.size = portrait.size + Vector2(12, 12)
	ring.pivot_offset = ring.size * 0.5
	var tween := create_tween()
	tween.tween_property(ring, "scale", Vector2(1.55, 1.55), seconds)
	tween.parallel().tween_property(ring, "modulate:a", 0.0, seconds)
	tween.tween_callback(ring.queue_free)
	var glow := create_tween()
	glow.tween_property(portrait, "modulate", UiKit.ACCENT, seconds * 0.4)
	glow.tween_property(portrait, "modulate", Color(1, 1, 1, 1), seconds * 0.6)

func play_death(speed: int) -> void:
	var seconds := 0.7 / maxf(1.0, float(speed))
	dead = true
	ko_label.visible = true
	portrait.set_state(true, false)
	if _state_tween != null and _state_tween.is_valid():
		_state_tween.kill()
	_state_tween = create_tween()
	_state_tween.tween_property(self, "modulate", Color(0.55, 0.55, 0.62, 0.9), seconds)
	_state_tween.parallel().tween_property(self, "rotation", 0.10, seconds)
	_state_tween.parallel().tween_property(self, "scale", Vector2(0.94, 0.94), seconds)

func play_enter(speed: int) -> void:
	var seconds := 0.55 / maxf(1.0, float(speed))
	dead = false
	ko_label.visible = false
	portrait.set_state(false, false)
	modulate = Color(1, 1, 1, 0.0)
	scale = Vector2(0.82, 0.82)
	rotation = 0.0
	if _state_tween != null and _state_tween.is_valid():
		_state_tween.kill()
	_state_tween = create_tween()
	_state_tween.tween_property(self, "modulate", Color(1, 1, 1, 1), seconds)
	_state_tween.parallel().tween_property(self, "scale", Vector2(1, 1), seconds * 1.2).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	flash.color = Color(UiKit.ACCENT.r, UiKit.ACCENT.g, UiKit.ACCENT.b, 0.5)
	var fade := create_tween()
	fade.tween_property(flash, "color:a", 0.0, seconds * 1.4)

func play_revive(speed: int) -> void:
	play_enter(speed)
