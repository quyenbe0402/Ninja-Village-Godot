# TargetResolver - description-derived target semantics (INFERRED), not recovered combat code.
class_name TargetResolver
extends RefCounted

static func _alive(u) -> bool:
	return u is Dictionary and u.get("alive") != false and float(u.get("power", 0)) > 0.0

static func _dead(u) -> bool:
	return u is Dictionary and not _alive(u)

static func resolve_targets(key: String, ctx: Dictionary) -> Array:
	var enemies: Array = ctx.get("enemies") if ctx.get("enemies") != null else ([ctx["enemy"]] if ctx.get("enemy") != null else [])
	var allies: Array = ctx.get("allies") if ctx.get("allies") != null else ([ctx["self"]] if ctx.get("self") != null else [])
	match key:
		"self":
			return [ctx["self"]] if ctx.get("self") != null else []
		"current_enemy":
			return [ctx["enemy"]] if _alive(ctx.get("enemy")) else []
		"all_enemies", "enemy_team", "enemy":
			return enemies.filter(func(u): return _alive(u))
		"all_dead_allies":
			return allies.filter(func(u): return _dead(u))
		"one_dead_ally":
			for u in allies:
				if _dead(u):
					return [u]
			return []
		"allies+enemies":
			return allies.filter(func(u): return _alive(u)) + enemies.filter(func(u): return _alive(u))
		"ally_naruto":
			return allies.filter(func(u): return _alive(u) and u.get("isNaruto") == true)
		_:
			return []

static func enemy_has_duplicate(enemies: Array) -> bool:
	var ids: Array = []
	for u in enemies:
		if u is Dictionary:
			ids.append(str(u.get("rootId", u.get("id"))))
	var unique: Dictionary = {}
	for id in ids:
		unique[id] = true
	return unique.size() < ids.size()
