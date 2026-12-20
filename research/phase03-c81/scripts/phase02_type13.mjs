// Isolated MODEL A (enemy reduction uses y) vs MODEL B (default; uses z) comparison for all 63 type 13 direct skills.
// Neither model is an original verified formula. Default remains MODEL B.
import fs from 'node:fs';
import path from 'node:path';
import { createEngine, loadDatabase } from '../engine/index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const { db, paramMap } = loadDatabase();
const all = Object.values(db.skills).filter(s => s.inDirectCollection && s.type === 13).sort((a, b) => a.id - b.id);

function run(model, skillId, selfPower, enemyPower) {
  const { engine } = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', script: [0], type13Model: model });
  const self = { id: 'self', power: selfPower, initialPower: selfPower, alive: true, statuses: {} };
  const enemy = { id: 'enemy', power: enemyPower, initialPower: enemyPower, alive: true, statuses: {} };
  const r = engine.executeSkill(skillId, { self, enemy, allies: [self], enemies: [enemy] });
  return {
    status: r.status, outcome: r.outcome, selfAfter: self.power, enemyAfter: enemy.power,
    selfDelta: self.power - selfPower, enemyDelta: enemy.power - enemyPower,
    reductionPct: r.plan.actions[1].pct, ambiguity: r.plan.ambiguity
  };
}

const rows = all.map(s => {
  const equal = {
    input: { self: 1000, enemy: 1000 },
    modelA: run('A', s.id, 1000, 1000),
    modelB: run('B', s.id, 1000, 1000)
  };
  return {
    skillId: s.id, name: s.name, x: s.x, y: s.y, z: s.z, displayArgs: paramMap.types['13'].display_args,
    equal, differenceEnemyPowerAtEqual: equal.modelA.enemyAfter - equal.modelB.enemyAfter
  };
});

const special = all.find(s => s.id === 21004);
const scenarios = [
  { name: 'equal_1000_1000', self: 1000, enemy: 1000 },
  { name: 'self_lower_500_1500', self: 500, enemy: 1500 },
  { name: 'self_higher_1500_500', self: 1500, enemy: 500 }
];
const mandatory = {
  skillId: 21004, x: special.x, y: special.y, z: special.z,
  scenarios: scenarios.map(sc => ({ ...sc, modelA: run('A', 21004, sc.self, sc.enemy), modelB: run('B', 21004, sc.self, sc.enemy) }))
};
const stats = {
  directType13Count: all.length,
  allYPositive: all.every(s => s.y > 0),
  allZZero: all.every(s => s.z === 0),
  x: { min: Math.min(...all.map(s => s.x)), max: Math.max(...all.map(s => s.x)) },
  y: { min: Math.min(...all.map(s => s.y)), max: Math.max(...all.map(s => s.y)) },
  z: { min: Math.min(...all.map(s => s.z)), max: Math.max(...all.map(s => s.z)) },
  displayArgs: paramMap.types['13'].display_args,
  modelA: { enemyReductionSource: 'y', all63UseY: rows.every(r => r.equal.modelA.reductionPct === r.y), equalScenarioEnemyMinusSelfTotal: rows.reduce((acc, r) => acc + (r.equal.modelA.enemyDelta), 0) },
  modelB: { enemyReductionSource: 'z (current default)', all63UseZ: rows.every(r => r.equal.modelB.reductionPct === r.z), equalScenarioEnemyDeltaTotal: rows.reduce((acc, r) => acc + r.equal.modelB.enemyDelta, 0) }
};
const out = {
  schema: 'skill-effect-recovery-02/type-13-model-comparison/v1',
  generatedAt: new Date().toISOString(),
  evidencePolicy: 'Both models are EXPERIMENTAL_ONLY hypotheses. No original battle formula is verified; STRICT remains UNSUPPORTED.',
  defaultModel: 'B',
  stats,
  mandatorySkill21004: mandatory,
  selectedSkills: rows.filter(r => [21004, 21005, 21008, 21014, 21015, all[all.length - 1].id].includes(r.skillId)),
  all63EqualScenario: rows.map(r => ({
    skillId: r.skillId, x: r.x, y: r.y, z: r.z,
    modelA: { selfAfter: r.equal.modelA.selfAfter, enemyAfter: r.equal.modelA.enemyAfter },
    modelB: { selfAfter: r.equal.modelB.selfAfter, enemyAfter: r.equal.modelB.enemyAfter },
    differenceEnemyPower: r.differenceEnemyPowerAtEqual
  }))
};
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'reports', 'TYPE_13_MODEL_COMPARISON.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ stats, mandatory }, null, 2));
