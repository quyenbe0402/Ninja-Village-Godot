# Native GDScript tests for the experimental SEQUENTIAL_BP_V1/V2 models.
# Run: godot --headless --path godot --script tests/sequential_battle_tests.gd
extends SceneTree

var failures: Array = []
var checks := 0
var engine_root: EngineRoot
const SKILL_DMG := 21000
const SKILL_REVIVE_ONE := 21006
const SKILL_DEATH := 21203
const SKILL_TEAM_ALLIES := 21409
const SKILL_KILL_PRE := 21408

func check(condition: bool, message: String) -> void:
	checks += 1
	if not condition:
		failures.append(message)

func check_eq(a, b, message: String) -> void:
	checks += 1
	if typeof(a) in [TYPE_FLOAT, TYPE_INT] and typeof(b) in [TYPE_FLOAT, TYPE_INT]:
		if not is_equal_approx(float(a), float(b)):
			failures.append("%s (%s != %s)" % [message, str(a), str(b)])
	elif a != b:
		failures.append("%s (%s != %s)" % [message, str(a), str(b)])

func _zeros(n: int = 400) -> Array:
	var out: Array = []
	for i in n:
		out.append(0)
	return out

func _run(scenario: Dictionary, opts: Dictionary = {}) -> Dictionary:
	var seed_value := int(opts.get("seed", 1))
	var scripted = opts.get("script", null)
	engine_root = EngineRoot.create(str(opts.get("mode", "EXPERIMENTAL")), seed_value, scripted)
	var sim = engine_root.make_battle_simulator(10, 4, str(opts.get("combatModel", "SEQUENTIAL_BP_V2")), int(opts.get("maxConfrontations", 100)), int(opts.get("maxRevivesPerUnit", 1)), str(opts.get("combatModelVersion", "")))
	return sim.run(scenario)

func _initialize() -> void:
	_test_model_selection()
	_test_strict()
	_test_cases_1_to_8()
	_test_ties_and_revival()
	_test_poison_and_death_skill()
	_test_deferred_and_safety()
	_test_invalid()
	_test_side_order_bias()
	_test_versioned_replay()
	_test_one_sided_rng()
	print("sequential_battle_tests: %d checks, %d failures" % [checks, failures.size()])
	for f in failures.slice(0, 40):
		print("  FAIL: " + f)
	quit(1 if failures.size() > 0 else 0)

func _test_model_selection() -> void:
	engine_root = EngineRoot.create("EXPERIMENTAL", 1)
	var legacy = engine_root.make_battle_simulator(10, 4)
	var seq = engine_root.make_battle_simulator(10, 4, "SEQUENTIAL_BP_V1")
	var seq_v2 = engine_root.make_battle_simulator(10, 4, "SEQUENTIAL_BP_V2")
	check(legacy.get_script().resource_path.ends_with("battle_sim.gd"), "LEGACY_SKILL_SIM selects BattleSimulator")
	check(seq.get_script().resource_path.ends_with("sequential_combat.gd"), "SEQUENTIAL_BP_V1 selects SequentialBattleSimulator")
	check(seq_v2.get_script().resource_path.ends_with("sequential_combat.gd"), "SEQUENTIAL_BP_V2 selects SequentialBattleSimulator")
	check_eq(seq.combat_model_version, "1", "SEQUENTIAL_BP_V1 selects rules version 1")
	check_eq(seq_v2.combat_model_version, "2", "SEQUENTIAL_BP_V2 selects rules version 2")
	check(legacy != seq, "model objects differ")
	var legacy_result: Dictionary = engine_root.make_simulator(3, 4).run({
		"allies": [{"instanceId": "a1", "power": 1000, "skills": []}],
		"enemies": [{"instanceId": "e1", "power": 800, "skills": []}], "maxRounds": 3
	})
	check_eq(legacy_result["outcome"], "max_rounds", "legacy model unchanged")

func _test_strict() -> void:
	var r := _run({
		"allies": [{"instanceId": "a1", "power": 1000, "skills": [SKILL_DMG]}],
		"enemies": [{"instanceId": "e1", "power": 500, "skills": []}]
	}, {"mode": "STRICT"})
	check_eq(r["status"], "UNSUPPORTED", "STRICT refuses sequential simulation")
	check_eq(r["outcome"], "unsupported", "STRICT outcome")
	check_eq(engine_root.rng.draws.size(), 0, "STRICT consumes no RNG")
	check_eq(r.get("combatModel"), "SEQUENTIAL_BP_V2", "STRICT keeps model name")

func _test_cases_1_to_8() -> void:
	var r1 := _run({
		"allies": [{"instanceId": "a1", "power": 1500, "skills": []}],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": []}]
	})
	check_eq(r1["outcome"], "allies_win", "CASE 1 outcome")
	check_eq(r1["finalState"]["allies"][0]["power"], 500.0, "CASE 1 A survives with 500")
	check_eq(r1["finalState"]["enemies"][0]["power"], 0.0, "CASE 1 B eliminated")

	var r2 := _run({
		"allies": [{"instanceId": "a1", "power": 1500, "skills": []}, {"instanceId": "a2", "power": 900, "skills": []}],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": []}, {"instanceId": "e2", "power": 800, "skills": []}]
	})
	var contacts: Array = []
	for e in r2["events"]:
		if e["kind"] == "bp.collision":
			contacts.append([e["attackerBefore"], e["defenderBefore"], e["attackerAfter"], e["defenderAfter"]])
	check_eq(contacts, [[1500.0, 1000.0, 500.0, 0.0], [500.0, 800.0, 0.0, 300.0], [900.0, 300.0, 600.0, 0.0]], "CASE 2 collision sequence")
	check_eq(r2["outcome"], "allies_win", "CASE 2 outcome")
	check_eq(r2["finalState"]["allies"][1]["power"], 600.0, "CASE 2 A2 keeps 600")
	var initial_diff := (1500.0 + 900.0) - (1000.0 + 800.0)
	var final_a := 0.0
	var final_b := 0.0
	for u in r2["finalState"]["allies"]:
		if u["alive"] == true:
			final_a += float(u["power"])
	for u in r2["finalState"]["enemies"]:
		if u["alive"] == true:
			final_b += float(u["power"])
	check_eq(final_a - final_b, initial_diff, "CASE 2 remaining BP invariant")

	var r3 := _run({
		"allies": [{"instanceId": "a1", "power": 1000, "skills": []}],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": []}]
	})
	check_eq(r3["outcome"], "draw", "CASE 3 both eliminated -> draw")
	check_eq(r3["finalState"]["allies"][0]["alive"], false, "CASE 3 ally eliminated")
	check_eq(r3["finalState"]["enemies"][0]["alive"], false, "CASE 3 enemy eliminated")

	var r4 := _run({
		"allies": [{"instanceId": "a1", "heroId": "10100", "rootId": "10100", "power": 500, "skills": []},
			{"instanceId": "a2", "heroId": "10100", "rootId": "10100", "power": 400, "skills": []}],
		"enemies": [{"instanceId": "e1", "heroId": "10100", "rootId": "10100", "power": 600, "skills": []}]
	})
	var ids: Array = []
	for u in r4["finalState"]["allies"] + r4["finalState"]["enemies"]:
		ids.append(u["instanceId"])
	check_eq(ids, ["a1", "a2", "e1"], "CASE 4 duplicate heroes keep unique IDs")
	check_eq(r4["finalState"]["allies"][1]["power"], 300.0, "CASE 4 A2 wins with 300")

	var r5 := _run({
		"allies": [{"instanceId": "a1", "power": 2000, "skills": [SKILL_KILL_PRE]}],
		"enemies": [{"instanceId": "e1", "power": 500, "skills": []}]
	}, {"script": _zeros()})
	check_eq(r5["outcome"], "allies_win", "CASE 5 ally wins")
	check_eq(r5["summary"]["collisions"], 0, "CASE 5 no collision with dead target")
	var has_collision := false
	for e in r5["events"]:
		if e["kind"] == "bp.collision":
			has_collision = true
	check(not has_collision, "CASE 5 pre-contact elimination stops collision")

	var r6 := _run({
		"allies": [{"instanceId": "a1", "power": 1000, "skills": []}, {"instanceId": "a2", "power": 900, "skills": [SKILL_REVIVE_ONE]}],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": []}]
	}, {"script": _zeros()})
	check_eq(r6["outcome"], "allies_win", "CASE 6 outcome")
	check_eq(r6["summary"]["revivalEvents"], 1, "CASE 6 one revive")
	check_eq(r6["finalState"]["allies"][0]["alive"], true, "CASE 6 A1 alive after revive")
	check_eq(r6["finalState"]["allies"][0]["power"], 1200.0, "CASE 6 A1 revived with 1200")

	var r7 := _run({
		"allies": [{"instanceId": "a1", "power": 500, "skills": [SKILL_TEAM_ALLIES]}, {"instanceId": "a2", "power": 100, "skills": []}],
		"enemies": [{"instanceId": "e1", "power": 800, "skills": []}]
	}, {"script": _zeros()})
	check_eq(r7["finalState"]["allies"][1]["power"], 230.0, "CASE 7 reserve affected by explicit team skill")
	check_eq(r7["summary"]["collisions"], 1, "CASE 7 reserve does not collide")

	var r8 := _run({
		"allies": [{"instanceId": "a1", "heroId": "10171", "power": 300, "skills": []}],
		"enemies": [{"instanceId": "e1", "heroId": "10171", "power": 200, "skills": []}]
	})
	check_eq(r8["outcome"], "allies_win", "CASE 8 skill-less outcome")
	check_eq(r8["summary"]["collisions"], 1, "CASE 8 skill-less ordinary collision")
	check_eq(r8["summary"]["actionsAttempted"], 0, "CASE 8 no fabricated skill activation")

func _test_ties_and_revival() -> void:
	var both := _run({
		"allies": [{"instanceId": "a1", "power": 1000, "skills": []}, {"instanceId": "a2", "power": 500, "skills": []}],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": []}, {"instanceId": "e2", "power": 700, "skills": []}]
	})
	check_eq(both["outcome"], "enemies_win", "tie with both reserves continues")
	check_eq(both["finalState"]["enemies"][1]["power"], 200.0, "tie survivors keep carry-over")
	var replaced: Array = []
	for e in both["events"]:
		if e["kind"] == "unit.replaced":
			replaced.append([e["side"], e["eliminated"], e["replacement"]])
	check_eq(replaced, [["allies", "a1", "a2"], ["enemies", "e1", "e2"], ["allies", "a2", null]], "replacement events once per eliminated front unit")

	var one := _run({
		"allies": [{"instanceId": "a1", "power": 1000, "skills": []}, {"instanceId": "a2", "power": 500, "skills": []}],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": []}]
	})
	check_eq(one["outcome"], "allies_win", "tie with only ally reserve")
	check_eq(one["summary"]["collisions"], 1, "tie with one reserve has one collision")

	var neither := _run({
		"allies": [{"instanceId": "a1", "power": 1000, "skills": []}],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": []}]
	})
	check_eq(neither["outcome"], "draw", "tie with no reserves is draw")

	var both_revive := _run({
		"allies": [{"instanceId": "a1", "power": 1000, "skills": []}, {"instanceId": "a2", "power": 900, "skills": [SKILL_REVIVE_ONE]}],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": []}, {"instanceId": "e2", "power": 800, "skills": [SKILL_REVIVE_ONE]}]
	}, {"script": _zeros()})
	check_eq(both_revive["summary"]["revivalEvents"], 2, "both units revive")
	var round1_revives := 0
	for e in both_revive["events"]:
		if e["kind"] == "unit.revive" and int(e["round"]) == 1:
			round1_revives += 1
	check_eq(round1_revives, 2, "both revives happen before winner determination")
	check(both_revive["outcome"] in ["allies_win", "enemies_win", "draw"], "both-revive battle terminates normally")

func _test_poison_and_death_skill() -> void:
	var poisoned := _run({
		"allies": [
			{"instanceId": "a1", "power": 1000, "skills": [], "statuses": {"poison": {"sourceSkillId": 21336, "count": 1}}},
			{"instanceId": "a2", "power": 900, "skills": [SKILL_REVIVE_ONE]}
		],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": []}]
	}, {"script": _zeros()})
	check_eq(poisoned["summary"]["revivalEvents"], 0, "poison prevents revival")
	check_eq(poisoned["finalState"]["allies"][0]["alive"], false, "poisoned unit stays dead")
	var poison_skip := false
	for e in poisoned["events"]:
		if e["kind"] == "skill.experimental.action_skip" and e.get("reason") == "poisoned unit cannot be revived":
			poison_skip = true
	check(poison_skip, "poison revive skip event present")

	var death_skill := _run({
		"allies": [{"instanceId": "a1", "power": 1000, "skills": []}],
		"enemies": [{"instanceId": "e1", "power": 500, "skills": [SKILL_DEATH]}]
	}, {"script": _zeros()})
	check_eq(death_skill["outcome"], "draw", "death skill eliminates surviving opponent")
	check_eq(death_skill["finalState"]["allies"][0]["alive"], false, "surviving ally eliminated by on_death skill")

func _test_deferred_and_safety() -> void:
	var deferred := _run({
		"allies": [
			{"instanceId": "a1", "power": 100, "skills": [SKILL_DMG], "nextTurnDebtPct": 100},
			{"instanceId": "a2", "power": 500, "skills": []}
		],
		"enemies": [{"instanceId": "e1", "power": 600, "skills": []}]
	}, {"script": _zeros()})
	var collider := ""
	for e in deferred["events"]:
		if e["kind"] == "bp.collision":
			collider = str(e["attackerInstanceId"])
	check_eq(collider, "a2", "deferred effect removes active unit before collision")
	check_eq(deferred["outcome"], "enemies_win", "deferred effect battle outcome")

	var ended := _run({
		"allies": [{"instanceId": "a1", "power": 100, "skills": [], "nextTurnDebtPct": 100}],
		"enemies": [{"instanceId": "e1", "power": 600, "skills": [SKILL_DMG]}]
	}, {"script": _zeros()})
	check_eq(ended["outcome"], "enemies_win", "deferred elimination outcome")
	check_eq(ended["summary"]["collisions"], 0, "no collision after deferred elimination")
	check_eq(ended["summary"]["actionsAttempted"], 0, "no ordinary action after battle termination")

	var limited := _run({
		"allies": [{"instanceId": "a1", "power": 1000, "skills": []}, {"instanceId": "a2", "power": 900, "skills": [SKILL_REVIVE_ONE]}],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": []}, {"instanceId": "e2", "power": 800, "skills": [SKILL_REVIVE_ONE]}],
		"maxConfrontations": 2, "maxRevivesPerUnit": 5
	}, {"script": _zeros(400)})
	check_eq(limited["outcome"], "safety_limit", "safety limit reports explicit outcome")
	check_eq(limited["summary"]["safetyLimitReached"], true, "safety limit flag set")
	check_eq(limited["summary"]["confrontationsPlayed"], 2, "safety limit stops at configured count")
	var end_winner = "missing"
	for e in limited["events"]:
		if e["kind"] == "battle.end":
			end_winner = e.get("winnerSide")
	check_eq(end_winner, null, "safety limit forces no winner")

	var capped := _run({
		"allies": [{"instanceId": "a1", "power": 1000, "skills": []}, {"instanceId": "a2", "power": 900, "skills": [SKILL_REVIVE_ONE]}],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": []}, {"instanceId": "e2", "power": 800, "skills": [SKILL_REVIVE_ONE]}],
		"maxConfrontations": 30, "maxRevivesPerUnit": 1
	}, {"script": _zeros(400)})
	check(capped["outcome"] != "safety_limit", "revive cap prevents infinite loop")
	check(int(capped["summary"]["revivalEvents"]) <= 2, "revive cap limits revivals")

func _test_side_order_bias() -> void:
	# G19: mirrored type-1 skill; fixed allies-first order always gave enemies_win.
	# Script layout: draws 1-2 are XORed to pick side order (0 = allies first,
	# 1 = enemies first); draws 3-4 are the two skill rolls.
	var scenario := {
		"allies": [{"instanceId": "a1", "power": 1000, "skills": [21013]}],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": [21013]}]
	}
	var allies_first_result := _run(scenario, {"script": _zeros(10)})
	check_eq(allies_first_result["outcome"], "enemies_win", "G19 allies-first order outcome")
	var enemies_first_script := _zeros(10)
	enemies_first_script[1] = 1
	var enemies_first_result := _run(scenario, {"script": enemies_first_script})
	check_eq(enemies_first_result["outcome"], "allies_win", "G19 enemies-first order outcome")
	var first_side := ""
	for e in enemies_first_result["events"]:
		if e["kind"] == "skill.action.attempted":
			first_side = e["side"]
			break
	check_eq(first_side, "enemies", "G19 enemies act first when order draw is 1")
	var v1_result := _run(scenario, {"script": _zeros(10), "combatModel": "SEQUENTIAL_BP_V1"})
	check_eq(v1_result["combatModel"], "SEQUENTIAL_BP_V1", "V1 keeps model name")
	check_eq(v1_result["combatModelVersion"], "1", "V1 keeps model version")
	check_eq(v1_result["outcome"], "enemies_win", "V1 keeps fixed allies-first outcome")
	var a_first := 0
	var e_first := 0
	var v1_a_first := 0
	for seed_value in range(1, 101):
		var r := _run(scenario, {"seed": seed_value})
		for e in r["events"]:
			if e["kind"] == "skill.action.attempted":
				if e["side"] == "allies":
					a_first += 1
				else:
					e_first += 1
				break
		var r_old := _run(scenario, {"seed": seed_value, "combatModel": "SEQUENTIAL_BP_V1"})
		for e in r_old["events"]:
			if e["kind"] == "skill.action.attempted":
				if e["side"] == "allies":
					v1_a_first += 1
				break
	check(a_first > 0 and e_first > 0, "G19 both pre-contact side orders occur")
	check(abs(a_first - e_first) <= 10, "G19 seeded side orders are balanced (%d/%d)" % [a_first, e_first])
	check_eq(v1_a_first, 100, "V1 always acts allies-first (100/100 seeds)")

func _test_versioned_replay() -> void:
	# Historical replay regression: the saved combatModelVersion field selects the rules.
	# Expected outcome strings were measured on commit 4395fbc (V1) and with V2, seeds 1..20.
	var scenario := {
		"allies": [{"instanceId": "a1", "power": 1000, "skills": [21013]}],
		"enemies": [{"instanceId": "e1", "power": 1000, "skills": [21013]}]
	}
	var old_record := {
		"schema": "ninja-village/phase03/replay-record/v1", "seed": 1,
		"combatModel": "SEQUENTIAL_BP_V1", "combatModelVersion": "1",
		"outcome": "enemies_win", "scenario": scenario
	}
	var new_record := {
		"schema": "ninja-village/phase03/replay-record/v1", "seed": 1,
		"combatModel": "SEQUENTIAL_BP_V2", "combatModelVersion": "2",
		"outcome": "draw", "scenario": scenario
	}
	var old_outcomes := ""
	var new_outcomes := ""
	var first_old: Dictionary = {}
	var first_new: Dictionary = {}
	for seed_value in range(1, 21):
		engine_root = EngineRoot.create("EXPERIMENTAL", seed_value)
		var old_result: Dictionary = engine_root.make_replay_simulator(old_record).run(scenario)
		var o := str(old_result["outcome"])
		old_outcomes += "A" if o == "allies_win" else ("E" if o == "enemies_win" else "D")
		engine_root = EngineRoot.create("EXPERIMENTAL", seed_value)
		var new_result: Dictionary = engine_root.make_replay_simulator(new_record).run(scenario)
		var n := str(new_result["outcome"])
		new_outcomes += "A" if n == "allies_win" else ("E" if n == "enemies_win" else "D")
		if seed_value == 1:
			first_old = old_result
			first_new = new_result
	check_eq(first_old["combatModel"], "SEQUENTIAL_BP_V1", "old record replays as V1 model")
	check_eq(first_old["combatModelVersion"], "1", "old record replays with version 1")
	check_eq(first_new["combatModel"], "SEQUENTIAL_BP_V2", "new record replays as V2 model")
	check_eq(first_new["combatModelVersion"], "2", "new record replays with version 2")
	check_eq(old_outcomes, "AAAAAAAEEEEAAAAAAAEE", "V1 historical replay outcomes seeds 1..20 unchanged")
	check_eq(new_outcomes, "DADDEDDDEEEEEAAADEDD", "V2 replay outcomes seeds 1..20")
	check(old_outcomes != new_outcomes, "V1 and V2 replay outcomes differ")

func _test_one_sided_rng() -> void:
	# One-sided battles must not consume extra order draws and must keep V1 outcomes.
	var scenarios := [
		{"allies": [{"instanceId": "a1", "power": 1000, "skills": [21013]}], "enemies": [{"instanceId": "e1", "power": 900, "skills": []}]},
		{"allies": [{"instanceId": "a1", "power": 1000, "skills": []}], "enemies": [{"instanceId": "e1", "power": 900, "skills": [21013]}]}
	]
	for si in scenarios.size():
		for seed_value in range(1, 21):
			var old_r := _run(scenarios[si], {"seed": seed_value, "combatModel": "SEQUENTIAL_BP_V1"})
			var new_r := _run(scenarios[si], {"seed": seed_value, "combatModel": "SEQUENTIAL_BP_V2"})
			check_eq(new_r["outcome"], old_r["outcome"], "one-sided outcome unchanged seed %d scenario %d" % [seed_value, si])
			check_eq(str(new_r["rngLog"]), str(old_r["rngLog"]), "one-sided no extra RNG draws seed %d scenario %d" % [seed_value, si])

func _test_invalid() -> void:
	var bad := [
		{"allies": [], "enemies": [{"instanceId": "e1", "power": 1, "skills": []}]},
		{"allies": [{"instanceId": "a1", "power": -1, "skills": []}], "enemies": [{"instanceId": "e1", "power": 1, "skills": []}]},
		{"allies": [{"instanceId": "a1", "power": 1, "skills": []}], "enemies": [{"instanceId": "e1", "power": 1, "skills": []}], "schedule": []},
		{"allies": [{"instanceId": "a1", "power": 1, "skills": []}], "enemies": [{"instanceId": "a1", "power": 1, "skills": []}]},
		{"allies": [{"instanceId": "a1", "power": 1, "skills": []}], "enemies": [{"instanceId": "e1", "power": 1, "skills": []}], "maxConfrontations": 0}
	]
	for i in bad.size():
		engine_root = EngineRoot.create("EXPERIMENTAL", 5)
		var sim = engine_root.make_battle_simulator(10, 4, "SEQUENTIAL_BP_V2")
		var r: Dictionary = sim.run(bad[i])
		check_eq(r["status"], "INVALID_SCENARIO", "invalid sequential scenario %d rejected" % i)
		check_eq(engine_root.rng.draws.size(), 0, "invalid scenario %d uses no RNG" % i)
		check_eq(engine_root.log_ref.events.size(), 0, "invalid scenario %d writes no log" % i)
