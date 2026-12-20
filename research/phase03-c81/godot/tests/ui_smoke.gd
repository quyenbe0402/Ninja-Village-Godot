# Smoke test for the screen router and all seven screens. Run:
#   godot --headless --path godot res://tests/ui_smoke.tscn
extends Node

var failed := false

func _check(cond: bool, msg: String) -> void:
	if not cond:
		failed = true
		print("FAIL: " + msg)
	else:
		print("ok: " + msg)

func _ready() -> void:
	var main: Control = load("res://scenes/main.tscn").instantiate()
	add_child(main)
	await get_tree().process_frame
	_check(main.current_screen != null, "menu shown")
	_check(main.current_screen.get_script().resource_path.ends_with("main_menu.gd"), "current is main_menu")

	main.show_screen("collection")
	await get_tree().process_frame
	_check(main.current_screen.get_script().resource_path.ends_with("card_collection.gd"), "collection shown")
	var collection = main.current_screen
	collection._show_detail(AppState.root_cards()[0])
	await get_tree().process_frame
	_check(collection.detail_scroll.visible, "collection detail opens")

	main.show_screen("formation")
	await get_tree().process_frame
	var formation = main.current_screen
	_check(formation.get_script().resource_path.ends_with("team_formation.gd"), "formation shown")
	AppState.set_mode("EXPERIMENTAL")
	formation._save_formation()
	_check(AppState.formations.size() > 0, "formation saved")
	formation._start_battle()
	await get_tree().process_frame
	var battle = main.current_screen
	_check(battle.get_script().resource_path.ends_with("battle_screen.gd"), "battle shown")
	_check(not battle.frames.is_empty(), "battle frames built (%d)" % battle.frames.size())
	battle._finish()
	_check(not AppState.pending.is_empty(), "battle record pending")
	battle._open_results()
	await get_tree().process_frame
	var results = main.current_screen
	_check(results.get_script().resource_path.ends_with("battle_results.gd"), "results shown")

	main.show_screen("history")
	await get_tree().process_frame
	var history = main.current_screen
	_check(history.get_script().resource_path.ends_with("battle_history.gd"), "history shown")
	_check(AppState.history.size() > 0, "history has record")
	history._show_detail(AppState.history[0])
	await get_tree().process_frame
	_check(history.detail_scroll.visible, "history detail opens")

	main.show_screen("settings")
	await get_tree().process_frame
	var settings = main.current_screen
	_check(settings.get_script().resource_path.ends_with("settings_screen.gd"), "settings shown")

	AppState.set_mode("STRICT")
	main.show_screen("formation")
	await get_tree().process_frame
	main.current_screen._start_battle()
	await get_tree().process_frame
	battle = main.current_screen
	_check(battle.result.get("status") == "UNSUPPORTED", "STRICT battle refused")
	await get_tree().process_frame

	# Clean up the test artifacts from user storage.
	AppState.clear_history()
	AppState.formations = []
	AppState.save_formations()
	print("ui_smoke: " + ("FAILED" if failed else "PASSED"))
	get_tree().quit(1 if failed else 0)
