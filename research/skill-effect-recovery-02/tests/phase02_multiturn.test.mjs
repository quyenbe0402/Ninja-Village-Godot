import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, BattleSimulator, loadDatabase } from '../engine/index.mjs';

const { db, paramMap } = loadDatabase();
const skills = Object.values(db.skills);
const direct = skills.filter(s => s.inDirectCollection);
const id = (t, n = 0) => direct.filter(s => s.type === t)[n].id;
const zeros = n => Array(n).fill(0);
const make = ({ mode = 'EXPERIMENTAL', seed = 1, script = null, type13Model = 'B' } = {}) => {
  const x = createEngine({ db, paramMap, mode, seed, script, type13Model });
  return { ...x, sim: new BattleSimulator(x.engine) };
};
const base = () => ({
  allies: [{ id: 'a', power: 1000, skills: [id(0)] }],
  enemies: [{ id: 'e', power: 1000, skills: [id(0)] }]
});

test('SIM-01 STRICT isolation and no mutation/RNG in multi-turn simulation', () => {
  const { sim, rng, log } = make({ mode: 'STRICT' });
  const scenario = base();
  const snapshot = structuredClone(scenario);
  const r = sim.run(scenario);
  assert.equal(r.status, 'UNSUPPORTED');
  assert.equal(r.mode, 'STRICT');
  assert.equal(r.mutated, false);
  assert.deepEqual(scenario, snapshot);
  assert.equal(rng.log.length, 0);
  assert.equal(log.events.length, 1);
  assert.equal(log.events[0].kind, 'battle.sim.unsupported');
});

test('SIM-02 deterministic results: same state + same seed => identical; different seed => different RNG', () => {
  const scenario = {
    allies: [{ id: 'a', power: 1000, skills: [id(7), id(0)] }],
    enemies: [{ id: 'e', power: 1000, skills: [id(7), id(0)] }],
    maxRounds: 3
  };
  const r1 = make({ seed: 42 }).sim.run(scenario);
  const r2 = make({ seed: 42 }).sim.run(scenario);
  assert.equal(r1.outcome, r2.outcome);
  assert.deepEqual(r1.finalState, r2.finalState);
  assert.deepEqual(r1.events, r2.events);
  assert.deepEqual(r1.rngLog, r2.rngLog);
  const r3 = make({ seed: 43 }).sim.run(scenario);
  assert.notDeepEqual(r3.rngLog, r1.rngLog);
});

test('SIM-03 successful activation and failed activation observed separately', () => {
  const success = make({ script: [0] });
  const ok = success.sim.run({
    allies: [{ id: 'a', power: 1000, skills: [id(7)] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    maxRounds: 1
  });
  assert.equal(ok.summary.actionsApplied, 1);
  assert.ok(ok.finalState.enemies[0].power < 1000);
  assert.ok(ok.events.some(e => e.kind === 'skill.action.result' && e.outcome === 'applied'));

  const fail = make({ script: [9999] });
  const bad = fail.sim.run({
    allies: [{ id: 'a', power: 1000, skills: [id(7)] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    maxRounds: 1
  });
  assert.equal(bad.summary.actionsApplied, 0);
  assert.equal(bad.summary.actionsSkipped, 1);
  assert.equal(bad.finalState.enemies[0].power, 1000);
  assert.ok(bad.events.some(e => e.kind === 'skill.experimental.roll_fail'));
  const res = bad.events.find(e => e.kind === 'skill.action.result');
  assert.equal(res.attempted, true);
  assert.equal(res.triggered, false);
  assert.equal(res.applied, false);
  assert.equal(res.outcome, 'skipped');
});

test('SIM-04 missing targets are skipped before RNG/state mutation; invalid schedule references are rejected before execution', () => {
  const { sim, rng, log } = make({ script: zeros(10) });
  const r = sim.run({
    allies: [{ id: 'a', power: 1000, skills: [id(7)] }],
    enemies: [{ id: 'e', power: 0, alive: false, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: id(7) }],
    maxRounds: 1
  });
  assert.equal(r.finalState.enemies[0].power, 0);
  assert.equal(r.finalState.enemies[0].alive, false);
  assert.equal(r.summary.actionsApplied, 0);
  assert.equal(r.summary.actionsSkipped, 1);
  assert.equal(rng.log.length, 0);
  assert.ok(r.events.some(e => e.kind === 'skill.action.result' && e.reason === 'missing target'));

  // Phase 02.2: a schedule reference to a non-participant is malformed, not an actor-skip.
  const logBefore = log.events.length;
  const rngBefore = rng.log.length;
  const scenario = {
    allies: [{ id: 'a', power: 1000, skills: [id(7)] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'ghost', skillId: id(7) }],
    maxRounds: 1
  };
  const snapshot = structuredClone(scenario);
  assert.throws(() => sim.run(scenario), /invalid schedule reference/);
  assert.equal(log.events.length, logBefore);
  assert.equal(rng.log.length, rngBefore);
  assert.deepEqual(scenario, snapshot);
});

test('SIM-05 wrong trigger phase does not execute or consume RNG', () => {
  const { sim, rng } = make({ script: zeros(10) });
  const r = sim.run({
    allies: [{ id: 'a', power: 1000, skills: [id(30)] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: id(30) }],
    maxRounds: 1
  });
  const res = r.events.find(e => e.kind === 'skill.action.result');
  assert.equal(res.outcome, 'skipped');
  assert.match(res.reason, /phase/);
  assert.equal(r.finalState.enemies[0].statuses.ninjutsuDisabled, undefined);
  assert.equal(rng.log.length, 0);
});

test('SIM-06 silence blocks skill activation in application and next rounds, then expires', () => {
  const { sim } = make({ script: zeros(100) });
  const r = sim.run({
    allies: [{ id: 'a', power: 1000, skills: [id(34)] }],
    enemies: [{ id: 'e', power: 1000, skills: [id(0)] }],
    schedule: [
      { round: 1, side: 'allies', unitId: 'a', skillId: id(34) },
      { round: 1, side: 'enemies', unitId: 'e', skillId: id(0) },
      { round: 2, side: 'enemies', unitId: 'e', skillId: id(0) },
      { round: 3, side: 'enemies', unitId: 'e', skillId: id(0) }
    ],
    maxRounds: 3
  });
  const enemyResults = r.events.filter(e => e.kind === 'skill.action.result' && e.side === 'enemies');
  assert.deepEqual(enemyResults.map(e => e.outcome), ['blocked', 'blocked', 'applied']);
  assert.equal(enemyResults[0].blockedBy, 'silence');
  assert.equal(r.finalState.enemies[0].statuses.silence, undefined);
  assert.ok(r.events.some(e => e.kind === 'buff.expire' && e.status === 'silence'));
});

test('SIM-07 seal blocks activation, expires after two round ticks, and HP/damage stays in sync', () => {
  const { sim } = make({ script: zeros(100) });
  const r = sim.run({
    allies: [{ id: 'a', power: 1100, skills: [21408] }],
    enemies: [{ id: 'e', power: 1000, skills: [id(0)] }],
    schedule: [
      { round: 1, side: 'allies', unitId: 'a', skillId: 21408 },
      { round: 1, side: 'enemies', unitId: 'e', skillId: id(0) },
      { round: 2, side: 'enemies', unitId: 'e', skillId: id(0) },
      { round: 3, side: 'enemies', unitId: 'e', skillId: id(0) }
    ],
    maxRounds: 3
  });
  // 1100 - 1000 = 100 difference * 300% = 300 damage -> enemy 700 alive after round 1.
  // In round 3 enemy acts with type 0: +30% of 700 = 210 -> 910.
  const dmg = r.events.find(e => e.kind === 'skill.experimental.action' && e.op === 'subPct' && e.skillId === 21408);
  assert.equal(dmg.after, 700);
  assert.equal(r.finalState.enemies[0].power, 910);
  assert.equal(r.finalState.enemies[0].alive, true);
  const enemyResults = r.events.filter(e => e.kind === 'skill.action.result' && e.side === 'enemies');
  assert.deepEqual(enemyResults.map(e => e.outcome), ['blocked', 'blocked', 'applied']);
  assert.equal(enemyResults[0].blockedBy, 'seal');
  assert.equal(r.finalState.enemies[0].statuses.seal, undefined);
});

test('SIM-08 poison stacks and blocks revival; dead target stays dead', () => {
  const { sim } = make({ script: zeros(200) });
  const r = sim.run({
    allies: [
      { id: 'a', power: 100, skills: [] },
      { id: 'b', power: 1000, skills: [id(20)] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [id(31), id(38)] }],
    schedule: [
      { round: 1, side: 'enemies', unitId: 'e', skillId: id(31) },
      { round: 1, side: 'enemies', unitId: 'e', skillId: id(31), extraAction: true, extraActionReason: 'second poison stack is intentional' },
      { round: 1, side: 'enemies', unitId: 'e', skillId: 21408, extraAction: true, extraActionReason: 'seal after the poison stacks is intentional' },
      { round: 2, side: 'allies', unitId: 'b', skillId: id(20) }
    ],
    maxRounds: 2
  });
  const a = r.finalState.allies.find(u => u.id === 'a');
  assert.equal(a.alive, false);
  assert.equal(a.power, 0);
  assert.equal(a.statuses.poison.count, 2);
  assert.ok(r.events.some(e => e.kind === 'unit.death' && e.targetUnitId === 'a'));
  const revive = r.events.find(e => e.kind === 'skill.experimental.action_skip' && /poisoned/.test(e.reason));
  assert.ok(revive);
  assert.ok(r.events.some(e => e.kind === 'skill.action.result' && e.skillId === id(20) && e.outcome === 'skipped'));
});

test('SIM-09 death trigger type30 disables enemy ninjutsu; type10 and non-poison revival sequences work', () => {
  const { sim } = make({ script: zeros(300) });
  const r30 = sim.run({
    allies: [{ id: 'a', power: 100, skills: [21355, id(0)] }, { id: 'dummy', power: 1000, skills: [] }],
    enemies: [{ id: 'e', power: 1000, skills: [21408, id(0)] }],
    schedule: [
      { round: 1, side: 'enemies', unitId: 'e', skillId: 21408 },
      { round: 2, side: 'enemies', unitId: 'e', skillId: id(0) }
    ],
    maxRounds: 2
  });
  assert.ok(r30.finalState.enemies[0].statuses.ninjutsuDisabled);
  assert.ok(r30.events.some(e => e.kind === 'trigger.start' && e.skillId === 21355 && e.phase === 'on_death'));
  const blocked = r30.events.find(e => e.kind === 'skill.action.result' && e.round === 2 && e.side === 'enemies');
  assert.equal(blocked.outcome, 'blocked');
  assert.equal(blocked.blockedBy, 'ninjutsuDisabled');

  const { sim: sim10 } = make({ script: zeros(100) });
  const r10 = sim10.run({
    allies: [{ id: 'a', power: 100, skills: [21009] }],
    enemies: [{ id: 'e', power: 1000, skills: [21408] }],
    schedule: [{ round: 1, side: 'enemies', unitId: 'e', skillId: 21408 }],
    maxRounds: 1
  });
  assert.equal(r10.outcome, 'draw');
  assert.equal(r10.finalState.enemies[0].alive, false);
  assert.equal(r10.finalState.enemies[0].power, 0);
  assert.ok(r10.events.some(e => e.kind === 'trigger.start' && e.skillId === 21009 && e.phase === 'on_death'));

  const { sim: simRevive } = make({ script: zeros(50) });
  const rr = simRevive.run({
    allies: [
      { id: 'dead', power: 0, initialPower: 1000, alive: false, skills: [] },
      { id: 'healer', power: 1000, skills: [id(20)] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'healer', skillId: id(20) }],
    maxRounds: 1
  });
  const revived = rr.finalState.allies.find(u => u.id === 'dead');
  assert.equal(revived.alive, true);
  assert.equal(revived.power, 1200); // y=120% of initialPower 1000
  assert.ok(rr.events.some(e => e.kind === 'unit.revive' && e.targetUnitId === 'dead'));
});

test('SIM-10 type42 triggers only for marked Naruto, grants immunity, and blocks later hostile effects', () => {
  const { sim } = make({ script: zeros(200) });
  const r = sim.run({
    allies: [
      { id: 'sasuke', power: 100, isCommemSusanooSasuke: true, skills: [] },
      { id: 'naruto', power: 1000, isNaruto: true, skills: [21410, id(0)] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [21408] }],
    schedule: [
      { round: 1, side: 'enemies', unitId: 'e', skillId: 21408 },
      { round: 2, side: 'enemies', unitId: 'e', skillId: 21408 }
    ],
    maxRounds: 2
  });
  const naruto = r.finalState.allies.find(u => u.id === 'naruto');
  assert.equal(naruto.alive, true);
  assert.ok(naruto.statuses.berserk);
  assert.ok(naruto.statuses.immuneNinjutsu);
  assert.equal(r.finalState.enemies[0].power, 1);
  assert.ok(r.events.some(e => e.kind === 'trigger.start' && e.skillId === 21410 && e.unitId === 'naruto'));
  const r2 = r.events.filter(e => e.kind === 'skill.action.result' && e.side === 'enemies' && e.round === 2)[0];
  assert.equal(r2.outcome, 'blocked');
  assert.ok(r.events.some(e => e.kind === 'effect.blocked_immunity'));

  // Tsunade 10106/15106 must not be treated as Naruto.
  const { sim: sim2 } = make({ script: zeros(100) });
  const rt = sim2.run({
    allies: [
      { id: 'sasuke', power: 100, isCommemSusanooSasuke: true, skills: [] },
      { id: 10106, power: 1000, skills: [21410] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [21408] }],
    schedule: [{ round: 1, side: 'enemies', unitId: 'e', skillId: 21408 }],
    maxRounds: 1
  });
  assert.equal(rt.finalState.enemies[0].power, 1000);
  assert.equal(rt.finalState.allies.find(u => u.id === 10106).statuses.berserk, undefined);
});

test('SIM-11 multiple simultaneous effects: type41 buffs allies and seals enemies', () => {
  const { sim } = make({ script: zeros(100) });
  const r = sim.run({
    allies: [{ id: 'a', power: 500, skills: [21409] }, { id: 'b', power: 500, skills: [] }],
    enemies: [{ id: 'e', power: 3000, skills: [id(0)] }],
    schedule: [
      { round: 1, side: 'allies', unitId: 'a', skillId: 21409 },
      { round: 1, side: 'enemies', unitId: 'e', skillId: id(0) }
    ],
    maxRounds: 1
  });
  assert.equal(r.finalState.allies[0].power, 1150); // 500 + 500*130%
  assert.equal(r.finalState.allies[1].power, 1150);
  assert.ok(r.finalState.enemies[0].statuses.seal);
  const enemyResult = r.events.find(e => e.kind === 'skill.action.result' && e.side === 'enemies');
  assert.equal(enemyResult.outcome, 'blocked');
});

test('SIM-12 next-turn debt applies at start of next round only once and clears', () => {
  const { sim } = make({ script: zeros(50) });
  const r = sim.run({
    allies: [{ id: 'a', power: 1000, skills: [21031] }],
    enemies: [{ id: 'e', power: 10000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: 21031 }],
    maxRounds: 3
  });
  const debt = r.events.filter(e => e.kind === 'unit.next_turn_debt');
  assert.equal(debt.length, 1);
  assert.equal(debt[0].round, 2);
  assert.equal(debt[0].before, 1600);
  assert.equal(debt[0].after, 960);
  assert.equal(r.finalState.allies[0].power, 960);
  assert.equal(r.finalState.allies[0].nextTurnDebtPct, null);
});

test('SIM-13 buff expiration snapshots and historical log stay immutable', () => {
  const { sim, log } = make({ script: zeros(100) });
  const before = log.events.length;
  const r = sim.run({
    allies: [{ id: 'a', power: 1000, skills: [id(38)] }],
    enemies: [{ id: 'e', power: 1000, skills: [id(0)] }],
    schedule: [
      { round: 1, side: 'allies', unitId: 'a', skillId: 21408 },
      { round: 2, side: 'allies', unitId: 'a', skillId: 21408 }
    ],
    maxRounds: 3
  });
  const events = log.events.slice(before);
  const firstAction = events.find(e => e.kind === 'skill.experimental.action' && e.status === 'seal');
  assert.ok(firstAction);
  const snapshot = structuredClone(firstAction);
  // Force later ticks/actions in another run; the old event object must not change.
  make({ script: zeros(100) }).sim.run({
    allies: [{ id: 'a', power: 1000, skills: [id(38)] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    maxRounds: 2
  });
  assert.deepEqual(firstAction, snapshot);
  assert.ok(events.some(e => e.kind === 'buff.tick' && e.before.duration === 2 && e.after.duration === 1));
  assert.ok(events.some(e => e.kind === 'buff.expire'));
  assert.ok(r.finalState.enemies.length === 1);
});

test('SIM-14 zero BP is normalized to dead and damage keeps power/alive in sync', () => {
  const { sim } = make({ script: zeros(100) });
  const r = sim.run({
    allies: [
      { id: 'zero', power: 0, alive: true, skills: [] },
      { id: 'a', power: 2000, skills: [21408] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: 21408 }],
    maxRounds: 1
  });
  const zero = r.finalState.allies.find(u => u.id === 'zero');
  assert.equal(zero.power, 0);
  assert.equal(zero.alive, false);
  const enemy = r.finalState.enemies[0];
  assert.equal(enemy.power, 0);
  assert.equal(enemy.alive, false);
  assert.ok(r.events.some(e => e.kind === 'unit.death' && e.targetUnitId === 'e'));
  assert.equal(r.outcome, 'allies_win');
});

test('SIM-15 victory and after-battle triggers run once each with explicit outcomes', () => {
  const { sim } = make({ script: zeros(200) });
  const r = sim.run({
    allies: [{ id: 'a', power: 2000, skills: [21408, 21017, 21333] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: 21408 }],
    maxRounds: 1
  });
  assert.equal(r.outcome, 'allies_win');
  // 2000 + 25% of initial 2000 (victory) + 33% of 1000 damage dealt (after battle) = 2830
  assert.equal(r.finalState.allies[0].power, 2830);
  const triggers = r.events.filter(e => e.kind === 'trigger.start');
  assert.deepEqual(triggers.map(t => [t.phase, t.skillId]), [['on_victory', 21017], ['after_battle', 21333]]);
  assert.ok(r.events.filter(e => e.kind === 'skill.action.result' && [21017, 21333].includes(e.skillId)).every(e => e.outcome === 'applied'));
});

test('SIM-16 copy skill lifecycle: copy is stored then consumed by next action', () => {
  const { sim } = make({ script: zeros(100) });
  const enemySkill = id(0);
  const r = sim.run({
    allies: [{ id: 'a', power: 1000, skills: [id(15), id(0)] }],
    enemies: [{ id: 'e', power: 1000, skills: [enemySkill] }],
    schedule: [
      { round: 1, side: 'enemies', unitId: 'e', skillId: enemySkill },
      { round: 2, side: 'allies', unitId: 'a', skillId: id(0) }
    ],
    maxRounds: 2
  });
  assert.ok(r.events.some(e => e.kind === 'trigger.start' && e.skillId === id(15) && e.phase === 'passive'));
  assert.ok(r.events.some(e => e.kind === 'copied_skill.use' && e.skillId === enemySkill && e.unitId === 'a'));
  assert.equal(r.finalState.allies[0].statuses.copiedNinjutsu, undefined);
  assert.ok(r.finalState.allies[0].power > 1000);
});

test('SIM-17 counter consumes one hostile effect and immunity blocks hostile effects', () => {
  const { sim } = make({ script: zeros(100) });
  const r = sim.run({
    allies: [{ id: 'a', power: 1000, statuses: { counter: { duration: null } } }],
    enemies: [{ id: 'e', power: 2000, skills: [id(7)] }],
    schedule: [
      { round: 1, side: 'enemies', unitId: 'e', skillId: id(7) },
      { round: 2, side: 'enemies', unitId: 'e', skillId: id(7) }
    ],
    maxRounds: 2
  });
  const results = r.events.filter(e => e.kind === 'skill.action.result' && e.side === 'enemies');
  assert.equal(results[0].outcome, 'blocked');
  assert.equal(results[1].outcome, 'applied');
  assert.equal(r.finalState.allies[0].statuses.counter, undefined);
  assert.ok(r.finalState.allies[0].power < 1000);
  assert.ok(r.events.some(e => e.kind === 'effect.countered'));

  const { sim: simImmune } = make({ script: zeros(100) });
  const ri = simImmune.run({
    allies: [{ id: 'a', power: 1000, statuses: { immuneNinjutsu: { duration: null } } }],
    enemies: [{ id: 'e', power: 2000, skills: [21408] }],
    schedule: [{ round: 1, side: 'enemies', unitId: 'e', skillId: 21408 }],
    maxRounds: 1
  });
  assert.equal(ri.finalState.allies[0].power, 1000);
  assert.equal(ri.events.find(e => e.kind === 'skill.action.result' && e.side === 'enemies').outcome, 'blocked');
  assert.ok(ri.events.some(e => e.kind === 'effect.blocked_immunity'));
});

test('SIM-18 reaction triggers do not recurse or duplicate and unsupported skills stay isolated', () => {
  const { sim, rng } = make({ script: zeros(100) });
  const r = sim.run({
    allies: [{ id: 'a', power: 1000, skills: [id(16), id(0)] }],
    enemies: [{ id: 'e', power: 1000, skills: [id(16), id(0)] }],
    schedule: [{ round: 1, side: 'enemies', unitId: 'e', skillId: id(0) }],
    maxRounds: 1
  });
  const triggers = r.events.filter(e => e.kind === 'trigger.start');
  assert.equal(triggers.length, 1);
  assert.equal(triggers[0].skillId, id(16));
  assert.equal(triggers[0].unitId, 'a');
  assert.equal(r.triggerLog.filter(t => t.duplicate).length, 0);

  const nonDirect = skills.find(s => !s.inDirectCollection && s.type === 0);
  const { sim: sim2, rng: rng2 } = make({ script: zeros(10) });
  const r2 = sim2.run({
    allies: [{ id: 'a', power: 1000, skills: [nonDirect.id] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: nonDirect.id }],
    maxRounds: 1
  });
  const res = r2.events.find(e => e.kind === 'skill.action.result');
  assert.equal(res.outcome, 'unsupported');
  assert.equal(r2.finalState.allies[0].power, 1000);
  assert.equal(rng2.log.length, 0);
});
