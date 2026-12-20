# UiKit - small helpers so every screen uses the same colors and spacing.
class_name UiKit
extends RefCounted

const BG := Color("0a0f1a")
const PANEL := Color("141d2b")
const PANEL_ALT := Color("1b2637")
const TEXT := Color("e8eef7")
const MUTED := Color("8fa3bb")
const ACCENT := Color("f0b429")
const ALLY := Color("3d8bfd")
const ENEMY := Color("d9534f")
const OK := Color("3fb950")
const WARN := Color("e3b341")

static func style(color: Color, radius: int = 10) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = color
	sb.corner_radius_top_left = radius
	sb.corner_radius_top_right = radius
	sb.corner_radius_bottom_left = radius
	sb.corner_radius_bottom_right = radius
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	return sb

static func label(text: String, size: int = 16, color: Color = TEXT) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l

static func button(text: String, callback: Callable, color: Color = PANEL_ALT) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(0, 46)
	b.add_theme_font_size_override("font_size", 17)
	b.add_theme_stylebox_override("normal", style(color))
	b.add_theme_stylebox_override("hover", style(color.lightened(0.12)))
	b.add_theme_stylebox_override("pressed", style(color.darkened(0.15)))
	b.add_theme_color_override("font_color", TEXT)
	if callback.is_valid():
		b.pressed.connect(callback)
	return b

static func panel(color: Color = PANEL) -> PanelContainer:
	var p := PanelContainer.new()
	p.add_theme_stylebox_override("panel", style(color))
	return p

static func vbox(parent: Node, separation: int = 8) -> VBoxContainer:
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", separation)
	parent.add_child(v)
	return v

static func hbox(parent: Node, separation: int = 8) -> HBoxContainer:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", separation)
	parent.add_child(h)
	return h

static func scroll(parent: Node) -> ScrollContainer:
	var s := ScrollContainer.new()
	s.size_flags_vertical = Control.SIZE_EXPAND_FILL
	s.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	parent.add_child(s)
	return s

static func clear_children(node: Node) -> void:
	for child in node.get_children():
		node.remove_child(child)
		child.queue_free()

static func separator(parent: Node) -> void:
	var line := ColorRect.new()
	line.color = Color(1, 1, 1, 0.08)
	line.custom_minimum_size = Vector2(0, 1)
	parent.add_child(line)

static func star_text(star: int) -> String:
	return "★".repeat(maxi(1, star))

static func outcome_text(outcome: String) -> String:
	match outcome:
		"allies_win": return "Phe ta thắng"
		"enemies_win": return "Phe địch thắng"
		"draw": return "Hòa"
		"max_rounds": return "Hết số vòng"
		"unsupported": return "STRICT không mô phỏng"
		_: return outcome
