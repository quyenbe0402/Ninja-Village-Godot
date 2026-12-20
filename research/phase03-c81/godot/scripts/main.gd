# Main - screen router for the offline Battle Lab.
extends Control

const MainMenu := preload("res://scripts/ui/main_menu.gd")
const CardCollection := preload("res://scripts/ui/card_collection.gd")
const TeamFormation := preload("res://scripts/ui/team_formation.gd")
const BattleScreen := preload("res://scripts/ui/battle_screen.gd")
const BattleResults := preload("res://scripts/ui/battle_results.gd")
const BattleHistory := preload("res://scripts/ui/battle_history.gd")
const SettingsScreen := preload("res://scripts/ui/settings_screen.gd")

var current_screen: Control
var holder: VBoxContainer

func _ready() -> void:
	var bg := ColorRect.new()
	bg.color = UiKit.BG
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var safe := MarginContainer.new()
	safe.set_anchors_preset(Control.PRESET_FULL_RECT)
	safe.add_theme_constant_override("margin_left", 16)
	safe.add_theme_constant_override("margin_right", 16)
	safe.add_theme_constant_override("margin_top", 18)
	safe.add_theme_constant_override("margin_bottom", 18)
	add_child(safe)
	holder = VBoxContainer.new()
	safe.add_child(holder)
	holder.name = "Holder"
	holder.size_flags_vertical = Control.SIZE_EXPAND_FILL
	show_screen("menu")

func show_screen(name: String, params: Dictionary = {}) -> void:
	if current_screen != null:
		current_screen.queue_free()
		current_screen = null
	var screen: Control
	match name:
		"menu": screen = MainMenu.new()
		"collection": screen = CardCollection.new()
		"formation": screen = TeamFormation.new()
		"battle": screen = BattleScreen.new()
		"results": screen = BattleResults.new()
		"history": screen = BattleHistory.new()
		"settings": screen = SettingsScreen.new()
		_: screen = MainMenu.new()
	screen.set("app", self)
	screen.set("params", params)
	holder.add_child(screen)
	screen.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	screen.size_flags_vertical = Control.SIZE_EXPAND_FILL
	current_screen = screen
