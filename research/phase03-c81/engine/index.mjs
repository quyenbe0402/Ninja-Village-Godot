export { loadDatabase, SkillRegistry, PHASE_ROOT } from './database.mjs';
export { DescriptionResolver } from './description.mjs';
export { computeStats } from './stats.mjs';
export { BondResolver } from './bonds.mjs';
export { DeterministicRNG } from './rng.mjs';
export { TriggerSystem, TRIGGER_BY_TYPE, PHASE_ORDER } from './triggers.mjs';
export { BuffManager } from './buffs.mjs';
export { resolveTargets, enemyHasDuplicate } from './targeting.mjs';
export { SkillEngine, BattleEventLog } from './skill_engine.mjs';
export { BattleSimulator, MAX_ROUNDS, MAX_UNITS_PER_SIDE, MAX_SCHEDULE_ENTRIES, MAX_EXTRA_ACTIONS_PER_UNIT_ROUND, MAX_TRIGGER_DEPTH_LIMIT, MAX_POWER } from './battle_sim.mjs';
export { SequentialBattleSimulator, COMBAT_MODELS, COMBAT_MODEL_VERSION, SEQUENTIAL_MODEL_VERSIONS, DEFAULT_MAX_CONFRONTATIONS, MAX_CONFRONTATIONS, DEFAULT_MAX_REVIVES_PER_UNIT, MAX_REVIVES_PER_UNIT } from './sequential_combat.mjs';

import { BattleSimulator as LegacyBattleSimulator } from './battle_sim.mjs';
import { SequentialBattleSimulator, COMBAT_MODELS as MODELS } from './sequential_combat.mjs';

// Explicit combat model selection. LEGACY_SKILL_SIM is the default and preserves the
// Phase 02.2/03.2 simulation. SEQUENTIAL_BP_V1 (rules version 1) and
// SEQUENTIAL_BP_V2 (rules version 2, current sequential default) are EXPERIMENTAL_ONLY.
export function createBattleSimulator(engine, options = {}) {
  const model = options.combatModel ?? MODELS.LEGACY_SKILL_SIM;
  if (model === MODELS.LEGACY_SKILL_SIM) return new LegacyBattleSimulator(engine, options);
  if (model === MODELS.SEQUENTIAL_BP_V1 || model === MODELS.SEQUENTIAL_BP_V2) {
    return new SequentialBattleSimulator(engine, { ...options, combatModel: model });
  }
  throw new Error('unknown combatModel: ' + String(model));
}

// Replay dispatch: a saved record selects its rules version from its saved
// combatModelVersion field (falling back to combatModel / current default).
export function createBattleSimulatorFromRecord(engine, record = {}, options = {}) {
  const model = record.combatModel ?? MODELS.LEGACY_SKILL_SIM;
  const combatModelVersion = record.combatModelVersion ?? options.combatModelVersion;
  return createBattleSimulator(engine, { ...options, combatModel: model, combatModelVersion });
}

import { loadDatabase, SkillRegistry } from './database.mjs';
import { DescriptionResolver } from './description.mjs';
import { BondResolver } from './bonds.mjs';
import { DeterministicRNG } from './rng.mjs';
import { SkillEngine, BattleEventLog } from './skill_engine.mjs';

export function createEngine({ mode = 'STRICT', seed = 1, script = null, db = null, paramMap = null, type13Model = 'B' } = {}) {
  const loaded = db && paramMap ? { db, paramMap } : loadDatabase();
  const log = new BattleEventLog();
  const rng = new DeterministicRNG(seed, script);
  const engine = new SkillEngine({ ...loaded, mode, rng, log, type13Model });
  return { engine, registry: new SkillRegistry(loaded.db, loaded.paramMap), description: new DescriptionResolver(loaded.db, loaded.paramMap), bonds: new BondResolver(loaded.db), rng, log };
}
