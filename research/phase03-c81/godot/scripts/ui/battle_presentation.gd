# BattlePresentation - maps replay frames (engine events) to animation cues and timings.
# Pure data, no nodes: playback style can never change the battle result.
class_name BattlePresentation
extends RefCounted

const SPEEDS: Array = [1, 2, 4]
const DEFAULT_SECONDS := 0.5
const MIN_SECONDS := 0.06

# Base length of one frame's animation at speed 1. Speed only divides these values.
const BASE_SECONDS := {
	"start": 0.80,
	"pair": 0.45,
	"skill": 1.20,
	"block": 0.80,
	"damage": 1.00,
	"collision": 1.30,
	"death": 1.00,
	"replace": 1.00,
	"revive": 0.90,
	"end": 1.50,
	"note": 0.45
}

const DAMAGE_COLOR := Color("ff6b5e")
const HEAL_COLOR := Color("57d98a")
const LETHAL_COLOR := Color("ffd24a")
const DAMAGE_SIZE := 28
const LETHAL_SIZE := 44
const HEAL_SIZE := 30

const SKILL_BANNER_HOLD := 0.75

static func speed_choices() -> Array:
	return SPEEDS.duplicate()

# Playback speed is limited to the values the UI offers. Unknown values snap to the nearest one.
static func clamp_speed(value) -> int:
	var wanted := int(value)
	var best := 1
	var best_distance := 1 << 30
	for s in SPEEDS:
		var distance: int = absi(int(s) - wanted)
		if distance < best_distance:
			best_distance = distance
			best = int(s)
	return best

static func frame_seconds(cue_kind: String, speed) -> float:
	var base: float = float(BASE_SECONDS.get(cue_kind, DEFAULT_SECONDS))
	var factor := float(clamp_speed(speed))
	return maxf(MIN_SECONDS, base / factor)

static func skill_hold_seconds(speed) -> float:
	return maxf(MIN_SECONDS, SKILL_BANNER_HOLD / float(clamp_speed(speed)))

# ---------- frame -> cue ----------

static func cue_kind(frame: Dictionary) -> String:
	var kind := str(frame.get("kind", ""))
	var ev: Dictionary = frame.get("event", {}) if frame.get("event") is Dictionary else {}
	match kind:
		"round.start":
			return "start"
		"active_pair":
			return "pair"
		"bp.collision":
			return "collision"
		"unit.death":
			return "death"
		"unit.replaced":
			return "replace"
		"unit.revive":
			return "revive"
		"battle.end":
			return "end"
		"skill.action.result":
			return "skill" if str(ev.get("outcome", "")) == "applied" else "block"
		"skill.experimental.action":
			return "damage"
		_:
			return "note"

static func actor_id(frame: Dictionary) -> String:
	var ev: Dictionary = frame.get("event", {}) if frame.get("event") is Dictionary else {}
	var kind := str(frame.get("kind", ""))
	match kind:
		"bp.collision":
			return str(ev.get("attackerInstanceId", ev.get("attacker", "")))
		"skill.action.result", "skill.experimental.action", "copied_skill.use":
			return str(ev.get("unitId", ""))
		"round.start", "active_pair":
			return ""
		"unit.death", "unit.revive", "unit.replaced":
			return ""
		_:
			return str(ev.get("unitId", ""))

static func target_id(frame: Dictionary) -> String:
	var ev: Dictionary = frame.get("event", {}) if frame.get("event") is Dictionary else {}
	var kind := str(frame.get("kind", ""))
	match kind:
		"bp.collision":
			return str(ev.get("defenderInstanceId", ev.get("defender", "")))
		"skill.experimental.action":
			return str(ev.get("targetInstanceId", ev.get("target", "")))
		"unit.death":
			return str(ev.get("targetUnitId", ev.get("targetInstanceId", ev.get("target", ""))))
		"unit.revive":
			return str(ev.get("targetUnitId", ev.get("targetInstanceId", ev.get("target", ""))))
		_:
			return ""

static func skill_id(frame: Dictionary) -> int:
	var ev: Dictionary = frame.get("event", {}) if frame.get("event") is Dictionary else {}
	if ev.has("skillId") and ev.get("skillId") != null:
		return int(ev.get("skillId"))
	return 0

# Display name of a skill from the original database. Falls back to the raw id.
static func skill_label(engine_root, skill_id_value) -> String:
	var sid := int(skill_id_value)
	if sid <= 0:
		return ""
	if engine_root != null and engine_root.skills_db != null:
		var skill = engine_root.skills_db.skill(sid)
		if skill is Dictionary:
			var name := str(skill.get("name", "")).strip_edges()
			if name != "":
				return name
	return "Kỹ năng %d" % sid

# ---------- damage numbers ----------

static func damage_size(value: float, lethal: bool) -> int:
	if lethal:
		return LETHAL_SIZE
	if absf(value) >= 600.0:
		return DAMAGE_SIZE + 6
	return DAMAGE_SIZE

static func damage_color(color_key: String) -> Color:
	match color_key:
		"lethal":
			return LETHAL_COLOR
		"heal":
			return HEAL_COLOR
		_:
			return DAMAGE_COLOR

# Damage numbers are built only from values the engine reports in the event.
static func damage_numbers(frame: Dictionary) -> Array:
	var ev: Dictionary = frame.get("event", {}) if frame.get("event") is Dictionary else {}
	var kind := str(frame.get("kind", ""))
	var out: Array = []
	if kind == "bp.collision":
		var damage := float(ev.get("damage", 0))
		if damage <= 0.0:
			return out
		for pair in [
			[str(ev.get("attackerInstanceId", ev.get("attacker", ""))), float(ev.get("attackerAfter", 0)), float(ev.get("attackerBefore", 0))],
			[str(ev.get("defenderInstanceId", ev.get("defender", ""))), float(ev.get("defenderAfter", 0)), float(ev.get("defenderBefore", 0))]
		]:
			var unit_id: String = pair[0]
			var after: float = pair[1]
			var before: float = pair[2]
			if unit_id == "":
				continue
			var lost := before - after
			if lost <= 0.0:
				continue
			var lethal := after <= 0.0001
			out.append({
				"unitId": unit_id,
				"text": "-%d" % int(round(lost)),
				"colorKey": "lethal" if lethal else "damage",
				"color": damage_color("lethal" if lethal else "damage"),
				"size": damage_size(lost, lethal),
				"delta": -lost,
				"lethal": lethal,
				"source": "collision"
			})
	elif kind == "skill.experimental.action":
		var delta := float(ev.get("delta", 0))
		if delta == 0.0:
			return out
		var unit_id := str(ev.get("targetInstanceId", ev.get("target", "")))
		if unit_id == "":
			return out
		var healed := delta > 0.0
		var lethal: bool = (not healed) and (ev.get("aliveAfter") == false)
		var key := "heal" if healed else ("lethal" if lethal else "damage")
		out.append({
			"unitId": unit_id,
			"text": ("+%d" if healed else "-%d") % int(round(absf(delta))),
			"colorKey": key,
			"color": damage_color(key),
			"size": damage_size(delta, lethal) if not healed else HEAL_SIZE,
			"delta": delta,
			"lethal": lethal,
			"source": "skill"
		})
	return out

# ---------- view helpers ----------

static func side_of(frame: Dictionary, instance_id: String) -> String:
	for side in ["allies", "enemies"]:
		for view in frame.get(side, []):
			if str(view.get("instanceId", "")) == instance_id:
				return side
	return ""

static func card_of(frame: Dictionary, instance_id: String) -> Dictionary:
	for side in ["allies", "enemies"]:
		for view in frame.get(side, []):
			if str(view.get("instanceId", "")) == instance_id:
				return view
	return {}

static func reserve_ids(frame: Dictionary, side: String) -> Array:
	var combat: Dictionary = frame.get("combat", {}) if frame.get("combat") is Dictionary else {}
	var key := "reservesAllies" if side == "allies" else "reservesEnemies"
	var out: Array = []
	for id in combat.get(key, []):
		out.append(str(id))
	return out

static func bp_percent(view: Dictionary) -> float:
	var initial := maxf(1.0, float(view.get("initialPower", 0)))
	return clampf(100.0 * float(view.get("power", 0)) / initial, 0.0, 100.0)

static func is_active(frame: Dictionary, side: String, instance_id: String) -> bool:
	var combat: Dictionary = frame.get("combat", {}) if frame.get("combat") is Dictionary else {}
	var key := "activeAllies" if side == "allies" else "activeEnemies"
	return str(combat.get(key, "")) == instance_id

# ---------- outcome ----------

static func banner_text(outcome: String) -> String:
	match outcome:
		"allies_win":
			return "THẮNG LỢI"
		"enemies_win":
			return "THẤT BẠI"
		"draw":
			return "HÒA"
		"safety_limit":
			return "HẾT GIỚI HẠN"
		"max_rounds":
			return "HẾT SỐ VÒNG"
		"unsupported":
			return "STRICT"
		_:
			return "KẾT THÚC"

static func banner_color(outcome: String) -> Color:
	match outcome:
		"allies_win":
			return Color("54d67a")
		"enemies_win":
			return Color("ff6b5e")
		"draw", "safety_limit", "max_rounds":
			return Color("ffd24a")
		_:
			return Color("e8eef7")

static func winner_line(outcome: String) -> String:
	match outcome:
		"allies_win":
			return "Phe ta thắng trận"
		"enemies_win":
			return "Phe địch thắng trận"
		"draw":
			return "Hai phe hòa"
		"safety_limit":
			return "Dừng ở giới hạn an toàn"
		"max_rounds":
			return "Hết số vòng"
		_:
			return outcome

# Stable signature of a result. Used by tests to prove playback speed cannot change a battle.
static func battle_signature(result: Dictionary) -> String:
	var events: Array = result.get("events", []) if result.get("events") is Array else []
	var last_seq := -1
	if not events.is_empty() and events[events.size() - 1] is Dictionary:
		last_seq = int((events[events.size() - 1] as Dictionary).get("seq", -1))
	var rounds := 0
	if result.get("summary") is Dictionary:
		rounds = int((result["summary"] as Dictionary).get("roundsPlayed", 0))
	if rounds == 0 and result.get("rounds") is Array:
		rounds = (result["rounds"] as Array).size()
	return "%s|%d|%d|%d" % [str(result.get("outcome", "")), rounds, events.size(), last_seq]
