import test from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, createBattleSimulator, createBattleSimulatorFromRecord, BattleSimulator, SequentialBattleSimulator, loadDatabase, COMBAT_MODELS } from '../engine/index.mjs';

const { db, paramMap } = loadDatabase();
const zeros = (n = 400) => Array(n).fill(0);
const SKILL = { dmg: 21000, reviveOne: 21006, reviveAll: 21165, death: 21203, teamAllies: 21409, killPre: 21408 };

function run(scenario, { mode = 'EXPERIMENTAL', seed = 1, script = null, maxConfrontations = 100, maxRevivesPerUnit = 1, combatModel = COMBAT_MODELS.SEQUENTIAL_BP_V2, combatModelVersion = undefined } = {}) {
  const { engine, rng, log } = createEngine({ db, paramMap, mode, seed, script });
  const sim = createBattleSimulator(engine, { combatModel, combatModelVersion, maxConfrontations, maxRevivesPerUnit });
  return { sim, rng, log, result: sim.run(scenario) };
}

test('SEQ-01 model selection preserves LEGACY and exposes SEQUENTIAL explicitly', () => {
  const { engine } = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed: 1 });
  const legacy = createBattleSimulator(engine);
  assert.ok(legacy instanceof BattleSimulator);
  assert.equal(legacy.constructor, BattleSimulator);
  const seq = createBattleSimulator(engine, { combatModel: 'SEQUENTIAL_BP_V1' });
  assert.ok(seq instanceof SequentialBattleSimulator);
  assert.equal(seq.combatModel, 'SEQUENTIAL_BP_V1');
  assert.equal(seq.combatModelVersion, '1');
  const seqV2 = createBattleSimulator(engine, { combatModel: 'SEQUENTIAL_BP_V2' });
  assert.ok(seqV2 instanceof SequentialBattleSimulator);
  assert.equal(seqV2.combatModel, 'SEQUENTIAL_BP_V2');
  assert.equal(seqV2.combatModelVersion, '2');
  assert.throws(() => createBattleSimulator(engine, { combatModel: 'BAD' }), /unknown combatModel/);
  const legacyResult = new BattleSimulator(engine).run({
    allies: [{ instanceId: 'a1', power: 1000, skills: [] }],
    enemies: [{ instanceId: 'e1', power: 800, skills: [] }],
    maxRounds: 3,
  });
  assert.equal(legacyResult.outcome, 'max_rounds');
  assert.equal(legacyResult.combatModel, undefined);
});

test('SEQ-02 STRICT refuses sequential models without RNG or mutation', () => {
  for (const combatModel of ['SEQUENTIAL_BP_V1', 'SEQUENTIAL_BP_V2']) {
    const { result, rng } = run({
      allies: [{ instanceId: 'a1', power: 1000, skills: [SKILL.dmg] }],
      enemies: [{ instanceId: 'e1', power: 500, skills: [] }],
    }, { mode: 'STRICT', combatModel });
    assert.equal(result.status, 'UNSUPPORTED');
    assert.equal(result.outcome, 'unsupported');
    assert.equal(rng.log.length, 0);
    assert.equal(result.combatModel, combatModel);
  }
});

test('SEQ-03 CASE 1: A=[1500], B=[1000] -> A survives with 500 BP', () => {
  const { result } = run({
    allies: [{ instanceId: 'a1', power: 1500, skills: [] }],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [] }],
  });
  assert.equal(result.outcome, 'allies_win');
  assert.equal(result.finalState.allies[0].power, 500);
  assert.equal(result.finalState.enemies[0].power, 0);
  assert.equal(result.summary.collisions, 1);
  const c = result.events.find(e => e.kind === 'bp.collision');
  assert.deepEqual([c.attackerBefore, c.defenderBefore, c.damage, c.attackerAfter, c.defenderAfter], [1500, 1000, 1000, 500, 0]);
});

test('SEQ-04 CASE 2: ordered confrontation and carry-over', () => {
  const { result } = run({
    allies: [{ instanceId: 'a1', power: 1500, skills: [] }, { instanceId: 'a2', power: 900, skills: [] }],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [] }, { instanceId: 'e2', power: 800, skills: [] }],
  });
  const contacts = result.events.filter(e => e.kind === 'bp.collision').map(e => [e.attackerBefore, e.defenderBefore, e.attackerAfter, e.defenderAfter]);
  assert.deepEqual(contacts, [[1500, 1000, 500, 0], [500, 800, 0, 300], [900, 300, 600, 0]]);
  assert.equal(result.outcome, 'allies_win');
  assert.equal(result.finalState.allies[0].alive, false);
  assert.equal(result.finalState.allies[1].power, 600);
  assert.equal(result.finalState.allies[1].alive, true);
  assert.equal(result.finalState.enemies[1].alive, false);
  // Invariant: remaining BP difference equals initial BP difference (no skills/revival).
  const initialDiff = (1500 + 900) - (1000 + 800);
  const finalA = result.finalState.allies.filter(u => u.alive).reduce((s, u) => s + u.power, 0);
  const finalB = result.finalState.enemies.filter(u => u.alive).reduce((s, u) => s + u.power, 0);
  assert.equal(finalA - finalB, initialDiff);
});

test('SEQ-05 CASE 3: equal BP tie policy eliminates both', () => {
  const { result } = run({
    allies: [{ instanceId: 'a1', power: 1000, skills: [] }],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [] }],
  });
  assert.equal(result.outcome, 'draw');
  assert.equal(result.finalState.allies[0].alive, false);
  assert.equal(result.finalState.enemies[0].alive, false);
  assert.equal(result.finalState.allies[0].power, 0);
  assert.equal(result.finalState.enemies[0].power, 0);
  const c = result.events.find(e => e.kind === 'bp.collision');
  assert.equal(c.bothEliminated, true);
  assert.equal(c.equalBp, true);
});

test('SEQ-06 CASE 4: duplicate heroes keep unique stable instance IDs', () => {
  const { result } = run({
    allies: [
      { instanceId: 'a1', heroId: '10100', rootId: '10100', power: 500, skills: [] },
      { instanceId: 'a2', heroId: '10100', rootId: '10100', power: 400, skills: [] },
    ],
    enemies: [{ instanceId: 'e1', heroId: '10100', rootId: '10100', power: 600, skills: [] }],
  });
  const ids = result.finalState.allies.concat(result.finalState.enemies).map(u => u.instanceId);
  assert.deepEqual(ids, ['a1', 'a2', 'e1']);
  const winner = result.finalState.allies.find(u => u.alive);
  assert.equal(winner.instanceId, 'a2');
  assert.equal(winner.power, 300);
  const replaced = result.events.find(e => e.kind === 'unit.replaced');
  assert.deepEqual([replaced.side, replaced.eliminated, replaced.replacement], ['allies', 'a1', 'a2']);
});

test('SEQ-07 CASE 5: pre-contact skill eliminates enemy before collision', () => {
  const { result } = run({
    allies: [{ instanceId: 'a1', power: 2000, skills: [SKILL.killPre] }],
    enemies: [{ instanceId: 'e1', power: 500, skills: [] }],
  }, { script: zeros() });
  assert.equal(result.outcome, 'allies_win');
  assert.equal(result.summary.collisions, 0);
  assert.equal(result.events.some(e => e.kind === 'bp.collision'), false);
  const death = result.events.find(e => e.kind === 'unit.death');
  assert.equal(death.cause, 'power_zero');
  assert.equal(death.targetInstanceId, 'e1');
  const resultEv = result.events.find(e => e.kind === 'skill.action.result' && e.outcome === 'applied');
  assert.equal(resultEv.skillId, SKILL.killPre);
});

test('SEQ-08 CASE 6: active ninja revives after collision', () => {
  const { result } = run({
    allies: [
      { instanceId: 'a1', power: 1000, skills: [] },
      { instanceId: 'a2', power: 900, skills: [SKILL.reviveOne] },
    ],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [] }],
  }, { script: zeros(), maxRevivesPerUnit: 1 });
  assert.equal(result.outcome, 'allies_win');
  assert.equal(result.summary.collisions, 1);
  assert.equal(result.summary.revivalEvents, 1);
  const revive = result.events.find(e => e.kind === 'unit.revive');
  assert.equal(revive.targetInstanceId, 'a1');
  assert.equal(revive.power, 1200);
  assert.equal(result.finalState.allies[0].alive, true);
  assert.equal(result.finalState.allies[0].power, 1200);
  // revive processing ran before final winner: no premature win before the revive event.
  const reviveSeq = revive.seq;
  const end = result.events.find(e => e.kind === 'battle.end');
  assert.ok(reviveSeq < end.seq);
});

test('SEQ-09 CASE 7: explicit team skill affects a reserve unit', () => {
  const { result } = run({
    allies: [
      { instanceId: 'a1', power: 500, skills: [SKILL.teamAllies] },
      { instanceId: 'a2', power: 100, skills: [] },
    ],
    enemies: [{ instanceId: 'e1', power: 800, skills: [] }],
  }, { script: zeros() });
  // a2 is a reserve and does not collide; it only changes because the explicit team skill affects all allies.
  const colliding = result.events.find(e => e.kind === 'bp.collision');
  assert.equal(colliding.attackerInstanceId, 'a1');
  assert.equal(colliding.defenderInstanceId, 'e1');
  const a2 = result.finalState.allies[1];
  assert.equal(a2.instanceId, 'a2');
  assert.equal(a2.power, 230);
  assert.equal(a2.alive, true);
  assert.equal(result.events.some(e => e.kind === 'active_pair' && e.allies === 'a2'), false);
});

test('SEQ-10 CASE 8: skill-less Genin cards fight ordinary BP collision', () => {
  const { result } = run({
    allies: [{ instanceId: 'a1', heroId: '10171', power: 300, skills: [] }],
    enemies: [{ instanceId: 'e1', heroId: '10171', power: 200, skills: [] }],
  });
  assert.equal(result.outcome, 'allies_win');
  assert.equal(result.summary.collisions, 1);
  assert.equal(result.events.some(e => e.kind === 'skill.action.attempted'), false);
  assert.equal(result.finalState.allies[0].power, 100);
  assert.equal(result.finalState.enemies[0].power, 0);
});

test('SEQ-11 tie with both teams having reserves continues with next units', () => {
  const { result } = run({
    allies: [{ instanceId: 'a1', power: 1000, skills: [] }, { instanceId: 'a2', power: 500, skills: [] }],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [] }, { instanceId: 'e2', power: 700, skills: [] }],
  });
  assert.equal(result.outcome, 'enemies_win');
  assert.equal(result.summary.collisions, 2);
  assert.equal(result.finalState.enemies[1].power, 200);
  const replacements = result.events.filter(e => e.kind === 'unit.replaced');
  assert.deepEqual(replacements.map(e => [e.side, e.eliminated, e.replacement]), [['allies', 'a1', 'a2'], ['enemies', 'e1', 'e2'], ['allies', 'a2', null]]);
});

test('SEQ-12 tie with only one team having reserves, and with neither', () => {
  const one = run({
    allies: [{ instanceId: 'a1', power: 1000, skills: [] }, { instanceId: 'a2', power: 500, skills: [] }],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [] }],
  }).result;
  assert.equal(one.outcome, 'allies_win');
  assert.equal(one.summary.collisions, 1);
  assert.equal(one.finalState.allies[1].power, 500);

  const neither = run({
    allies: [{ instanceId: 'a1', power: 1000, skills: [] }],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [] }],
  }).result;
  assert.equal(neither.outcome, 'draw');
});

test('SEQ-13 one unit revives and both units revive before winner determination', () => {
  const one = run({
    allies: [{ instanceId: 'a1', power: 1000, skills: [] }, { instanceId: 'a2', power: 900, skills: [SKILL.reviveOne] }],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [] }],
  }, { script: zeros() }).result;
  assert.equal(one.outcome, 'allies_win');
  assert.equal(one.summary.revivalEvents, 1);

  const both = run({
    allies: [{ instanceId: 'a1', power: 1000, skills: [] }, { instanceId: 'a2', power: 900, skills: [SKILL.reviveOne] }],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [] }, { instanceId: 'e2', power: 800, skills: [SKILL.reviveOne] }],
  }, { script: zeros() }).result;
  assert.equal(both.summary.revivalEvents, 2);
  const firstRoundRevives = both.events.filter(e => e.kind === 'unit.revive' && e.round === 1);
  assert.equal(firstRoundRevives.length, 2);
  assert.equal(firstRoundRevives.some(e => e.targetInstanceId === 'a1'), true);
  assert.equal(firstRoundRevives.some(e => e.targetInstanceId === 'e1'), true);
  assert.ok(['allies_win', 'enemies_win', 'draw'].includes(both.outcome));
  assert.notEqual(both.outcome, 'safety_limit');
});

test('SEQ-14 poison prevents revival', () => {
  const { result } = run({
    allies: [
      { instanceId: 'a1', power: 1000, skills: [], statuses: { poison: { sourceSkillId: 21336, count: 1 } } },
      { instanceId: 'a2', power: 900, skills: [SKILL.reviveOne] },
    ],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [] }],
  }, { script: zeros() });
  assert.equal(result.summary.revivalEvents, 0);
  assert.equal(result.finalState.allies[0].alive, false);
  assert.equal(result.finalState.allies[0].power, 0);
  const skip = result.events.find(e => e.kind === 'skill.experimental.action_skip' && e.reason === 'poisoned unit cannot be revived');
  assert.ok(skip);
  assert.equal(result.outcome, 'allies_win');
});

test('SEQ-15 death skill eliminates the surviving opponent after collision', () => {
  const { result } = run({
    allies: [{ instanceId: 'a1', power: 1000, skills: [] }],
    enemies: [{ instanceId: 'e1', power: 500, skills: [SKILL.death] }],
  }, { script: zeros() });
  const c = result.events.find(e => e.kind === 'bp.collision');
  assert.deepEqual([c.attackerAfter, c.defenderAfter], [500, 0]);
  const deathSkill = result.events.find(e => e.kind === 'skill.action.result' && e.phase === 'on_death' && e.skillId === SKILL.death);
  assert.ok(deathSkill);
  assert.equal(result.finalState.allies[0].alive, false);
  assert.equal(result.finalState.allies[0].power, 0);
  assert.equal(result.outcome, 'draw');
});

test('SEQ-16 deferred effects eliminate an active unit before collision', () => {
  const { result } = run({
    allies: [
      { instanceId: 'a1', power: 100, skills: [SKILL.dmg], nextTurnDebtPct: 100 },
      { instanceId: 'a2', power: 500, skills: [] },
    ],
    enemies: [{ instanceId: 'e1', power: 600, skills: [] }],
  }, { script: zeros() });
  const debt = result.events.find(e => e.kind === 'unit.next_turn_debt' && e.instanceId === 'a1');
  assert.equal(debt.applied, true);
  assert.equal(debt.after, 0);
  const c = result.events.find(e => e.kind === 'bp.collision');
  assert.equal(c.attackerInstanceId, 'a2');
  assert.equal(result.summary.collisions, 1);
  assert.equal(result.outcome, 'enemies_win');
  assert.equal(result.finalState.enemies[0].power, 100);

  // Last living unit eliminated by deferred effect: no collision and no ordinary action after termination.
  const ended = run({
    allies: [{ instanceId: 'a1', power: 100, skills: [], nextTurnDebtPct: 100 }],
    enemies: [{ instanceId: 'e1', power: 600, skills: [SKILL.dmg] }],
  }, { script: zeros() }).result;
  assert.equal(ended.outcome, 'enemies_win');
  assert.equal(ended.summary.collisions, 0);
  assert.equal(ended.events.some(e => e.kind === 'skill.action.attempted'), false);
});

test('SEQ-17 safety limit reports explicit outcome without forcing a winner', () => {
  const scenario = {
    allies: [{ instanceId: 'a1', power: 1000, skills: [] }, { instanceId: 'a2', power: 900, skills: [SKILL.reviveOne] }],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [] }, { instanceId: 'e2', power: 800, skills: [SKILL.reviveOne] }],
    maxConfrontations: 2,
    maxRevivesPerUnit: 5,
  };
  const { result } = run(scenario, { script: zeros(200) });
  assert.equal(result.outcome, 'safety_limit');
  assert.equal(result.summary.safetyLimitReached, true);
  assert.equal(result.summary.confrontationsPlayed, 2);
  const limit = result.events.find(e => e.kind === 'battle.safety_limit');
  assert.ok(limit);
  const end = result.events.find(e => e.kind === 'battle.end');
  assert.equal(end.outcome, 'safety_limit');
  assert.equal(end.winnerSide, null);
});

test('SEQ-18 revival cap prevents infinite revival loops', () => {
  const { result } = run({
    allies: [{ instanceId: 'a1', power: 1000, skills: [] }, { instanceId: 'a2', power: 900, skills: [SKILL.reviveOne] }],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [] }, { instanceId: 'e2', power: 800, skills: [SKILL.reviveOne] }],
    maxConfrontations: 30,
    maxRevivesPerUnit: 1,
  }, { script: zeros(400) });
  assert.notEqual(result.outcome, 'safety_limit');
  assert.ok(result.summary.revivalEvents <= 2);
  assert.ok(result.summary.confrontationsPlayed < 30);
});

test('SEQ-19 reserve units do not take ordinary reactions or collisions', () => {
  // Enemy reserve carries a reaction skill (type 16) but must not act until it reaches the front.
  const reactionId = Object.values(db.skills).find(s => s.inDirectCollection && s.type === 16).id;
  const { result } = run({
    allies: [{ instanceId: 'a1', power: 1000, skills: [SKILL.dmg] }],
    enemies: [
      { instanceId: 'e1', power: 900, skills: [] },
      { instanceId: 'e2', power: 800, skills: [reactionId] },
    ],
  }, { script: zeros() });
  const reactionActionsRound1 = result.events.filter(e => e.kind === 'skill.action.attempted' && e.side === 'enemies' && e.round === 1);
  assert.equal(reactionActionsRound1.length, 0);
  assert.ok(result.events.some(e => e.kind === 'trigger.reserve_skipped'));
  // e2 only becomes active after e1 is eliminated, in a later confrontation.
  const firstCollision = result.events.find(e => e.kind === 'bp.collision');
  assert.equal(firstCollision.defenderInstanceId, 'e1');
});

test('SEQ-21 G19: SEQUENTIAL_BP_V2 randomizes pre-contact side order; V1 keeps fixed allies-first', () => {
  // Mirrored 1v1 with type 1 (self BP += y% of enemy current BP). Script layout for V2:
  // draws 1-2 are XORed to pick side order (0 = allies first, 1 = enemies first);
  // draws 3-4 are skill rolls. V1 makes no side-order draw, so allies always act first.
  const scenario = {
    allies: [{ instanceId: 'a1', power: 1000, skills: [21013] }],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [21013] }],
  };
  const v2AlliesFirst = run(scenario, { script: [0, 0, 0, 0] }).result;
  assert.equal(v2AlliesFirst.combatModel, 'SEQUENTIAL_BP_V2');
  assert.equal(v2AlliesFirst.combatModelVersion, '2');
  assert.equal(v2AlliesFirst.outcome, 'enemies_win');
  assert.equal(v2AlliesFirst.events.find(e => e.kind === 'skill.action.attempted').side, 'allies');
  const v2EnemiesFirst = run(scenario, { script: [0, 1, 0, 0] }).result;
  assert.equal(v2EnemiesFirst.outcome, 'allies_win');
  assert.equal(v2EnemiesFirst.events.find(e => e.kind === 'skill.action.attempted').side, 'enemies');
  const v1 = run(scenario, { combatModel: 'SEQUENTIAL_BP_V1', script: [0, 0, 0, 0] }).result;
  assert.equal(v1.combatModel, 'SEQUENTIAL_BP_V1');
  assert.equal(v1.combatModelVersion, '1');
  assert.equal(v1.outcome, 'enemies_win');
  assert.equal(v1.events.find(e => e.kind === 'skill.action.attempted').side, 'allies');
  // With the real seeded RNG V1 stays fixed allies-first; V2 splits both orders.
  let v1Allies = 0, v1Enemies = 0, v2Allies = 0, v2Enemies = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const oldR = run(scenario, { seed, combatModel: 'SEQUENTIAL_BP_V1' }).result;
    const newR = run(scenario, { seed, combatModel: 'SEQUENTIAL_BP_V2' }).result;
    const oldFirst = oldR.events.find(e => e.kind === 'skill.action.attempted');
    const newFirst = newR.events.find(e => e.kind === 'skill.action.attempted');
    if (oldFirst && oldFirst.side === 'allies') v1Allies++; else v1Enemies++;
    if (newFirst && newFirst.side === 'allies') v2Allies++; else v2Enemies++;
  }
  assert.equal(v1Allies, 100);
  assert.equal(v1Enemies, 0);
  assert.ok(v2Allies > 0 && v2Enemies > 0, `alliesFirst=${v2Allies}, enemiesFirst=${v2Enemies}`);
  assert.ok(Math.abs(v2Allies - v2Enemies) <= 10, `alliesFirst=${v2Allies}, enemiesFirst=${v2Enemies}`);
});

// Outcomes measured on the pre-G19 engine (commit 4395fbc) for the mirrored type-1
// scenario below, seeds 1..100. A=allies_win, E=enemies_win, D=draw.
const V1_REPLAY_OUTCOMES = 'AAAAAAAEEEEAAAAAAAEEEEAAAAAAAAEEEAAAAAAAAEEEAAAAAAAAEEEAAAAAAAAEEEAAAAAAAAEEEAAAAAAAAEEEAAAAAAAAEEEA';
const V2_REPLAY_OUTCOMES = 'DADDEDDDEEEEEAAADEDDADDADDDDDDADDADAAAAAAEEDDDEDDEDDADDADDEDDEDEEEEEAADEDDADDADDEDDDEDDADDAAAAAAEDDD';

test('SEQ-22 historical replay: saved version field selects old V1 or new V2 rules', () => {
  const scenario = {
    allies: [{ instanceId: 'a1', power: 1000, skills: [21013] }],
    enemies: [{ instanceId: 'e1', power: 1000, skills: [21013] }],
  };
  const oldRecord = {
    schema: 'ninja-village/phase03/replay-record/v1', seed: 1,
    combatModel: 'SEQUENTIAL_BP_V1', combatModelVersion: '1', outcome: 'enemies_win', scenario,
  };
  const newRecord = {
    schema: 'ninja-village/phase03/replay-record/v1', seed: 1,
    combatModel: 'SEQUENTIAL_BP_V2', combatModelVersion: '2', outcome: 'draw', scenario,
  };
  const replay = (record, seed) => {
    const { engine } = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed });
    return createBattleSimulatorFromRecord(engine, record).run(record.scenario);
  };
  const firstOld = replay(oldRecord, 1);
  assert.equal(firstOld.combatModel, 'SEQUENTIAL_BP_V1');
  assert.equal(firstOld.combatModelVersion, '1');
  const firstNew = replay(newRecord, 1);
  assert.equal(firstNew.combatModel, 'SEQUENTIAL_BP_V2');
  assert.equal(firstNew.combatModelVersion, '2');
  let oldOutcomes = '', newOutcomes = '';
  for (let seed = 1; seed <= 100; seed++) {
    const o = replay(oldRecord, seed).outcome;
    const n = replay(newRecord, seed).outcome;
    oldOutcomes += o === 'allies_win' ? 'A' : o === 'enemies_win' ? 'E' : 'D';
    newOutcomes += n === 'allies_win' ? 'A' : n === 'enemies_win' ? 'E' : 'D';
  }
  assert.equal(oldOutcomes, V1_REPLAY_OUTCOMES);
  assert.equal(newOutcomes, V2_REPLAY_OUTCOMES);
  const count = (s, c) => [...s].filter(x => x === c).length;
  assert.deepEqual([count(oldOutcomes, 'A'), count(oldOutcomes, 'E')], [71, 29]);
  assert.deepEqual([count(newOutcomes, 'A'), count(newOutcomes, 'E'), count(newOutcomes, 'D')], [27, 22, 51]);
});

test('SEQ-23 one-sided pre-contact battles consume no extra RNG draws and keep V1 outcomes', () => {
  const scenarios = [
    { allies: [{ instanceId: 'a1', power: 1000, skills: [21013] }], enemies: [{ instanceId: 'e1', power: 900, skills: [] }] },
    { allies: [{ instanceId: 'a1', power: 1000, skills: [] }], enemies: [{ instanceId: 'e1', power: 900, skills: [21013] }] },
    { allies: [{ instanceId: 'a1', power: 1000, skills: [] }], enemies: [{ instanceId: 'e1', power: 900, skills: [] }] },
  ];
  for (const scenario of scenarios) {
    for (let seed = 1; seed <= 30; seed++) {
      const oldR = run(scenario, { seed, combatModel: 'SEQUENTIAL_BP_V1' }).result;
      const newR = run(scenario, { seed, combatModel: 'SEQUENTIAL_BP_V2' }).result;
      assert.equal(newR.outcome, oldR.outcome, `seed ${seed}`);
      assert.deepEqual(newR.rngLog, oldR.rngLog, `seed ${seed}`);
    }
  }
});

test('SEQ-20 invalid scenarios are rejected before RNG or log mutation', () => {
  const bad = [
    { allies: [], enemies: [{ instanceId: 'e1', power: 1, skills: [] }] },
    { allies: [{ instanceId: 'a1', power: -1, skills: [] }], enemies: [{ instanceId: 'e1', power: 1, skills: [] }] },
    { allies: [{ instanceId: 'a1', power: 1, skills: [] }], enemies: [{ instanceId: 'e1', power: 1, skills: [] }], schedule: [] },
    { allies: [{ instanceId: 'a1', power: 1, skills: [] }], enemies: [{ instanceId: 'a1', power: 1, skills: [] }] },
    { allies: [{ instanceId: 'a1', power: 1, skills: [] }], enemies: [{ instanceId: 'e1', power: 1, skills: [] }], maxConfrontations: 0 },
  ];
  for (const scenario of bad) {
    const { engine, rng, log } = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed: 5 });
    const r = createBattleSimulator(engine, { combatModel: 'SEQUENTIAL_BP_V2' }).run(scenario);
    assert.equal(r.status, 'INVALID_SCENARIO');
    assert.equal(rng.log.length, 0);
    assert.equal(log.events.length, 0);
  }
});
