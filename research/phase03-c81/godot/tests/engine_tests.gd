# Native GDScript engine tests. Run headless:
#   godot --headless --path godot --script res://tests/engine_tests.gd
extends SceneTree

var failures: Array = []
var checks := 0
var engine_root: EngineRoot

func check(condition: bool, message: String) -> void:
	checks += 1
	if not condition:
		failures.append(message)

func check_eq(a, b, message: String) -> void:
	checks += 1
	if typeof(a) == TYPE_FLOAT or typeof(b) == TYPE_FLOAT:
		if not is_equal_approx(float(a), float(b)):
			failures.append("%s (%s != %s)" % [message, str(a), str(b)])
	elif a != b:
		failures.append("%s (%s != %s)" % [message, str(a), str(b)])

func _initialize() -> void:
	engine_root = EngineRoot.create("EXPERIMENTAL", 1)
	_test_data()
	_test_strict_default()
	_test_round_start()
	_test_invalid_input()
	_test_all_types()
	_test_determinism()
	_test_random_invariants(400)
	_test_replay_and_save()
	_test_default_3v3_diagnostic()
	print("engine_tests: %d checks, %d failures" % [checks, failures.size()])
	for f in failures.slice(0, 40):
		print("  FAIL: " + f)
	quit(1 if failures.size() > 0 else 0)

func _skill_of_type(t: int) -> int:
	for s in engine_root.skills_db.all_direct_skills():
		if int(s["type"]) == t:
			return int(s["id"])
	return 0

func _test_data() -> void:
	check_eq(engine_root.cards.all_forms().size(), 873, "873 card forms")
	check_eq(engine_root.cards.root_forms().size(), 436, "436 root cards")
	check_eq(engine_root.cards.evolution_steps().size(), 437, "437 evolution steps")
	check_eq(engine_root.skills_db.direct_skill_ids.size(), 498, "498 direct skills")
	check_eq(engine_root.skills_db.direct_types.size(), 26, "26 direct skill types")
	check_eq(engine_root.cards.evolution_chain(15143), ["15143", "16143", "17143"], "evolution chain 15143")
	check_eq(engine_root.engine.triggers.trigger_of(10), "on_death", "type 10 trigger phase")

func _test_strict_default() -> void:
	var strict := EngineRoot.create("STRICT", 5)
	var r: Dictionary = strict.make_simulator(3, 4).run({
		"allies": [{"instanceId": "a1", "power": 100, "skills": [_skill_of_type(0)]}],
		"enemies": [{"instanceId": "e1", "power": 100, "skills": [_skill_of_type(0)]}]
	})
	check_eq(r["status"], "UNSUPPORTED", "STRICT refuses experimental simulation")
	check_eq(r["rngLog"].size(), 0, "STRICT consumes no RNG")

func _test_round_start() -> void:
	for debt in [false, true]:
		engine_root.reset(9)
		var r: Dictionary = engine_root.make_simulator(6, 4).run({
			"allies": [{"instanceId": "a1", "power": 100, "skills": [_skill_of_type(7)]}],
			"enemies": [{"instanceId": "e1", "power": 100 if debt else 0, "nextTurnDebtPct": 100 if debt else null, "skills": [_skill_of_type(7)]}]
		})
		check_eq(r["outcome"], "allies_win", "round-start elimination outcome (debt=%s)" % str(debt))
		check_eq(r["rngLog"].size(), 0, "no RNG used after elimination (debt=%s)" % str(debt))
		check_eq(r["finalState"]["allies"][0]["power"], 100.0, "ally power untouched (debt=%s)" % str(debt))
		check_eq(r["summary"]["actionsApplied"], 0, "no applied action after elimination (debt=%s)" % str(debt))
		var ends := 0
		for e in r["events"]:
			if e["kind"] == "battle.end":
				ends += 1
		check_eq(ends, 1, "single battle.end (debt=%s)" % str(debt))

func _test_invalid_input() -> void:
	var base := func():
		return {
			"allies": [{"id": "a", "instanceId": "a1", "power": 1000, "skills": [_skill_of_type(0)]}],
			"enemies": [{"id": "e", "instanceId": "e1", "power": 1000, "skills": []}],
			"schedule": [{"round": 1, "side": "allies", "unitId": "a1", "skillId": _skill_of_type(0)}],
			"maxRounds": 2
		}
	var cases := {
		"negative power": func(s): s["allies"][0]["power"] = -1,
		"dead with positive power": func(s): s["allies"][0]["alive"] = false,
		"maxRounds zero": func(s): s["maxRounds"] = 0,
		"maxRounds fractional": func(s): s["maxRounds"] = 2.5,
		"bad schedule side": func(s): s["schedule"][0]["side"] = "enemy",
		"unknown schedule unit": func(s): s["schedule"][0]["unitId"] = "ghost",
		"duplicate schedule entry": func(s): s["schedule"].append(s["schedule"][0].duplicate(true)),
		"duplicate explicit id": func(s): s["enemies"][0]["instanceId"] = "a1",
		"zero skill id": func(s): s["schedule"][0]["skillId"] = 0,
		"debt out of range": func(s): s["allies"][0]["nextTurnDebtPct"] = 150,
		"allies not array": func(s): s["allies"] = {"id": "a"}
	}
	for name in cases.keys():
		var scenario: Dictionary = base.call()
		cases[name].call(scenario)
		engine_root.reset(3)
		var log_before: int = engine_root.log_ref.size()
		var rng_before: int = engine_root.rng.draws.size()
		var r: Dictionary = engine_root.make_simulator(4, 4).run(scenario)
		check_eq(r["status"], "INVALID_SCENARIO", "rejects invalid input: " + name)
		check_eq(engine_root.log_ref.size(), log_before, "invalid input writes no log: " + name)
		check_eq(engine_root.rng.draws.size(), rng_before, "invalid input consumes no RNG: " + name)

func _test_all_types() -> void:
	# Every direct type must be implemented (eligible + planned), and every phase must be
	# reachable through events: during-battle, on-death, on-victory and after-battle setups.
	var seen := {}
	for t in engine_root.skills_db.direct_types:
		var skill_id := _skill_of_type(int(t))
		var skill = engine_root.skills_db.skill(skill_id)
		check(engine_root.engine.experimental_eligibility(skill)["ok"], "type %d is eligible in EXPERIMENTAL mode" % int(t))
		var plan: Dictionary = engine_root.engine._build_plan(skill, {"self": {"power": 100.0, "alive": true}, "enemies": [{"power": 100.0, "alive": true}], "allies": [{"power": 100.0, "alive": true}], "phase": engine_root.engine.triggers.trigger_of(int(t))})
		check(not (plan["actions"] as Array).is_empty(), "type %d has an action plan" % int(t))
		# A) scripted battle: direct activation, enemy activation for reaction/passive types,
		# deferred-debt deaths so on-death triggers run, and a commemorative Sasuke death.
		var damage_skill := _skill_of_type(7)
		var phase: String = engine_root.engine.triggers.trigger_of(int(t))
		var ally_skill = skill_id if phase == "during_battle" else damage_skill
		engine_root.reset(300 + int(t), _zero_script())
		var a: Dictionary = engine_root.make_simulator(5, 4).run({
			"allies": [
				{"instanceId": "xa1", "power": 1000, "skills": [skill_id, damage_skill]},
				{"instanceId": "xa2", "power": 900, "skills": [skill_id, damage_skill]},
				{"instanceId": "xa3", "power": 800, "skills": [skill_id, damage_skill]}
			],
			"enemies": [
				{"instanceId": "xe1", "power": 5, "skills": [skill_id, damage_skill], "isCommemSusanooSasuke": true},
				{"instanceId": "xe2", "power": 5, "skills": [skill_id, damage_skill], "isNaruto": true},
				{"instanceId": "xe3", "power": 5, "skills": [skill_id, damage_skill]}
			],
			"maxRounds": 8
		})
		check_eq(a["status"], "EXPERIMENTAL_ONLY", "type %d battle runs" % int(t))
		# B) eliminated opponent at battle start, so on-victory and after-battle phases can run.
		engine_root.reset(400 + int(t), _zero_script())
		var b: Dictionary = engine_root.make_simulator(3, 4).run({
			"allies": [{"instanceId": "ya1", "power": 1000, "skills": [skill_id]}],
			"enemies": [{"instanceId": "ye1", "power": 0}],
			"maxRounds": 3
		})
		check_eq(b["status"], "EXPERIMENTAL_ONLY", "type %d elimination battle runs" % int(t))
		# C) deferred debt from the scenario input kills a unit at the first round start,
		# so on-death triggers run and the Naruto passives can observe a dead Sasuke.
		engine_root.reset(500 + int(t), _zero_script())
		var c: Dictionary = engine_root.make_simulator(4, 4).run({
			"allies": [{"instanceId": "za1", "power": 1000, "skills": [damage_skill]}],
			"enemies": [
				{"instanceId": "ze1", "power": 100, "nextTurnDebtPct": 100, "skills": [skill_id], "isCommemSusanooSasuke": true},
				{"instanceId": "ze2", "power": 100, "skills": [_skill_of_type(42), skill_id], "isNaruto": true}
			],
			"maxRounds": 4
		})
		check_eq(c["status"], "EXPERIMENTAL_ONLY", "type %d debt battle runs" % int(t))
		for r in [a, b, c]:
			for e in r["events"]:
				if e["kind"] == "skill.action.result" and e.get("type") != null:
					seen[int(e["type"])] = true
	check_eq(seen.size(), 26, "all 26 skill types reached the action pipeline")
	if seen.size() < 26:
		var missing: Array = []
		for t in engine_root.skills_db.direct_types:
			if not seen.has(int(t)):
				missing.append(int(t))
		failures.append("types without a result event: " + str(missing))

func _zero_script() -> Array:
	var out: Array = []
	for i in 400:
		out.append(0)
	return out

func _test_determinism() -> void:
	var scenario := {
		"allies": [{"instanceId": "a1", "power": 1200, "skills": [_skill_of_type(13), _skill_of_type(7)], "gearPower": 200}],
		"enemies": [{"instanceId": "e1", "power": 1100, "skills": [_skill_of_type(38), _skill_of_type(31)]}],
		"maxRounds": 8
	}
	engine_root.reset(77)
	var r1: Dictionary = engine_root.make_simulator(8, 4).run(scenario.duplicate(true))
	var snapshot := JSON.stringify({"events": r1["events"], "final": r1["finalState"], "rng": r1["rngLog"]})
	engine_root.reset(77)
	var r2: Dictionary = engine_root.make_simulator(8, 4).run(scenario.duplicate(true))
	check_eq(snapshot, JSON.stringify({"events": r2["events"], "final": r2["finalState"], "rng": r2["rngLog"]}), "identical seed reproduces identical battle")

func _test_random_invariants(count: int) -> void:
	var seed_value := 424242
	var gen := RandomNumberGenerator.new()
	gen.seed = seed_value
	var bad := 0
	for i in count:
		var size_a := 1 + gen.randi() % 5
		var size_e := 1 + gen.randi() % 5
		var allies: Array = []
		var enemies: Array = []
		for idx in size_a:
			allies.append(_random_unit(gen, "a%d" % idx, i))
		for idx in size_e:
			enemies.append(_random_unit(gen, "e%d" % idx, i))
		engine_root.reset(seed_value + i)
		var r: Dictionary = engine_root.make_simulator(8, 4).run({"allies": allies, "enemies": enemies, "maxRounds": 8})
		if r["status"] != "EXPERIMENTAL_ONLY":
			bad += 1
			failures.append("random scenario %d was rejected: %s" % [i, str(r.get("reason"))])
			continue
		var ids := {}
		for u in r["finalState"]["allies"] + r["finalState"]["enemies"]:
			if ids.has(u["instanceId"]):
				bad += 1
				failures.append("duplicate instanceId in random scenario %d" % i)
			ids[u["instanceId"]] = true
			var power := float(u["power"])
			if is_nan(power) or is_inf(power):
				bad += 1
				failures.append("non-finite BP in random scenario %d" % i)
			if power < 0.0:
				bad += 1
				failures.append("negative BP in random scenario %d" % i)
			if u.get("alive") == true and power <= 0.0:
				bad += 1
				failures.append("alive with zero BP in random scenario %d" % i)
			if u.get("alive") == false and power != 0.0:
				bad += 1
				failures.append("dead with BP in random scenario %d" % i)
		var rolls := 0
		for e in r["events"]:
			if e["kind"] == "skill.experimental.roll" or e["kind"] == "skill.experimental.roll_fail":
				rolls += 1
		if rolls != r["rngLog"].size():
			bad += 1
			failures.append("RNG accounting mismatch in random scenario %d" % i)
		if (r["rounds"] as Array).size() > 8:
			bad += 1
			failures.append("round limit exceeded in random scenario %d" % i)
	check_eq(bad, 0, "%d random scenarios keep every invariant" % count)

func _random_skill(gen: RandomNumberGenerator) -> int:
	var types: Array = engine_root.skills_db.direct_types
	return _skill_of_type(int(types[gen.randi() % types.size()]))

func _random_unit(gen: RandomNumberGenerator, id: String, battle_index: int) -> Dictionary:
	var power_choices := [0.0, 1.0, 100.0, 500.0, 1000.0, 2500.0]
	var power: float = power_choices[gen.randi() % power_choices.size()]
	var skills: Array = []
	skills.append(_random_skill(gen))
	if gen.randf() < 0.4:
		skills.append(_random_skill(gen))
	var unit := {"instanceId": id, "heroId": "h%d_%s" % [battle_index, id], "power": power, "initialPower": maxf(power, 1.0), "skills": skills, "gearPower": float((gen.randi() % 4) * 250)}
	if power == 0.0 and gen.randf() < 0.5:
		unit["skills"] = [_skill_of_type(19)]
	if gen.randf() < 0.2:
		unit["nextTurnDebtPct"] = float(10 + (gen.randi() % 90))
	if gen.randf() < 0.2:
		unit["statuses"] = {"seal": {"sourceSkillId": null, "duration": 2.0}}
	return unit

func _test_replay_and_save() -> void:
	var scenario := {
		"allies": [{"instanceId": "a1", "power": 900, "skills": [_skill_of_type(13)]}],
		"enemies": [{"instanceId": "e1", "power": 700, "skills": [_skill_of_type(7)]}],
		"maxRounds": 6
	}
	engine_root.reset(33)
	var result: Dictionary = engine_root.make_simulator(6, 4).run(scenario.duplicate(true))
	var frames: Array = BattleReplay.build_frames(result, scenario)
	check_eq(frames.size(), result["events"].size(), "one replay frame per event")
	var last: Dictionary = frames[frames.size() - 1]
	for unit in result["finalState"]["allies"] + result["finalState"]["enemies"]:
		var found := false
		for view in last["allies"] + last["enemies"]:
			if view["instanceId"] == unit["instanceId"]:
				found = true
				check_eq(view["power"], unit["power"], "replay final power for " + str(unit["instanceId"]))
				check_eq(view["alive"], unit.get("alive", false) == true and float(unit["power"]) > 0.0, "replay final alive for " + str(unit["instanceId"]))
				var expected_statuses: Array = (unit.get("statuses", {}) as Dictionary).keys() if unit.get("statuses") is Dictionary else []
				expected_statuses.sort()
				var actual_statuses: Array = (view["statuses"] as Array).duplicate()
				actual_statuses.sort()
				check_eq(actual_statuses, expected_statuses, "replay final statuses for " + str(unit["instanceId"]))
		check(found, "replay contains unit " + str(unit["instanceId"]))
	check_eq(last.get("outcome"), result.get("outcome"), "replay final frame outcome matches result")
	# Replay must preserve statuses that exist in the initial scenario.
	engine_root.reset(34)
	var seeded_scenario := {
		"allies": [{"instanceId": "s1", "power": 900, "skills": [_skill_of_type(7)], "statuses": {"seal": {"sourceSkillId": null, "duration": 5.0}}}],
		"enemies": [{"instanceId": "s2", "power": 700, "skills": [_skill_of_type(7)]}],
		"maxRounds": 3
	}
	var seeded_result: Dictionary = engine_root.make_simulator(3, 4).run(seeded_scenario.duplicate(true))
	var seeded_frames: Array = BattleReplay.build_frames(seeded_result, seeded_scenario)
	check(not seeded_frames.is_empty(), "seeded replay has frames")
	if not seeded_frames.is_empty():
		var first_ally: Dictionary = seeded_frames[0]["allies"][0]
		check((first_ally["statuses"] as Array).has("seal"), "replay first frame keeps initial scenario status")
	var saved := BattleReplay.to_record(result, scenario, 33, "EXPERIMENTAL", "B")
	# Test artifact goes to a unique temp dir, never to user:// player storage (G9).
	var temp_dir := OS.get_temp_dir().path_join("ninja-village-test-storage").path_join("engine-%d-%d" % [OS.get_process_id(), Time.get_ticks_usec()])
	DirAccess.make_dir_recursive_absolute(temp_dir)
	var path := temp_dir.path_join("formations_test.json")
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(JSON.stringify({"formations": [{"name": "test", "allies": scenario["allies"], "enemies": scenario["enemies"]}]}))
	f.close()
	var loaded = JSON.parse_string(FileAccess.get_file_as_string(path))
	check_eq(loaded["formations"][0]["allies"][0]["instanceId"], "a1", "formation save and load")
	DirAccess.remove_absolute(path)
	DirAccess.remove_absolute(temp_dir)
	check_eq(saved["seed"], 33, "replay record keeps the seed")

func _test_default_3v3_diagnostic() -> void:
	# Reproduction of review finding G1: the default 3v3 lineup (first six root cards)
	# reaches max_rounds for all 100 seeds. The cause is the experimental policy, not a
	# crash: skill damage uses % of CURRENT BP with chance rolls and the runtime has no
	# verified ordinary/basic attack mechanic. No formula is invented here.
	var cards: Array = engine_root.cards.root_forms()
	cards.sort_custom(func(a, b): return int(a.get("heroId", 0)) < int(b.get("heroId", 0)))
	var max_rounds_count := 0
	for seed_value in range(1, 101):
		var allies: Array = []
		var enemies: Array = []
		for i in 3:
			allies.append(_default_unit(cards[i], i, "da"))
			enemies.append(_default_unit(cards[(i + 1) % cards.size()], i, "de"))
		engine_root.reset(seed_value)
		var r: Dictionary = engine_root.make_simulator(10, 4).run({"allies": allies, "enemies": enemies, "maxRounds": 10})
		if r.get("outcome") == "max_rounds":
			max_rounds_count += 1
	check_eq(max_rounds_count, 100, "default 3v3 reaches max_rounds on 100/100 seeds (G1 reproduction)")

func _default_unit(form: Dictionary, index: int, prefix: String) -> Dictionary:
	var hero_id := str(int(form.get("heroId", 0)))
	var stats := StatCalculator.compute_stats(form, 10, 0, engine_root.db.get("config", {}))
	var power := maxf(1.0, float(stats.get("atk", 100)))
	var skills: Array = []
	for key in ["skill1", "skill2"]:
		var sid := int(form.get(key, 0))
		if sid > 0 and engine_root.skills_db.skill(sid) != null:
			skills.append(sid)
	return {"instanceId": "%s%d" % [prefix, index], "heroId": hero_id, "rootId": hero_id, "id": "%s%d" % [prefix, index], "power": power, "initialPower": power, "skills": skills, "gearPower": 0.0, "level": 10}
