import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, loadDatabase } from '../engine/index.mjs';

const { db, paramMap } = loadDatabase();
const direct = Object.values(db.skills).filter(s => s.inDirectCollection);
const type13 = direct.filter(s => s.type === 13).sort((a, b) => a.id - b.id);
const zeros = n => Array(n).fill(0);

test('TYPE13-01 all 63 direct type 13 records have y>0, z=0 and display x,y,y', () => {
  assert.equal(type13.length, 63);
  assert.equal(type13.every(s => s.y > 0 && s.z === 0), true);
  assert.deepEqual(paramMap.types['13'].display_args, ['x', 'y', 'y']);
  const s = db.skills['21004'];
  assert.deepEqual([s.type, s.x, s.y, s.z], [13, 35, 15, 0]);
});

test('TYPE13-02 isolated MODEL A (y) and MODEL B (z) for 21004 controlled scenarios', () => {
  const scenarios = [
    { name: 'equal', self: 1000, enemy: 1000, expect: { A: { self: 1150, enemy: 850 }, B: { self: 1150, enemy: 1000 } } },
    { name: 'self_lower', self: 500, enemy: 1500, expect: { A: { self: 575, enemy: 1275 }, B: { self: 575, enemy: 1500 } } }
  ];
  for (const sc of scenarios) {
    for (const model of ['A', 'B']) {
      const { engine } = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', script: [0], type13Model: model });
      const self = { id: 'self', power: sc.self, initialPower: sc.self, alive: true, statuses: {} };
      const enemy = { id: 'enemy', power: sc.enemy, initialPower: sc.enemy, alive: true, statuses: {} };
      const r = engine.executeSkill(21004, { self, enemy, allies: [self], enemies: [enemy] });
      assert.equal(r.status, 'EXPERIMENTAL_ONLY');
      assert.equal(r.plan.type13Model, model);
      assert.ok(r.ambiguity.length > 0);
      assert.equal(self.power, sc.expect[model].self, `${model} ${sc.name} self`);
      assert.equal(enemy.power, sc.expect[model].enemy, `${model} ${sc.name} enemy`);
    }
  }
});

test('TYPE13-03 all 63 type 13 skills: MODEL A uses y, MODEL B default keeps z=0, neither is STRICT', () => {
  for (const model of ['A', 'B']) {
    const { engine } = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', script: zeros(80), type13Model: model });
    for (const s of type13) {
      const self = { id: 'self', power: 1000, initialPower: 1000, alive: true, statuses: {} };
      const enemy = { id: 'enemy', power: 1000, initialPower: 1000, alive: true, statuses: {} };
      const r = engine.executeSkill(s.id, { self, enemy, allies: [self], enemies: [enemy] });
      assert.equal(r.status, 'EXPERIMENTAL_ONLY', `${s.id} ${model}`);
      assert.equal(self.power, 1000 + s.y * 10, `${s.id} ${model} self`);
      const expectedEnemy = model === 'A' ? 1000 - s.y * 10 : 1000;
      assert.equal(enemy.power, expectedEnemy, `${s.id} ${model} enemy`);
      assert.equal(r.plan.actions[1].pct, model === 'A' ? s.y : s.z);
    }
  }
  const strictA = createEngine({ db, paramMap, mode: 'STRICT', type13Model: 'A' });
  const strictB = createEngine({ db, paramMap, mode: 'STRICT', type13Model: 'B' });
  assert.equal(strictA.engine.executeSkill(21004, { self: { power: 1000 }, enemy: { power: 1000 } }).status, 'UNSUPPORTED');
  assert.equal(strictB.engine.executeSkill(21004, { self: { power: 1000 }, enemy: { power: 1000 } }).status, 'UNSUPPORTED');
});

test('TYPE13-04 default remains MODEL B; selecting MODEL A is explicit and never promoted', () => {
  const { engine } = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', script: [0] });
  assert.equal(engine.type13Model, 'B');
  const self = { id: 'self', power: 1000, initialPower: 1000, alive: true, statuses: {} };
  const enemy = { id: 'enemy', power: 1000, initialPower: 1000, alive: true, statuses: {} };
  const r = engine.executeSkill(21004, { self, enemy, allies: [self], enemies: [enemy] });
  assert.equal(r.plan.actions[1].pct, 0);
  assert.equal(enemy.power, 1000);
  assert.throws(() => createEngine({ db, paramMap, type13Model: 'C' }), /type13Model/);
});
