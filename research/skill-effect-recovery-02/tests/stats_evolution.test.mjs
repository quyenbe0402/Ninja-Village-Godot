import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDatabase, SkillRegistry, computeStats } from '../engine/index.mjs';

const { db, paramMap } = loadDatabase();
const registry = new SkillRegistry(db, paramMap);

test('STAT-01 level-1 displayed stats match source data for anchors', () => {
  assert.deepEqual(computeStats(registry.form('10117'), 1), { atk: 170, def: 133, tough: 35, level: 1, rebirth: 0, multiplier: 1, evidence: ['VERIFIED_CODE: NJStatic::getHeroStaticAttackAndDefenseByLevel 0x52a7b0', 'VERIFIED_CODE: NJStatic::getBodySkillByLevel 0x52accc (tough)'] });
  const s = computeStats(registry.form('15143'), 1);
  assert.deepEqual([s.atk, s.def, s.tough], [133, 170, 45]);
  const c = computeStats(registry.form('15117'), 1);
  assert.deepEqual([c.atk, c.def, c.tough], [170, 133, 35]);
});

test('STAT-02 floor growth per level and rebirth coefficient from config.rebirth', () => {
  const l2 = computeStats(registry.form('15143'), 2);
  assert.deepEqual([l2.atk, l2.def, l2.tough], [146, 187, 45]);
  const l60 = computeStats(registry.form('10117'), 60);
  assert.deepEqual([l60.atk, l60.def, l60.tough], [1181, 924, 86]);
  const r1 = computeStats(registry.form('10117'), 60, 1, db.config);
  assert.deepEqual([r1.atk, r1.def, r1.tough, r1.multiplier], [1771, 1386, 86, 1.5]); // tough has no rebirth multiplier in 0x52accc
  const r2 = computeStats(registry.form('10117'), 60, 2, db.config);
  assert.deepEqual([r2.atk, r2.def, r2.tough, r2.multiplier], [2362, 1848, 86, 2]);
  assert.throws(() => computeStats(registry.form('10117'), 60, 4, db.config), /rebirth/);
});

test('EVO-01 Sakura commem chain 15143 -> 16143 -> 17143 with costs', () => {
  assert.deepEqual(registry.evolutionChain(15143), ['15143', '16143', '17143']);
  const f1 = registry.form('15143'), f2 = registry.form('16143'), f3 = registry.form('17143');
  assert.deepEqual(f1.updateItems, [200000, 0, [47145, 30]]);
  assert.deepEqual(f2.updateItems, [500000, 0, [47146, 15]]);
  assert.deepEqual([f1.star, f2.star, f3.star], [4, 5, 6]);
  assert.equal(String(f1.updateId), '16143');
  assert.equal(String(f2.updateId), '17143');
  assert.equal(Number(f3.updateId), 0);
  assert.equal(registry.evolutionChain(15143).length, 3);
});

test('EVO-02 4★->5★ and 5★->6★ costs across the 437 steps', () => {
  const c45 = db.evolutionSteps.filter(e => e.updateItems[0] === 200000 && e.updateItems[2][0] === 47145 && e.updateItems[2][1] === 30);
  const c56 = db.evolutionSteps.filter(e => e.updateItems[0] === 500000 && e.updateItems[2][0] === 47146 && e.updateItems[2][1] === 15);
  assert.equal(c45.length, 60);
  assert.equal(c56.length, 377);
  assert.equal(c45.length + c56.length, 437);
  assert.deepEqual(registry.form('10117').updateItems, [200000, 0, [47145, 30]]);
  assert.deepEqual(registry.form('11117').updateItems, [500000, 0, [47146, 15]]);
});

test('ANCHOR-01 Sasuke 10117 / commem 15117 use Susanoo 21031 / 22348', () => {
  assert.equal(registry.form('10117').skill1, 21031);
  assert.equal(registry.form('11117').skill1, 22031);
  assert.equal(registry.form('12117').skill1, 22031);
  assert.equal(registry.form('15117').skill1, 22348);
  assert.deepEqual([db.skills['21031'].x, db.skills['21031'].y, db.skills['21031'].z], [11, 60, 40]);
  assert.deepEqual([db.skills['22348'].x, db.skills['22348'].y, db.skills['22348'].z], [16, 80, 50]);
  // identity by form ID, never by character name
  assert.equal(registry.evolutionChain(10117)[0], '10117');
  assert.notEqual('10117', '15117');
  assert.equal(registry.form('10117').name.trim(), registry.form('15117').name.trim());
});
