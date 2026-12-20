# Evidence-based collision regression for SEQUENTIAL_BP_V1.
# Fixtures contain recorded before/after BP values from VIDEO_BATTLE_OBSERVATIONS.json (84
# cross-version video pairs) and the APK A 1.0.6 sample contacts (14 pairs). Expected
# values come from the recorded data, never from the engine.
# Run: godot --headless --path godot --script tests/sequential_collision_regression.gd
extends SceneTree

func _initialize() -> void:
	var path := "res://fixtures/collision_regression.json"
	if not FileAccess.file_exists(path):
		push_error("missing " + path)
		print("sequential_collision_regression: FAIL missing fixture")
		quit(2)
		return
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not (parsed is Dictionary):
		push_error("invalid fixture JSON")
		quit(2)
		return
	var root := EngineRoot.create("EXPERIMENTAL", 1)
	var video_total := 0
	var video_match := 0
	var sample_total := 0
	var sample_match := 0
	var failures: Array = []
	for group in [["videoCases", "video"], ["sampleCases", "sample"]]:
		var key: String = group[0]
		var label: String = group[1]
		for c in parsed.get(key, []):
			var scenario := {
				"allies": [{"instanceId": "atk", "power": float(c["before"]["attacker"]), "skills": []}],
				"enemies": [{"instanceId": "def", "power": float(c["before"]["defender"]), "skills": []}],
				"maxConfrontations": 1,
			}
			var sim = root.make_battle_simulator(10, 4, "SEQUENTIAL_BP_V1", 1, 1)
			var result: Dictionary = sim.run(scenario)
			var expected_after: Dictionary = c["expectedAfter"]
			var attack_side := "allies"
			var defender_side := "enemies"
			var got_a := float(result["finalState"][attack_side][0]["power"])
			var got_d := float(result["finalState"][defender_side][0]["power"])
			var ok: bool = is_equal_approx(got_a, float(expected_after["attacker"])) and is_equal_approx(got_d, float(expected_after["defender"]))
			var collision_ok := false
			for ev in result["events"]:
				if ev["kind"] == "bp.collision":
					var damage: float = float(c["expectedDamage"])
					if is_equal_approx(float(ev["damage"]), damage) and is_equal_approx(float(ev["attackerAfter"]), got_a) and is_equal_approx(float(ev["defenderAfter"]), got_d):
						collision_ok = true
			if label == "video":
				video_total += 1
				if ok and collision_ok:
					video_match += 1
				else:
					failures.append("video " + str(c.get("id", "?")))
			else:
				sample_total += 1
				if ok and collision_ok:
					sample_match += 1
				else:
					failures.append("sample " + str(c.get("id", "?")))
	var summary := {
		"ok": failures.is_empty(),
		"videoTotal": video_total, "videoMatched": video_match,
		"sampleTotal": sample_total, "sampleMatched": sample_match,
		"failures": failures.slice(0, 20),
	}
	print("sequential_collision_regression: " + JSON.stringify(summary))
	quit(0 if failures.is_empty() else 1)
