# BattleReplay - turns one battle result into presentation frames and a saved record.
# Frames are derived only from the event log, so playback cannot change the battle.
class_name BattleReplay
extends RefCounted

static func _seed_view(specs: Array, side: String) -> Array:
	var out: Array = []
	for s in specs:
		var power := float(s.get("power", 0))
		out.append({
			"instanceId": str(s.get("instanceId", s.get("id", ""))),
			"heroId": str(s.get("heroId", s.get("id", ""))),
			"name": str(s.get("name", s.get("heroId", s.get("id", "")))),
			"side": side,
			"power": power,
			"initialPower": float(s.get("initialPower", power)),
			"alive": s.get("alive", power > 0.0) and power > 0.0,
			"statuses": (s.get("statuses", {}) as Dictionary).keys() if s.get("statuses") is Dictionary else []
		})
	return out

static func _find(views: Array, ref) -> Dictionary:
	for v in views:
		if v["instanceId"] == str(ref):
			return v
	return {}

static func _text_for(ev: Dictionary) -> String:
	match str(ev.get("kind")):
		"round.start":
			return "Vòng %d bắt đầu" % int(ev.get("round", 0))
		"round.end":
			return "Hết vòng %d" % int(ev.get("round", 0))
		"active_pair":
			return "Cặp đang đấu (%s): %s vs %s" % [_phase_text(str(ev.get("phase", ""))), str(ev.get("allies", "")), str(ev.get("enemies", ""))]
		"bp.collision":
			return "Va chạm BP: %s (%d) vs %s (%d) · sát thương %d · còn %d/%d" % [
				str(ev.get("attackerInstanceId", ev.get("attacker", ""))), int(round(float(ev.get("attackerBefore", 0)))),
				str(ev.get("defenderInstanceId", ev.get("defender", ""))), int(round(float(ev.get("defenderBefore", 0)))),
				int(round(float(ev.get("damage", 0)))), int(round(float(ev.get("attackerAfter", 0)))),
				int(round(float(ev.get("defenderAfter", 0))))]
		"unit.replaced":
			var replacement = ev.get("replacementInstanceId")
			if replacement == null:
				return "%s rời sân, không còn dự bị" % str(ev.get("eliminatedInstanceId", ev.get("eliminated", "")))
			return "%s rời sân, %s vào thay" % [str(ev.get("eliminatedInstanceId", ev.get("eliminated", ""))), str(replacement)]
		"battle.safety_limit":
			return "Đạt giới hạn an toàn (%s)" % str(ev.get("reason", ""))
		"skill.action.result":
			var unit := str(ev.get("unitId", ""))
			var outcome := str(ev.get("outcome", ""))
			if outcome == "applied":
				return "%s dùng kỹ năng %s" % [unit, str(int(ev.get("skillId", 0)))]
			if outcome == "blocked":
				return "%s bị chặn bởi %s" % [unit, str(ev.get("blockedBy", "trạng thái"))]
			if outcome == "unsupported":
				return "%s: kỹ năng %s chưa có luật" % [unit, str(int(ev.get("skillId", 0)))]
			return "%s không dùng được kỹ năng %s (%s)" % [unit, str(int(ev.get("skillId", 0))), str(ev.get("reason", ""))]
		"unit.death":
			return "%s gục ngã" % str(ev.get("targetUnitId", ev.get("targetInstanceId", ev.get("target", ""))))
		"unit.revive":
			return "%s hồi sinh với %d BP" % [str(ev.get("targetUnitId", ev.get("targetInstanceId", ev.get("target", "")))), int(round(float(ev.get("power", 0))))]
		"unit.next_turn_debt":
			if ev.get("applied") == true:
				return "%s mất %d BP do nợ từ vòng trước" % [str(ev.get("target", "")), int(round(abs(float(ev.get("delta", 0)))))]
			return ""
		"unit.status_expired":
			return "%s hết hiệu ứng %s" % [str(ev.get("unitId", "")), ", ".join(ev.get("expired", []))]
		"effect.countered":
			return "%s phản đòn" % str(ev.get("target", ""))
		"effect.blocked_immunity":
			return "%s miễn nhiễm ninjutsu" % str(ev.get("target", ""))
		"copied_skill.use":
			return "%s dùng kỹ năng đã sao chép %s" % [str(ev.get("unitId", "")), str(int(ev.get("skillId", 0)))]
		"skill.action.attempted":
			return "" # attempted is folded into the result line
		"battle.end":
			var outcome := str(ev.get("outcome", ""))
			if outcome == "allies_win":
				return "Phe ta thắng"
			if outcome == "enemies_win":
				return "Phe địch thắng"
			if outcome == "safety_limit":
				return "Dừng do giới hạn an toàn"
			return "Hòa"
		_:
			return ""

# Engine phase names are English; the battle log is Vietnamese.
static func _phase_text(phase: String) -> String:
	match phase:
		"start":
			return "đầu lượt"
		"pre_contact":
			return "trước va chạm"
		"collision":
			return "va chạm"
		_:
			return phase

static func build_frames(result: Dictionary, scenario: Dictionary) -> Array:
	var allies := _seed_view(scenario.get("allies", []), "allies")
	var enemies := _seed_view(scenario.get("enemies", []), "enemies")
	var frames: Array = []
	var statuses := {}
	# Seed statuses from the scenario so frames start in sync with the initial state.
	for v in allies + enemies:
		statuses[v["instanceId"]] = (v["statuses"] as Array).duplicate()
	var frame_outcome = null
	var active_allies := ""
	var active_enemies := ""
	var collision_count := 0
	var last_collision: Dictionary = {}
	var dead_ids: Dictionary = {}
	var replaced_ids: Dictionary = {}
	# eliminated instance id -> incoming instance id, so the active pair follows the replacement
	var replacement_of: Dictionary = {}
	var replaced_count := 0
	var safety_limit := false
	for ev in result.get("events", []):
		var kind := str(ev.get("kind", ""))
		if kind == "skill.experimental.action":
			var view := _find(allies + enemies, ev.get("targetInstanceId") if ev.get("targetInstanceId") != null else ev.get("target"))
			if not view.is_empty():
				view["power"] = float(ev.get("after", view["power"]))
				if ev.get("aliveAfter") != null:
					view["alive"] = ev.get("aliveAfter") == true and float(view["power"]) > 0.0
				if float(view["power"]) <= 0.0:
					view["alive"] = false
				if ev.get("statusesAfter") is Dictionary:
					statuses[view["instanceId"]] = (ev["statusesAfter"] as Dictionary).keys()
		elif kind == "unit.next_turn_debt":
			var view := _find(allies + enemies, ev.get("target"))
			if not view.is_empty():
				if ev.get("applied") == true:
					view["power"] = float(ev.get("after", view["power"]))
				if float(view["power"]) <= 0.0:
					view["alive"] = false
		elif kind == "active_pair":
			# Some engine events still name the eliminated ninja after a replacement.
			# Follow the incoming ninja instead, so the old card never comes back.
			if str(ev.get("allies", "")) != "":
				var ally_id := str(ev.get("allies", ""))
				active_allies = str(replacement_of.get(ally_id, ally_id))
			if str(ev.get("enemies", "")) != "":
				var enemy_id := str(ev.get("enemies", ""))
				active_enemies = str(replacement_of.get(enemy_id, enemy_id))
		elif kind == "bp.collision":
			collision_count += 1
			last_collision = ev.duplicate(true)
			for pair in [[ev.get("attackerInstanceId", ev.get("attacker")), ev.get("attackerAfter")], [ev.get("defenderInstanceId", ev.get("defender")), ev.get("defenderAfter")]]:
				var view := _find(allies + enemies, pair[0])
				if not view.is_empty():
					if pair[1] != null:
						view["power"] = float(pair[1])
					if float(view["power"]) <= 0.0:
						view["alive"] = false
		elif kind == "unit.death":
			var target_id := str(ev.get("targetUnitId", ev.get("targetInstanceId", ev.get("target", ""))))
			var view := _find(allies + enemies, target_id)
			if not view.is_empty():
				view["alive"] = false
				view["power"] = 0.0
			if target_id != "":
				dead_ids[target_id] = true
		elif kind == "unit.revive":
			var revive_id = ev.get("targetUnitId")
			if revive_id == null:
				revive_id = ev.get("targetInstanceId")
			if revive_id == null:
				revive_id = ev.get("target")
			var view := _find(allies + enemies, revive_id)
			if not view.is_empty():
				view["alive"] = true
				view["power"] = float(ev.get("power", view["power"]))
				if float(view["power"]) <= 0.0:
					view["alive"] = false
			dead_ids.erase(str(revive_id))
		elif kind == "unit.replaced":
			replaced_count += 1
			var eliminated_id := str(ev.get("eliminatedInstanceId", ev.get("eliminated", "")))
			if eliminated_id != "":
				replaced_ids[eliminated_id] = true
			var replacement = ev.get("replacementInstanceId")
			if replacement == null:
				replacement = ev.get("replacement")
			if replacement != null and str(replacement) != "":
				var incoming_id := str(replacement)
				replacement_of[eliminated_id] = incoming_id
				var side := str(ev.get("side", ""))
				if side == "":
					for view in allies:
						if str(view["instanceId"]) == eliminated_id:
							side = "allies"
					for view in enemies:
						if str(view["instanceId"]) == eliminated_id:
							side = "enemies"
				# The incoming ninja takes the stage from this frame on, so later frames
				# (round.end, round.start) do not fall back to the eliminated card.
				if side == "allies":
					active_allies = incoming_id
				elif side == "enemies":
					active_enemies = incoming_id
		elif kind == "battle.safety_limit":
			safety_limit = true
		elif kind == "buff.apply":
			var unit_id := str(ev.get("unit", ""))
			var list: Array = statuses.get(unit_id, [])
			if not list.has(ev.get("status")):
				list.append(ev.get("status"))
			statuses[unit_id] = list
		elif kind == "buff.remove" or kind == "buff.expire":
			var unit_id := str(ev.get("unit", ""))
			var list: Array = statuses.get(unit_id, [])
			list.erase(ev.get("status"))
			statuses[unit_id] = list
		elif kind == "battle.end":
			frame_outcome = ev.get("outcome")
		for v in allies + enemies:
			v["statuses"] = (statuses.get(v["instanceId"], []) as Array).duplicate()
		var reserves_allies: Array = []
		var reserves_enemies: Array = []
		for v in allies:
			if v["alive"] and v["instanceId"] != active_allies:
				reserves_allies.append(v["instanceId"])
		for v in enemies:
			if v["alive"] and v["instanceId"] != active_enemies:
				reserves_enemies.append(v["instanceId"])
		var winner_side = null
		if frame_outcome == "allies_win":
			winner_side = "allies"
		elif frame_outcome == "enemies_win":
			winner_side = "enemies"
		var dead_list: Array = dead_ids.keys()
		dead_list.sort()
		var replaced_list: Array = replaced_ids.keys()
		replaced_list.sort()
		frames.append({
			"seq": ev.get("seq"), "kind": kind, "round": ev.get("round", 0),
			"text": _text_for(ev), "event": ev,
			"allies": allies.duplicate(true), "enemies": enemies.duplicate(true),
			"outcome": frame_outcome,
			"combat": {
				"activeAllies": active_allies, "activeEnemies": active_enemies,
				"reservesAllies": reserves_allies, "reservesEnemies": reserves_enemies,
				"collisionCount": collision_count, "lastCollision": last_collision.duplicate(true),
				"deadUnits": dead_list, "replacementCount": replaced_count,
				"replacedUnits": replaced_list, "safetyLimitReached": safety_limit,
				"winnerSide": winner_side, "outcome": frame_outcome
			}
		})
	if not frames.is_empty() and frames[frames.size() - 1]["outcome"] == null:
		frames[frames.size() - 1]["outcome"] = result.get("outcome")
	return frames

static func to_record(result: Dictionary, scenario: Dictionary, seed_value: int, mode: String, model: String, combat_model: String = "LEGACY_SKILL_SIM", combat_model_version: String = "1") -> Dictionary:
	var applied := 0
	var blocked := 0
	var skill_counts := {}
	for ev in result.get("events", []):
		if ev.get("kind") != "skill.action.result":
			continue
		if ev.get("outcome") == "applied":
			applied += 1
			var key := str(int(ev.get("skillId", 0)))
			skill_counts[key] = int(skill_counts.get(key, 0)) + 1
		elif ev.get("outcome") == "blocked":
			blocked += 1
	return {
		"schema": "ninja-village/phase03/replay-record/v1",
		"createdAt": Time.get_datetime_string_from_system(),
		"seed": seed_value, "mode": mode, "type13Model": model,
		"combatModel": str(result.get("combatModel", combat_model)),
		"combatModelVersion": str(result.get("combatModelVersion", combat_model_version)),
		"scenario": scenario.duplicate(true),
		"outcome": result.get("outcome"),
		"rounds": (result.get("rounds", []) as Array).size(),
		"summary": result.get("summary"),
		"appliedCount": applied, "blockedCount": blocked, "skillCounts": skill_counts,
		"finalState": result.get("finalState"),
		"eventCount": (result.get("events", []) as Array).size()
	}
