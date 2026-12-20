# EngineRoot - loads the C 8.1 research data and builds the battle engine.
# Mirrors createEngine() in the JavaScript reference implementation.
class_name EngineRoot
extends RefCounted

const DB_PATH := "res://data/SKILL_DATABASE_C81.json"
const PARAM_PATH := "res://data/SKILL_PARAMETER_MAPPING.json"
const BOND_PATH := "res://data/BOND_DATA.json"
const EQUIP_PATH := "res://data/EQUIPMENT_DATA.json"

var db: Dictionary
var param_map: Dictionary
var bond_data: Dictionary = {}
var equipment: Dictionary = {}
var cards: CardDatabase
var skills_db: SkillDatabase
var rng: DeterministicRNG
var log_ref: BattleEventLog
var engine: BattleEngine

static func load_json(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		push_error("missing data file: " + path)
		return {}
	var text := FileAccess.get_file_as_string(path)
	var parsed = JSON.parse_string(text)
	if not (parsed is Dictionary):
		push_error("invalid JSON: " + path)
		return {}
	return parsed

static func create(mode: String = "STRICT", seed: int = 1, scripted = null, type13: String = "B") -> EngineRoot:
	var root := EngineRoot.new()
	root.db = load_json(DB_PATH)
	root.param_map = load_json(PARAM_PATH)
	root.bond_data = load_json(BOND_PATH)
	root.equipment = load_json(EQUIP_PATH)
	root.cards = CardDatabase.new(root.db)
	root.skills_db = SkillDatabase.new(root.db, root.param_map)
	root.rng = DeterministicRNG.new(seed, scripted)
	root.log_ref = BattleEventLog.new()
	root.engine = BattleEngine.new(root.cards, root.skills_db, mode, root.rng, root.log_ref, type13)
	return root

func make_simulator(max_rounds: int = 10, max_trigger_depth: int = 4) -> BattleSimulator:
	return BattleSimulator.new(engine, max_rounds, max_trigger_depth)

# Explicit combat model selection. LEGACY_SKILL_SIM preserves the existing model.
# SEQUENTIAL_BP_V1 is EXPERIMENTAL_ONLY.
func make_battle_simulator(max_rounds: int = 10, max_trigger_depth: int = 4, combat_model: String = "LEGACY_SKILL_SIM", max_confrontations: int = 100, max_revives_per_unit: int = 1):
	if combat_model == "SEQUENTIAL_BP_V1":
		return SequentialBattleSimulator.new(engine, max_rounds, max_trigger_depth, max_confrontations, max_revives_per_unit)
	if combat_model == "LEGACY_SKILL_SIM" or combat_model == "":
		return BattleSimulator.new(engine, max_rounds, max_trigger_depth)
	push_error("unknown combatModel: " + combat_model)
	return BattleSimulator.new(engine, max_rounds, max_trigger_depth)

# Re-bind a fresh RNG, log and status manager without reloading the 2.7 MB data file.
# Used for many sequential battles (differential runs, replay, rematch).
func reset(p_seed: int = 1, scripted = null) -> void:
	rng = DeterministicRNG.new(p_seed, scripted)
	log_ref = BattleEventLog.new()
	engine.rng = rng
	engine.log_ref = log_ref
	engine.buffs = StatusEffectManager.new(log_ref)

func set_type13_model(model: String) -> void:
	engine.type13_model = model

func counts() -> Dictionary:
	return db.get("counts", {})
