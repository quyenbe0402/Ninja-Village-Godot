# BattleArena - the visual battle stage: two combatants facing each other, reserves,
# skill banners, impact, damage numbers, death and replacement, victory overlay.
# It only reads replay frames (engine events). It never changes battle state.
class_name BattleArena
extends Control

signal results_requested
signal replay_requested

const RESERVE_HEIGHT := 124.0
const HEADER_HEIGHT := 26.0

var field: Control
var effect_layer: Control
var cards: Dictionary = {}
# instance id -> reserve chip, so effects can reach a ninja that is not on the active pair.
var reserve_nodes: Dictionary = {}
var last_effect_unit := ""
var last_effect_is_card := false
var home: Dictionary = {}
var shown: Dictionary = {"allies": "", "enemies": ""}
var meta: Dictionary = {}

var title_left: Label
var title_right: Label
var banner: PanelContainer
var banner_label: Label
var round_banner: Label
var reserve_box: HBoxContainer
var reserve_left: HFlowContainer
var reserve_right: HFlowContainer
var reserve_left_title: Label
var reserve_right_title: Label
var victory_layer: Control

var speed := 1
var combat_model := "SEQUENTIAL_BP_V1"
var _scenario: Dictionary = {}
var _victory_shown := false
var _moving := false
var _move_tween: Tween

func setup(scenario: Dictionary, p_combat_model: String) -> void:
	_scenario = scenario
	combat_model = p_combat_model
	_build_meta()

func _ready() -> void:
	_build()

func _build_meta() -> void:
	meta = {}
	for side in ["allies", "enemies"]:
		for unit in _scenario.get(side, []):
			if not (unit is Dictionary):
				continue
			var id := str(unit.get("instanceId", ""))
			var hero_id := str(unit.get("heroId", ""))
			var form = null
			if AppState != null:
				form = AppState.card(hero_id)
			var star := 0
			var style := -1
			var name := str(unit.get("name", ""))
			if form is Dictionary:
				star = int(form.get("star", 0))
				style = int(form.get("style", -1))
				if name.strip_edges() == "":
					name = str(form.get("name", "")).strip_edges()
			if name.strip_edges() == "":
				name = hero_id
			var skill_ids: Array = unit.get("skills", []) if unit.get("skills") is Array else []
			var style_text := "" if style < 0 else "Kiểu %d" % style
			meta[id] = {
				"level": int(unit.get("level", 0)),
				"star": star,
				"style": style,
				"styleText": style_text,
				"skillsText": _skills_text(skill_ids)
			}

func _skills_text(skill_ids: Array) -> String:
	if skill_ids.is_empty():
		return "Không có kỹ năng trực tiếp"
	var names: Array = []
	var count := 0
	for sid in skill_ids:
		if count >= 2:
			break
		var label := BattlePresentation.skill_label(AppState.engine_root if AppState != null else null, sid)
		if label != "":
			names.append(label)
		count += 1
	return "KN: " + ", ".join(names)

func _build() -> void:
	if field != null:
		return
	mouse_filter = Control.MOUSE_FILTER_IGNORE

	field = Control.new()
	field.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(field)

	cards["allies"] = CombatCard.new()
	cards["allies"].setup("allies")
	field.add_child(cards["allies"])
	cards["enemies"] = CombatCard.new()
	cards["enemies"].setup("enemies")
	field.add_child(cards["enemies"])

	effect_layer = Control.new()
	effect_layer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	field.add_child(effect_layer)

	title_left = _title(UiKit.ALLY)
	title_right = _title(UiKit.ENEMY)
	title_right.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT

	banner = PanelContainer.new()
	var sb := UiKit.style(Color("1a2434", 0.96), 10)
	sb.border_width_left = 0
	sb.border_width_right = 0
	sb.border_width_top = 0
	sb.border_width_bottom = 2
	sb.border_color = UiKit.ACCENT
	banner.add_theme_stylebox_override("panel", sb)
	banner.visible = false
	banner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	banner.z_index = 6
	field.add_child(banner)
	banner_label = UiKit.label("", 20, UiKit.ACCENT)
	banner_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	banner_label.autowrap_mode = TextServer.AUTOWRAP_OFF
	banner_label.clip_text = true
	banner.add_child(banner_label)

	round_banner = UiKit.label("", 30, UiKit.TEXT)
	round_banner.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	round_banner.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	round_banner.visible = false
	round_banner.mouse_filter = Control.MOUSE_FILTER_IGNORE
	round_banner.z_index = 5
	field.add_child(round_banner)

	reserve_box = HBoxContainer.new()
	reserve_box.add_theme_constant_override("separation", 10)
	add_child(reserve_box)

	var left_col := VBoxContainer.new()
	left_col.add_theme_constant_override("separation", 3)
	left_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	reserve_box.add_child(left_col)
	reserve_left_title = UiKit.label("DỰ BỊ PHE TA", 13, UiKit.ALLY)
	left_col.add_child(reserve_left_title)
	reserve_left = HFlowContainer.new()
	reserve_left.add_theme_constant_override("h_separation", 4)
	reserve_left.add_theme_constant_override("v_separation", 3)
	left_col.add_child(reserve_left)

	var right_col := VBoxContainer.new()
	right_col.add_theme_constant_override("separation", 3)
	right_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	reserve_box.add_child(right_col)
	reserve_right_title = UiKit.label("DỰ BỊ PHE ĐỊCH", 13, UiKit.ENEMY)
	reserve_right_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	right_col.add_child(reserve_right_title)
	reserve_right = HFlowContainer.new()
	reserve_right.alignment = FlowContainer.ALIGNMENT_END
	reserve_right.add_theme_constant_override("h_separation", 4)
	reserve_right.add_theme_constant_override("v_separation", 3)
	right_col.add_child(reserve_right)

	victory_layer = Control.new()
	victory_layer.visible = false
	victory_layer.mouse_filter = Control.MOUSE_FILTER_STOP
	victory_layer.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(victory_layer)

	_layout()

func _title(color: Color) -> Label:
	var l := Label.new()
	l.add_theme_font_size_override("font_size", 14)
	l.add_theme_color_override("font_color", color)
	l.add_theme_constant_override("outline_size", 4)
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.6))
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(l)
	return l

func _notification(what: int) -> void:
	if what == NOTIFICATION_RESIZED:
		_layout()

func _layout() -> void:
	if field == null:
		return
	var w := size.x
	var h := size.y
	if w <= 1.0 or h <= 1.0:
		return
	title_left.position = Vector2(10, 2)
	title_left.size = Vector2(w * 0.5 - 12, HEADER_HEIGHT)
	title_left.text = "PHE TA"
	title_right.position = Vector2(w * 0.5 + 2, 2)
	title_right.size = Vector2(w * 0.5 - 12, HEADER_HEIGHT)
	title_right.text = "PHE ĐỊCH"

	var field_h := maxf(160.0, h - RESERVE_HEIGHT - HEADER_HEIGHT - 6.0)
	field.position = Vector2(0, HEADER_HEIGHT)
	field.size = Vector2(w, field_h)
	effect_layer.position = Vector2.ZERO
	effect_layer.size = field.size

	var card_w := clampf(w * 0.42, 190.0, 310.0)
	var card_h := card_w * 1.16
	var center_y := field_h * 0.54 - card_h * 0.5
	home = {
		"allies": Vector2(8.0, center_y),
		"enemies": Vector2(w - 8.0 - card_w, center_y)
	}
	for side in ["allies", "enemies"]:
		var card: CombatCard = cards[side]
		if _move_tween != null and _move_tween.is_valid() and not _moving:
			_move_tween.kill()
		card.size = Vector2(card_w, card_h)
		if not _moving:
			card.position = home[side]

	var banner_width := clampf(banner.get_combined_minimum_size().x + 24.0, 180.0, w - 24.0)
	banner.size = Vector2(banner_width, 38.0)
	banner.position = Vector2((w - banner_width) * 0.5, 4.0)
	round_banner.position = Vector2(0, field_h * 0.5 - 40)
	round_banner.size = Vector2(w, 44)

	reserve_box.position = Vector2(8, field_h + HEADER_HEIGHT + 4)
	reserve_box.size = Vector2(w - 16, RESERVE_HEIGHT - 10)
	queue_redraw()

func _draw() -> void:
	var w := size.x
	var h := size.y
	if w <= 1.0 or h <= 1.0:
		return
	var field_top := HEADER_HEIGHT
	var field_bottom := field_top + (field.size.y if field != null else h - RESERVE_HEIGHT)
	draw_rect(Rect2(0, 0, w, h), UiKit.PANEL, true)
	# Sky bands inside the fighting field.
	var bands := 14
	var top := Color("0b1421")
	var bottom := Color("1c2b41")
	for i in bands:
		var t := float(i) / float(bands)
		draw_rect(Rect2(0, field_top + (field_bottom - field_top) * t, w, (field_bottom - field_top) / float(bands) + 1.0), top.lerp(bottom, t), true)
	# Moon and stars give the stage depth without using any external art.
	var moon_center := Vector2(w * 0.74, field_top + 76.0)
	draw_circle(moon_center, 34.0, Color(1.0, 0.94, 0.78, 0.07))
	draw_circle(moon_center, 24.0, Color(1.0, 0.94, 0.78, 0.13))
	for i in 10:
		var star_x := fmod(float(i) * 137.0 + 41.0, w - 20.0) + 10.0
		var star_y := field_top + 18.0 + fmod(float(i) * 73.0, 180.0)
		draw_circle(Vector2(star_x, star_y), 1.4, Color(1, 1, 1, 0.18))
	# Ground.
	var ground_y := field_bottom - 44.0
	# Hills behind the fighters.
	var hill_back := PackedVector2Array([
		Vector2(0, ground_y), Vector2(0, ground_y - 54), Vector2(w * 0.22, ground_y - 96),
		Vector2(w * 0.46, ground_y - 58), Vector2(w * 0.68, ground_y - 104), Vector2(w, ground_y - 62),
		Vector2(w, ground_y)
	])
	draw_colored_polygon(hill_back, Color(0.08, 0.12, 0.19))
	draw_polyline(hill_back, Color(1, 1, 1, 0.05), 1.0)
	draw_rect(Rect2(0, ground_y, w, 44), Color("091019"), true)
	draw_line(Vector2(0, ground_y), Vector2(w, ground_y), Color(1, 1, 1, 0.10), 2.0)
	# Center mark.
	var cx := w * 0.5
	draw_line(Vector2(cx, field_top + 10), Vector2(cx, ground_y), Color(1, 1, 1, 0.05), 2.0)
	for i in 5:
		var y := ground_y + 8 + i * 7
		var half := 90.0 - i * 12.0
		draw_line(Vector2(cx - half, y), Vector2(cx + half, y), Color(1, 1, 1, 0.05), 1.0)
	# Separate the reserve strip.
	draw_rect(Rect2(0, field_bottom, w, h - field_bottom), UiKit.PANEL.darkened(0.15), true)
	draw_line(Vector2(0, field_bottom), Vector2(w, field_bottom), Color(1, 1, 1, 0.12), 1.0)

# ---------- data ----------

func set_speed(p_speed: int) -> void:
	speed = BattlePresentation.clamp_speed(p_speed)

func _card_for(side: String) -> CombatCard:
	return cards[side]

func _view_for(frame: Dictionary, side: String) -> Dictionary:
	var combat: Dictionary = frame.get("combat", {}) if frame.get("combat") is Dictionary else {}
	var key := "activeAllies" if side == "allies" else "activeEnemies"
	var active_id := str(combat.get(key, ""))
	var view := BattlePresentation.card_of(frame, active_id)
	if not view.is_empty():
		# A frame that still names an eliminated ninja must not bring the old card back.
		var previous_id := str(shown.get(side, ""))
		if previous_id != "" and previous_id != active_id and view.get("alive", true) != true:
			var previous := BattlePresentation.card_of(frame, previous_id)
			if not previous.is_empty() and previous.get("alive", false) == true:
				return previous
		return view
	var previous := BattlePresentation.card_of(frame, str(shown.get(side, "")))
	if not previous.is_empty():
		return previous
	var units: Array = frame.get(side, [])
	if not units.is_empty():
		return units[0]
	return {}

func _update_cards(frame: Dictionary, animate: bool) -> void:
	for side in ["allies", "enemies"]:
		var view := _view_for(frame, side)
		if view.is_empty():
			continue
		var id := str(view.get("instanceId", ""))
		var card: CombatCard = cards[side]
		var is_new := id != str(shown.get(side, "")) and str(shown.get(side, "")) != ""
		var m: Dictionary = meta.get(id, {})
		var active_flag := BattlePresentation.is_active(frame, side, id)
		# Frames before the first active_pair (battle.init) carry no active id yet.
		# The first living ninja of the roster is the one on stage.
		var combat: Dictionary = frame.get("combat", {}) if frame.get("combat") is Dictionary else {}
		var active_key := "activeAllies" if side == "allies" else "activeEnemies"
		if str(combat.get(active_key, "")) == "":
			active_flag = float(view.get("power", 0)) > 0.0
		card.apply_view(view, m, active_flag, animate, speed)
		shown[side] = id
		if is_new and animate:
			var was_dead: bool = float(view.get("power", 0)) > 0.0
			if was_dead:
				card.play_enter(speed)

func _update_reserves(frame: Dictionary) -> void:
	_fill_reserve(reserve_left, frame, "allies")
	_fill_reserve(reserve_right, frame, "enemies")

func _fill_reserve(box: HFlowContainer, frame: Dictionary, side: String) -> void:
	UiKit.clear_children(box)
	for id in reserve_nodes.keys():
		if not is_instance_valid(reserve_nodes[id]):
			reserve_nodes.erase(id)
	# Filter first: the ninja on stage and dead ninjas are not reserve entries.
	var ids: Array = []
	for raw in BattlePresentation.reserve_ids(frame, side):
		var id := str(raw)
		if id == str(shown.get(side, "")) or ids.has(id):
			continue
		ids.append(id)
	if ids.is_empty():
		box.add_child(_chip("Không còn dự bị", UiKit.MUTED, false))
		return
	for index in ids.size():
		var id := str(ids[index])
		var view := BattlePresentation.card_of(frame, id)
		var name := str(view.get("name", id))
		var pct := int(round(BattlePresentation.bp_percent(view)))
		# Number and highlight the filtered list, so the next ninja is always entry 1.
		var text := "%d. %s %d%%" % [index + 1, name, pct]
		if index == 0:
			text = "▶ " + text
		var chip := _chip(text, UiKit.ACCENT if index == 0 else UiKit.TEXT, index == 0)
		box.add_child(chip)
		reserve_nodes[id] = chip

func _chip(text: String, color: Color, next: bool) -> PanelContainer:
	var panel := PanelContainer.new()
	var sb := UiKit.style(UiKit.PANEL_ALT, 7)
	sb.content_margin_left = 6
	sb.content_margin_right = 6
	sb.content_margin_top = 2
	sb.content_margin_bottom = 2
	if next:
		sb.border_width_left = 1
		sb.border_width_right = 1
		sb.border_width_top = 1
		sb.border_width_bottom = 1
		sb.border_color = UiKit.ACCENT
	panel.add_theme_stylebox_override("panel", sb)
	var label := UiKit.label(text, 13, color)
	label.autowrap_mode = TextServer.AUTOWRAP_OFF
	panel.add_child(label)
	return panel

# ---------- playback ----------

func apply_frame(frame: Dictionary, prev_frame: Dictionary, animate: bool = true) -> void:
	if field == null:
		_build()
	_update_cards(frame, animate)
	_show_replacement(frame, animate)
	_update_reserves(frame)
	if not animate:
		return
	_play_cue(frame, prev_frame)

# On a unit.replaced frame the replay still lists the eliminated ninja as active.
# Show the incoming ninja now, so the replacement animation has a visible body.
func _show_replacement(frame: Dictionary, animate: bool) -> void:
	if str(frame.get("kind", "")) != "unit.replaced":
		return
	var ev: Dictionary = frame.get("event", {}) if frame.get("event") is Dictionary else {}
	var side := str(ev.get("side", ""))
	var replacement = ev.get("replacementInstanceId")
	if side == "" or replacement == null:
		return
	var replacement_id := str(replacement)
	var view := BattlePresentation.card_of(frame, replacement_id)
	if view.is_empty():
		return
	var card: CombatCard = cards[side]
	# The incoming ninja is on stage from this frame on, so its badge is active.
	card.apply_view(view, meta.get(replacement_id, {}), BattlePresentation.is_active(frame, side, replacement_id), animate, speed)
	shown[side] = replacement_id
	if animate:
		card.play_enter(speed)

func _play_cue(frame: Dictionary, _prev_frame: Dictionary) -> void:
	var cue := BattlePresentation.cue_kind(frame)
	var seconds := BattlePresentation.frame_seconds(cue, speed)
	match cue:
		"start":
			_show_round(frame)
		"skill":
			_show_skill(frame, seconds)
		"collision":
			_play_collision(frame, seconds)
		"damage":
			_play_damage(frame, seconds)
		"death":
			_play_death(frame, seconds)
		"replace":
			_play_replace(frame, seconds)
		"revive":
			_play_revive(frame, seconds)
		"end":
			pass

func _show_round(frame: Dictionary) -> void:
	var round_number := int(frame.get("round", 0))
	var combat: Dictionary = frame.get("combat", {}) if frame.get("combat") is Dictionary else {}
	if combat_model.begins_with("SEQUENTIAL_BP_"):
		round_banner.text = "LƯỢT %d" % round_number
	else:
		round_banner.text = "VÒNG %d" % round_number
	round_banner.visible = true
	round_banner.modulate = Color(1, 1, 1, 0)
	round_banner.scale = Vector2(0.85, 0.85)
	round_banner.pivot_offset = round_banner.size * 0.5
	var seconds := BattlePresentation.frame_seconds("start", speed)
	var tween := create_tween()
	tween.tween_property(round_banner, "modulate:a", 1.0, seconds * 0.25)
	tween.parallel().tween_property(round_banner, "scale", Vector2(1, 1), seconds * 0.35).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tween.tween_interval(seconds * 0.3)
	tween.tween_property(round_banner, "modulate:a", 0.0, seconds * 0.25)
	tween.tween_callback(func(): round_banner.visible = false)

func _show_skill(frame: Dictionary, seconds: float) -> void:
	var actor := BattlePresentation.actor_id(frame)
	var label := BattlePresentation.skill_label(AppState.engine_root if AppState != null else null, BattlePresentation.skill_id(frame))
	if label == "":
		label = "Kỹ năng"
	banner_label.text = label
	banner.size = Vector2.ZERO
	banner.reset_size()
	var banner_width := clampf(banner.get_combined_minimum_size().x + 24.0, 180.0, field.size.x - 24.0)
	banner.size = Vector2(banner_width, 34.0)
	banner.position = Vector2((field.size.x - banner_width) * 0.5, -6.0)
	banner.visible = true
	banner.modulate = Color(1, 1, 1, 0)
	var tween := create_tween()
	tween.tween_property(banner, "modulate:a", 1.0, seconds * 0.2)
	tween.parallel().tween_property(banner, "position:y", 4.0, seconds * 0.25)
	tween.tween_interval(seconds * 0.45)
	tween.tween_property(banner, "modulate:a", 0.0, seconds * 0.25)
	tween.tween_callback(func(): banner.visible = false)
	if actor != "":
		_play_skill_effect(actor)

# ---------- effect routing ----------
# Every effect is tied to one instanceId. A ninja that is not on the active pair
# flashes its reserve chip instead of touching the other fighter's card.

func _unit_node(unit_id: String) -> Control:
	if unit_id == "":
		return null
	for side in ["allies", "enemies"]:
		if str(shown.get(side, "")) == unit_id:
			return cards[side]
	if reserve_nodes.has(unit_id):
		var node = reserve_nodes[unit_id]
		if is_instance_valid(node) and (node as Node).get_parent() != null:
			return node
	return null

func _unit_center(unit_id: String) -> Vector2:
	var node := _unit_node(unit_id)
	if node == null:
		return Vector2(field.size.x * 0.5, field.size.y * 0.5)
	return node.get_global_rect().get_center() - effect_layer.get_global_rect().position

func _note_effect(unit_id: String, node: Control) -> void:
	last_effect_unit = unit_id
	last_effect_is_card = node is CombatCard

func _flash_unit(unit_id: String) -> void:
	var node := _unit_node(unit_id)
	_note_effect(unit_id, node)
	if node == null:
		return
	if node is CombatCard:
		(node as CombatCard).play_skill(speed)
		return
	var tween := create_tween()
	tween.tween_property(node, "modulate", UiKit.ACCENT, 0.14 / float(speed))
	tween.tween_property(node, "modulate", Color(1, 1, 1, 1), 0.36 / float(speed))
	_burst(_unit_center(unit_id), UiKit.ACCENT)

func _play_skill_effect(actor: String) -> void:
	_flash_unit(actor)

func _hurt_unit(unit_id: String, lethal: bool) -> void:
	var node := _unit_node(unit_id)
	_note_effect(unit_id, node)
	if node == null:
		return
	if node is CombatCard:
		(node as CombatCard).play_hit(lethal, speed)
		return
	var color := Color("ffd24a") if lethal else Color("ff6b5e")
	var tween := create_tween()
	tween.tween_property(node, "modulate", color, 0.12 / float(speed))
	tween.tween_property(node, "modulate", Color(1, 1, 1, 1), 0.3 / float(speed))
	_burst(_unit_center(unit_id), color)

func _play_collision(frame: Dictionary, seconds: float) -> void:
	var attacker := BattlePresentation.actor_id(frame)
	var defender := BattlePresentation.target_id(frame)
	var atk_side := BattlePresentation.side_of(frame, attacker)
	var def_side := BattlePresentation.side_of(frame, defender)
	if atk_side == "" or def_side == "":
		return
	var atk_node := _unit_node(attacker)
	var def_node := _unit_node(defender)
	if atk_node == null or def_node == null:
		return
	if atk_node is not CombatCard:
		# The attacker is not on stage right now: no travel animation, but the hit still lands.
		_impact(frame, atk_node, def_node, attacker, defender)
		return
	var atk_card: CombatCard = atk_node
	var start: Vector2 = home[atk_side]
	var other: Vector2 = def_node.position
	var direction := signf(other.x - start.x)
	var approach := Vector2(start.x + direction * absf(other.x - start.x) * 0.62, start.y)
	if _move_tween != null and _move_tween.is_valid():
		_move_tween.kill()
	_move_tween = create_tween()
	_moving = true
	_move_tween.tween_property(atk_card, "position", approach, seconds * 0.30).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	_move_tween.tween_callback(func(): _impact(frame, atk_card, def_node, attacker, defender))
	_move_tween.tween_property(atk_card, "position", start, seconds * 0.32).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	_move_tween.tween_callback(func():
		_moving = false
		atk_card.position = home.get(atk_side, start))

func _impact(frame: Dictionary, atk_node: Control, def_node: Control, attacker: String, defender: String) -> void:
	var numbers := BattlePresentation.damage_numbers(frame)
	var lethal_defender := false
	for number in numbers:
		if str(number.get("unitId", "")) == defender and number.get("lethal") == true:
			lethal_defender = true
	# Freeze the anchor points now: the attacker retreats while the numbers rise.
	var atk_center := _unit_center(attacker)
	var def_center := _unit_center(defender)
	var hit_point := Vector2((atk_center.x + def_center.x) * 0.5, minf(atk_center.y, def_center.y) - 20.0)
	_burst(hit_point, UiKit.ACCENT)
	_screen_flash(Color(1, 1, 1, 0.16))
	_hurt_unit(attacker, false)
	_hurt_unit(defender, lethal_defender)
	for number in numbers:
		var unit_id := str(number.get("unitId", ""))
		# Push the numbers apart so they stay readable when the two cards meet.
		var at := (atk_center + Vector2(-38.0, -70.0)) if unit_id == attacker else (def_center + Vector2(38.0, -16.0))
		_spawn_number(number, at)

func _play_damage(frame: Dictionary, _seconds: float) -> void:
	var numbers := BattlePresentation.damage_numbers(frame)
	for index in numbers.size():
		var number: Dictionary = numbers[index]
		var unit_id := str(number.get("unitId", ""))
		if BattlePresentation.side_of(frame, unit_id) == "":
			continue
		var at := _unit_center(unit_id)
		_hurt_unit(unit_id, number.get("lethal") == true)
		_spawn_number(number, at + Vector2(-18.0 if index == 0 else 18.0, -16.0 - index * 42.0))
	if not numbers.is_empty():
		_burst(_unit_center(str(numbers[0].get("unitId", ""))), BattlePresentation.damage_color(str(numbers[0].get("colorKey", "damage"))))

func _play_death(frame: Dictionary, _seconds: float) -> void:
	var target := BattlePresentation.target_id(frame)
	if target == "":
		return
	var node := _unit_node(target)
	_note_effect(target, node)
	if node is CombatCard:
		(node as CombatCard).play_death(speed)
		_burst(_unit_center(target), UiKit.ENEMY)
	elif node != null:
		var tween := create_tween()
		tween.tween_property(node, "modulate", Color(0.5, 0.5, 0.58, 0.75), 0.2 / float(speed))
		_burst(_unit_center(target), UiKit.ENEMY)
	_screen_flash(Color("ff4757", 0.22))

func _play_replace(frame: Dictionary, _seconds: float) -> void:
	var ev: Dictionary = frame.get("event", {}) if frame.get("event") is Dictionary else {}
	var side := str(ev.get("side", ""))
	if side == "":
		return
	var replacement = ev.get("replacementInstanceId")
	var incoming := "" if replacement == null else str(replacement)
	var node := _unit_node(incoming) if incoming != "" else null
	if node is CombatCard:
		(node as CombatCard).play_enter(speed)
	elif node != null:
		_flash_unit(incoming)
	_burst(home[side] + cards[side].size * Vector2(0.5, 0.5), UiKit.ACCENT)

func _play_revive(frame: Dictionary, _seconds: float) -> void:
	var target := BattlePresentation.target_id(frame)
	if target == "":
		return
	var node := _unit_node(target)
	_note_effect(target, node)
	if node is CombatCard:
		(node as CombatCard).play_revive(speed)
	elif node != null:
		_flash_unit(target)
	_spawn_number({"unitId": target, "text": "HỒI SINH", "colorKey": "heal", "color": BattlePresentation.damage_color("heal"), "size": 28}, _unit_center(target))

func _spawn_number(number: Dictionary, at: Vector2) -> void:
	if number.is_empty():
		return
	var label := Label.new()
	label.text = str(number.get("text", ""))
	var font_size := int(number.get("size", BattlePresentation.DAMAGE_SIZE))
	label.add_theme_font_size_override("font_size", font_size)
	var color: Color = number.get("color", BattlePresentation.damage_color("damage"))
	label.add_theme_color_override("font_color", color)
	label.add_theme_constant_override("outline_size", 6)
	label.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
	label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	label.size = Vector2(160, font_size + 12)
	var x := at.x - label.size.x * 0.5
	var y := maxf(6.0, at.y - label.size.y * 0.5)
	label.position = Vector2(x, y)
	effect_layer.add_child(label)
	var seconds := 0.75 / maxf(1.0, float(speed))
	var tween := label.create_tween()
	tween.tween_property(label, "position:y", y - 52.0, seconds)
	tween.parallel().tween_property(label, "modulate:a", 0.0, seconds)
	tween.tween_callback(label.queue_free)

func _burst(at: Vector2, color: Color) -> void:
	for i in 2:
		var ring := Panel.new()
		ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var sb := UiKit.style(Color(0, 0, 0, 0), 999)
		sb.border_width_left = 4
		sb.border_width_right = 4
		sb.border_width_top = 4
		sb.border_width_bottom = 4
		sb.border_color = color
		ring.add_theme_stylebox_override("panel", sb)
		effect_layer.add_child(ring)
		var diameter := 40.0 + i * 22.0
		ring.size = Vector2(diameter, diameter)
		ring.position = at - Vector2(diameter, diameter) * 0.5
		ring.pivot_offset = ring.size * 0.5
		ring.scale = Vector2(0.35, 0.35)
		ring.modulate.a = 0.9 - i * 0.3
		var seconds := (0.45 + i * 0.12) / maxf(1.0, float(speed))
		var tween := ring.create_tween()
		tween.tween_property(ring, "scale", Vector2(2.4, 2.4), seconds).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
		tween.parallel().tween_property(ring, "modulate:a", 0.0, seconds)
		tween.tween_callback(ring.queue_free)

func _screen_flash(color: Color) -> void:
	var overlay := ColorRect.new()
	overlay.color = color
	overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	overlay.position = Vector2.ZERO
	overlay.size = field.size
	effect_layer.add_child(overlay)
	var tween := overlay.create_tween()
	var seconds := 0.28 / maxf(1.0, float(speed))
	tween.tween_property(overlay, "color:a", 0.0, seconds)
	tween.tween_callback(overlay.queue_free)

# ---------- victory ----------

func show_victory(outcome: String, detail_text: String) -> void:
	if field == null:
		_build()
	_victory_shown = true
	UiKit.clear_children(victory_layer)
	victory_layer.visible = true
	var veil := ColorRect.new()
	veil.color = Color(0, 0, 0, 0.62)
	veil.set_anchors_preset(Control.PRESET_FULL_RECT)
	veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	victory_layer.add_child(veil)
	var center := CenterContainer.new()
	center.set_anchors_preset(Control.PRESET_FULL_RECT)
	center.mouse_filter = Control.MOUSE_FILTER_IGNORE
	victory_layer.add_child(center)
	var panel := PanelContainer.new()
	var sb := UiKit.style(UiKit.PANEL, 16)
	sb.border_width_left = 2
	sb.border_width_right = 2
	sb.border_width_top = 2
	sb.border_width_bottom = 2
	sb.border_color = BattlePresentation.banner_color(outcome)
	panel.add_theme_stylebox_override("panel", sb)
	center.add_child(panel)
	var box := UiKit.vbox(panel, 6)
	var title := UiKit.label(BattlePresentation.banner_text(outcome), 34, BattlePresentation.banner_color(outcome))
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(title)
	var line := UiKit.label(BattlePresentation.winner_line(outcome), 15, UiKit.TEXT)
	line.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(line)
	var detail := UiKit.label(detail_text, 12, UiKit.MUTED)
	detail.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	box.add_child(detail)
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 8)
	row.alignment = BoxContainer.ALIGNMENT_CENTER
	box.add_child(row)
	row.add_child(UiKit.button("Xem kết quả", func(): results_requested.emit(), UiKit.OK))
	row.add_child(UiKit.button("Đấu lại", func():
		hide_victory()
		replay_requested.emit()))
	panel.modulate = Color(1, 1, 1, 0)
	panel.scale = Vector2(0.9, 0.9)
	panel.pivot_offset = panel.size * 0.5
	var tween := create_tween()
	tween.tween_property(panel, "modulate:a", 1.0, 0.25)
	tween.parallel().tween_property(panel, "scale", Vector2(1, 1), 0.3)

func hide_victory() -> void:
	_victory_shown = false
	victory_layer.visible = false
	UiKit.clear_children(victory_layer)

func victory_visible() -> bool:
	return _victory_shown

func reset_stage() -> void:
	hide_victory()
	shown = {"allies": "", "enemies": ""}
	reserve_nodes = {}
	last_effect_unit = ""
	last_effect_is_card = false
	banner.visible = false
	round_banner.visible = false
	UiKit.clear_children(effect_layer)
	UiKit.clear_children(reserve_left)
	UiKit.clear_children(reserve_right)
	for side in ["allies", "enemies"]:
		var card: CombatCard = cards[side]
		card.reset_state()
		card.position = home.get(side, card.position)
