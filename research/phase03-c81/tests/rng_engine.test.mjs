import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, DeterministicRNG, loadDatabase, BattleEventLog } from '../engine/index.mjs';

const { db } = loadDatabase();
const unit = (id, power, extra = {}) => ({ id, power, initialPower: power, alive: true, statuses: {}, ...extra });
const skillOfType = t => Object.values(db.skills).find(s => s.inDirectCollection && s.type === t).id;

test('RNG-01 same seed gives same sequence; different seed differs; script is exact', () => {
  const a = new DeterministicRNG(12345), b = new DeterministicRNG(12345), c = new DeterministicRNG(12346);
  const seqA = Array.from({ length: 20 }, () => a.draw(100));
  const seqB = Array.from({ length: 20 }, () => b.draw(100));
  const seqC = Array.from({ length: 20 }, () => c.draw(100));
  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, seqC);
  const s = new DeterministicRNG(1, [1, 2, 3]);
  assert.deepEqual([s.draw(10), s.draw(10), s.draw(10)], [1, 2, 3]);
  assert.deepEqual(new DeterministicRNG(1, [99]).chance(1), true);
  assert.deepEqual(new DeterministicRNG(1, [100]).chance(1), false);
});

test('ENGINE-01 STRICT returns UNSUPPORTED for battle skill and logs all params', () => {
  const { engine, log } = createEngine({ mode: 'STRICT' });
  const self = unit('10117', 1000), enemy = unit('e1', 1000);
  const r = engine.executeSkill(21031, { self, enemy, allies: [self], enemies: [enemy] });
  assert.equal(r.status, 'UNSUPPORTED');
  assert.equal(r.type, 5);
  assert.match(r.reason, /no verified client battle execution/);
  assert.deepEqual(r.logEvent.params, { x: 11, y: 60, z: 40, cycle: 0, passive: 0, position: 1, effect: [0, 0, 0, 0] });
  assert.equal(log.events.length, 1);
  assert.equal(log.events[0].kind, 'skill.unsupported');
  assert.equal(log.events[0].seq, 1);
  assert.equal(self.power, 1000);
  assert.equal(enemy.power, 1000);
});

test('ENGINE-02 EXPERIMENTAL Susanoo 21031 uses raw x/y/z and applies documented experimental plan', () => {
  const { engine, log } = createEngine({ mode: 'EXPERIMENTAL', script: [0] });
  const self = unit('10117', 1000), enemy = unit('e1', 1000);
  const r = engine.executeSkill(21031, { self, enemy, allies: [self], enemies: [enemy], round: 1 });
  assert.equal(r.status, 'EXPERIMENTAL_ONLY');
  assert.equal(r.executed, true);
  assert.equal(r.roll.chancePct, 11);
  assert.equal(r.roll.success, true);
  assert.equal(self.power, 1600); // 1000 + 60% of 1000
  assert.equal(self.nextTurnDebtPct, 40);
  assert.equal(enemy.power, 1000);
  assert.equal(r.plan.actions[0].pct, 60);
  assert.equal(log.events[0].kind, 'skill.experimental.start');
  assert.ok(log.events.some(e => e.kind === 'skill.experimental.action' && e.before === 1000 && e.after === 1600));
  assert.ok(log.events.every((e, i) => e.seq === i + 1));
});

test('ENGINE-03 EXPERIMENTAL 22348 (16,80,50) and decimal skill 22000: no decimal truncation', () => {
  const e1 = createEngine({ mode: 'EXPERIMENTAL', script: [0] });
  let self = unit('15117', 1000), enemy = unit('e1', 1000);
  let r = e1.engine.executeSkill(22348, { self, enemy, allies: [self], enemies: [enemy] });
  assert.equal(self.power, 1800);
  assert.equal(self.nextTurnDebtPct, 50);

  const e2 = createEngine({ mode: 'EXPERIMENTAL', script: [0] });
  self = unit('s', 1000); enemy = unit('e', 1000);
  r = e2.engine.executeSkill(22000, { self, enemy, allies: [self], enemies: [enemy] });
  assert.equal(r.type, 7);
  assert.equal(r.roll.chancePct, 21.25);
  assert.equal(r.applied[0].applied[0].after, 745); // 1000 - 25.5% of 1000, NOT 25%
  const action = e2.log.events.find(e => e.kind === 'skill.experimental.action');
  assert.equal(action.pct, 25.5);
  assert.equal(r.description.truncated, true);
  assert.deepEqual(r.description.rawValues, [21.25, 25.5]);
});

test('ENGINE-04 type13 display shows y twice but experimental raw rule uses z for enemy reduction', () => {
  const s = db.skills[String(skillOfType(13))];
  assert.deepEqual([s.x, s.y, s.z], [35, 15, 0]);
  const { engine } = createEngine({ mode: 'EXPERIMENTAL', script: [0] });
  const self = unit('s', 1000), enemy = unit('e', 1000);
  const r = engine.executeSkill(s.id, { self, enemy, allies: [self], enemies: [enemy] });
  assert.deepEqual(r.description.args, ['x', 'y', 'y']);
  assert.match(r.description.text, /kẻ thù hiện tại bằng 15％/);
  assert.match(r.description.text, /riêng mình bằng 15％/);
  assert.equal(self.power, 1150);
  assert.equal(enemy.power, 1000); // raw z = 0
  assert.equal(r.plan.actions[1].pct, 0);
});

test('INT-01 type4 duplicate enemy condition; type38 seal + BP difference only when self higher', () => {
  const e1 = createEngine({ mode: 'EXPERIMENTAL' });
  const self = unit('s', 1000), a = unit('e1', 1000, { rootId: 'dup' }), b = unit('e2', 1000, { rootId: 'dup' });
  let r = e1.engine.executeSkill(21189, { self, enemy: a, allies: [self], enemies: [a, b] });
  assert.equal(r.executed, true);
  assert.equal(self.power, 1360);

  const e2 = createEngine({ mode: 'EXPERIMENTAL', script: [0] });
  let s2 = unit('s', 1000), en = unit('e', 500);
  r = e2.engine.executeSkill(skillOfType(38), { self: s2, enemy: en, allies: [s2], enemies: [en] });
  assert.equal(r.executed, true);
  assert.equal(en.statuses.seal.sourceSkillId, skillOfType(38));
  assert.equal(en.power, 0); // 500 - 300% of (1000-500)

  const e3 = createEngine({ mode: 'EXPERIMENTAL', script: [0] });
  s2 = unit('s', 500); en = unit('e', 1500);
  r = e3.engine.executeSkill(skillOfType(38), { self: s2, enemy: en, allies: [s2], enemies: [en] });
  assert.equal(en.statuses.seal !== undefined, true);
  assert.equal(en.power, 1500); // no BP difference when self is lower
  assert.ok(r.logEvents.some(e => e.kind === 'skill.experimental.action_skip' && e.when === 'self_higher'));
});

test('INT-02 poison blocks revival; type30 death trigger disables enemy ninjutsu only on death phase', () => {
  const e1 = createEngine({ mode: 'EXPERIMENTAL', script: [0] });
  const caster = unit('caster', 1000);
  const dead = unit('dead', 0, { alive: false });
  dead.statuses.poison = { count: 1 }; // applied by type31 earlier
  e1.engine.buffs.apply(dead, 'poison', { sourceSkillId: skillOfType(31) });
  const enemy = unit('e', 1000);
  let r = e1.engine.executeSkill(skillOfType(20), { self: caster, enemy, allies: [caster, dead], enemies: [enemy] });
  assert.equal(r.executed, true);
  assert.equal(dead.alive, false);
  assert.match(JSON.stringify(r.applied), /poisoned unit cannot be revived/);
  assert.ok(e1.log.events.some(e => e.kind === 'skill.experimental.action_skip' && /poisoned/.test(e.reason)));

  const e2 = createEngine({ mode: 'EXPERIMENTAL' });
  const self = unit('s', 1000), en = unit('e', 1000);
  r = e2.engine.executeSkill(skillOfType(30), { self, enemy: en, allies: [self], enemies: [en], phase: 'during_battle' });
  assert.equal(r.executed, false);
  assert.equal(en.statuses.ninjutsuDisabled, undefined);
  r = e2.engine.executeSkill(skillOfType(30), { self, enemy: en, allies: [self], enemies: [en], phase: 'on_death' });
  assert.equal(r.executed, true);
  assert.equal(en.statuses.ninjutsuDisabled !== undefined, true);
});

test('INT-03 type42 berserk grants immunity to ninjutsu and sets enemy BP to 1; type16 negates after enemy ninjutsu', () => {
  const e1 = createEngine({ mode: 'EXPERIMENTAL', script: [0] });
  const sasuke = unit('sasuke', 0, { alive: false, isCommemSusanooSasuke: true, initialPower: 1000 });
  const naruto = unit('naruto', 1000, { isNaruto: true });
  const enemy = unit('e', 1000);
  let r = e1.engine.executeSkill(skillOfType(42), { self: sasuke, enemy, allies: [sasuke, naruto], enemies: [enemy], sasukeDead: true });
  assert.equal(r.executed, true);
  assert.equal(naruto.statuses.berserk.immunity, 'ninjutsu');
  assert.equal(naruto.statuses.immuneNinjutsu !== undefined, true);
  assert.equal(enemy.power, 1);

  const e2 = createEngine({ mode: 'EXPERIMENTAL', script: [0] });
  const s2 = unit('s', 1000), en = unit('e', 1000);
  r = e2.engine.executeSkill(skillOfType(16), { self: s2, enemy: en, allies: [s2], enemies: [en], event: { enemyActivatedNinjutsu: true } });
  assert.equal(r.executed, true);
  assert.equal(en.statuses.ninjutsuNegated !== undefined, true);
});

test('ENGINE-05 server replay record and buff tick/log behavior', () => {
  const { engine, log } = createEngine({ mode: 'STRICT' });
  let r = engine.ingestReplayRecord({ process: [], heros_skill_Times: {}, attacker_status: [], defender_status: [] });
  assert.equal(r.status, 'SERVER_REPLAY_DATA_ONLY');
  assert.deepEqual(r.missing, []);
  r = engine.ingestReplayRecord({ process: [] });
  assert.equal(r.status, 'INCOMPLETE_SERVER_REPLAY');
  assert.equal(log.events.filter(e => e.kind === 'server.replay.record').length, 2);

  const u = unit('u', 100);
  engine.buffs.apply(u, 'seal', { duration: 1, sourceSkillId: 1 });
  assert.equal(engine.buffs.has(u, 'seal'), true);
  assert.deepEqual(engine.buffs.tick(u), ['seal']);
  assert.equal(engine.buffs.has(u, 'seal'), false);
});
