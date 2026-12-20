# NinjaPortrait - placeholder portrait drawn from Godot nodes.
# No original art exists in this repository, so the portrait is a clean silhouette
# with the ninja initial and the team color. See docs/visual-battle README for the art list.
class_name NinjaPortrait
extends Control

var side_color := Color("3d8bfd")
var accent := Color("f0b429")
var initials := "?"
var dead := false
var acting := false
var _pulse := 0.0

func set_ninja(p_side_color: Color, p_initials: String) -> void:
	side_color = p_side_color
	initials = (p_initials if p_initials != "" else "?")
	if initials.length() > 2:
		initials = initials.substr(0, 2)
	queue_redraw()

func set_state(p_dead: bool, p_acting: bool) -> void:
	dead = p_dead
	acting = p_acting
	queue_redraw()

func pulse() -> void:
	_pulse = 1.0
	queue_redraw()

func _draw() -> void:
	var w := size.x
	var h := size.y
	if w <= 1.0 or h <= 1.0:
		return
	# Backdrop: vertical bands, no external texture.
	var top := side_color.darkened(0.62)
	var bottom := side_color.darkened(0.18)
	if dead:
		top = Color("2a3240")
		bottom = Color("3a4452")
	var bands := 10
	for i in bands:
		var t := float(i) / float(bands)
		var color := top.lerp(bottom, t)
		draw_rect(Rect2(0.0, h * t, w, h / float(bands) + 1.0), color, true)
	# Frame.
	draw_rect(Rect2(Vector2.ZERO, size), side_color.lightened(0.1) if not dead else Color("525c6b"), false, 2.0)
	# Silhouette: head + shoulders.
	var head_center := Vector2(w * 0.5, h * 0.40)
	var head_radius := w * 0.19
	var body_color := side_color.darkened(0.55) if not dead else Color("20262f")
	draw_circle(Vector2(w * 0.5, h * 1.02), w * 0.44, body_color)
	draw_circle(head_center, head_radius, body_color)
	# Headband with a trailing tie.
	var band := Rect2(head_center.x - head_radius, head_center.y - head_radius * 0.46, head_radius * 2.0, head_radius * 0.40)
	draw_rect(band, accent.darkened(0.35), true)
	draw_rect(band, accent, false, 1.0)
	draw_colored_polygon(PackedVector2Array([
		Vector2(head_center.x - head_radius, head_center.y - head_radius * 0.42),
		Vector2(head_center.x - head_radius * 1.9, head_center.y - head_radius * 0.18),
		Vector2(head_center.x - head_radius * 1.9, head_center.y + head_radius * 0.28)
	]), accent.darkened(0.25))
	# Initials as the visible placeholder label.
	var font := ThemeDB.fallback_font
	var font_size := maxi(12, int(w * 0.34))
	var text_size := font.get_string_size(initials, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size)
	draw_string(font, Vector2((w - text_size.x) * 0.5, head_center.y + h * 0.30), initials, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size, Color(1, 1, 1, 0.55 if not dead else 0.30))
	if dead:
		draw_line(Vector2(w * 0.2, h * 0.2), Vector2(w * 0.8, h * 0.8), Color(1, 0.35, 0.3, 0.75), 3.0)
		draw_line(Vector2(w * 0.8, h * 0.2), Vector2(w * 0.2, h * 0.8), Color(1, 0.35, 0.3, 0.75), 3.0)
	if acting:
		draw_rect(Rect2(Vector2.ZERO, size), accent, false, 3.0)
