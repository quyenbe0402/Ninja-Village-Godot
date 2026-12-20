export { loadDatabase, SkillRegistry, PHASE_ROOT } from './database.mjs';
export { DescriptionResolver } from './description.mjs';
export { computeStats } from './stats.mjs';
export { BondResolver } from './bonds.mjs';
export { DeterministicRNG } from './rng.mjs';
export { TriggerSystem, TRIGGER_BY_TYPE, PHASE_ORDER } from './triggers.mjs';
export { BuffManager } from './buffs.mjs';
export { resolveTargets, enemyHasDuplicate } from './targeting.mjs';
export { SkillEngine, BattleEventLog } from './skill_engine.mjs';

import { loadDatabase, SkillRegistry } from './database.mjs';
import { DescriptionResolver } from './description.mjs';
import { BondResolver } from './bonds.mjs';
import { DeterministicRNG } from './rng.mjs';
import { SkillEngine, BattleEventLog } from './skill_engine.mjs';

export function createEngine({ mode = 'STRICT', seed = 1, script = null, db = null, paramMap = null } = {}) {
  const loaded = db && paramMap ? { db, paramMap } : loadDatabase();
  const log = new BattleEventLog();
  const rng = new DeterministicRNG(seed, script);
  const engine = new SkillEngine({ ...loaded, mode, rng, log });
  return { engine, registry: new SkillRegistry(loaded.db, loaded.paramMap), description: new DescriptionResolver(loaded.db, loaded.paramMap), bonds: new BondResolver(loaded.db), rng, log };
}
