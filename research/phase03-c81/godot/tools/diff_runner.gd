# Headless differential runner: executes the shared battle fixtures with the native
# GDScript engine and writes one JSON line per battle.
# Usage:
#   godot --headless --script res://tools/diff_runner.gd -- --in res://fixtures/scenarios.json --out /abs/path/godot_results.jsonl
extends SceneTree

func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	var input_path := "res://fixtures/scenarios.json"
	var output_path := OS.get_temp_dir().path_join("ninja-village-test-storage").path_join("godot_results_%d.jsonl" % OS.get_process_id())
	var combat_model := "LEGACY_SKILL_SIM"
	var index := 0
	while index < args.size():
		if args[index] == "--in" and index + 1 < args.size():
			input_path = args[index + 1]
		elif args[index] == "--out" and index + 1 < args.size():
			output_path = args[index + 1]
		elif args[index] == "--model" and index + 1 < args.size():
			combat_model = args[index + 1]
		index += 1
	if not FileAccess.file_exists(input_path):
		push_error("missing fixtures: " + input_path)
		quit(2)
		return
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(input_path))
	if not (parsed is Array):
		push_error("fixtures must be an array")
		quit(2)
		return
	var root := EngineRoot.create("EXPERIMENTAL", 1)
	var out := FileAccess.open(output_path, FileAccess.WRITE)
	if out == null:
		push_error("cannot write " + output_path)
		quit(2)
		return
	var failures := 0
	var started := Time.get_ticks_msec()
	for entry in parsed:
		var battle_id = entry.get("id")
		var scenario = entry.get("scenario", {})
		var seed_value := int(entry.get("seed", 1))
		var model := str(entry.get("type13Model", "B"))
		root.reset(seed_value)
		root.set_type13_model(model)
		var sim = root.make_battle_simulator(int(scenario.get("maxRounds", 10)), 4, combat_model, int(scenario.get("maxConfrontations", 100)), int(scenario.get("maxRevivesPerUnit", 1)))
		var result: Dictionary = sim.run(scenario)
		if result.get("status") == "INVALID_SCENARIO":
			failures += 1
		var line := {
			"id": battle_id, "status": result.get("status"), "outcome": result.get("outcome"),
			"seed": result.get("seed"), "rounds": result.get("rounds"),
			"finalState": result.get("finalState"), "events": result.get("events"),
			"rngLog": result.get("rngLog"), "summary": result.get("summary"),
			"actionCounters": result.get("actionCounters"), "triggerLog": result.get("triggerLog"),
			"combatModel": result.get("combatModel"),
			"reason": result.get("reason")
		}
		out.store_line(JSON.stringify(line, "", false, true))
	out.close()
	print("diff_runner: %d battles, %d invalid, %d ms -> %s" % [parsed.size(), failures, Time.get_ticks_msec() - started, output_path])
	quit(0)
