import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createEngine, BattleSimulator, loadDatabase } from '../engine/index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const { db, paramMap } = loadDatabase();
const direct = Object.values(db.skills).filter(s => s.inDirectCollection);
const firstId = t => direct.filter(s => s.type === t).sort((a, b) => a.id - b.id)[0].id;
const zeros = n => Array(n).fill(0);
const T0 = firstId(0), T7 = firstId(7), T15 = firstId(15), T16 = firstId(16), T20 = firstId(20);
const T30 = firstId(30), T38 = firstId(38), T42 = firstId(42), T5 = firstId(5), T34 = firstId(34);
const make = ({ mode = 'EXPERIMENTAL', seed = 1, script = null, type13Model = 'B' } = {}) => {
  const x = createEngine({ db, paramMap, mode, seed, script, type13Model });
  return { ...x, sim: new BattleSimulator(x.engine) };
};
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

test('ID-01 duplicate same-team ids act independently under automatic scheduling', () => {
  const { sim, rng } = make({ script: [0, 0] });
  const r = sim.run({
    allies: [
      { id: 'x', power: 1000, skills: [21031] },
      { id: 'x', power: 1000, skills: [21031] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    maxRounds: 1
  });
  assert.equal(r.finalState.allies.length, 2);
  assert.equal(r.finalState.allies[0].power, 1600); // one own +60% increase, not two
  assert.equal(r.finalState.allies[1].power, 1600);
  const results = r.events.filter(e => e.kind === 'skill.action.result' && e.skillId === 21031);
  assert.equal(results.length, 2);
  assert.deepEqual(results.map(e => e.unitId), ['x', 'x#2']);
  assert.equal(results.every(e => e.outcome === 'applied' && e.round === 1), true);
  assert.equal(rng.log.length, 2); // one successful chance draw per eligible action
  assert.equal(r.finalState.allies[0].instanceId, 'x');
  assert.equal(r.finalState.allies[1].instanceId, 'x#2');
  assert.equal(r.finalState.allies[0].heroId, 'x');
  assert.equal(r.finalState.allies[1].heroId, 'x');
  assert.equal(r.finalState.allies[0].side, 'allies');
  assert.equal(r.finalState.allies[0].rootId, 'x');
});

test('ID-02 duplicate ids on opposing teams and during revival stay independent', () => {
  // Opposing teams: same legacy id x, separate participants.
  const { sim } = make({ script: zeros(20) });
  const r = sim.run({
    allies: [{ id: 'x', power: 100, skills: [] }],
    enemies: [{ id: 'x', power: 1000, skills: [T38] }],
    schedule: [{ round: 1, side: 'enemies', unitId: 'x#2', skillId: T38 }],
    maxRounds: 1
  });
  assert.equal(r.finalState.allies[0].alive, false);
  assert.equal(r.finalState.enemies[0].alive, true);
  assert.equal(r.finalState.allies[0].instanceId, 'x');
  assert.equal(r.finalState.enemies[0].instanceId, 'x#2');
  const death = r.events.find(e => e.kind === 'unit.death');
  assert.equal(death.targetInstanceId, 'x');
  assert.equal(r.outcome, 'enemies_win');

  // Duplicate same-team ids with revival: healer x#2 revives dead participant x.
  const { sim: simRev } = make({ script: zeros(50) });
  const rr = simRev.run({
    allies: [
      { id: 'x', power: 0, initialPower: 500, alive: false, skills: [] },
      { id: 'x', power: 1000, skills: [T20] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    maxRounds: 1
  });
  const revived = rr.finalState.allies.find(u => u.instanceId === 'x');
  const healer = rr.finalState.allies.find(u => u.instanceId === 'x#2');
  assert.equal(revived.alive, true);
  assert.ok(revived.power > 0);
  assert.equal(healer.alive, true);
  assert.ok(rr.events.some(e => e.kind === 'unit.revive' && e.targetInstanceId === 'x'));
  assert.ok(rr.events.some(e => e.kind === 'skill.action.result' && e.unitId === 'x#2' && e.skillId === T20 && e.outcome === 'applied'));
});

test('ID-03 duplicate characters: different evolution stages and passive triggers stay separate', () => {
  // Same character lineage with different evolution-stage stats/skills.
  const { sim } = make({ script: zeros(50) });
  const r = sim.run({
    allies: [
      { id: 'hero', instanceId: 'heroA', heroId: 'hero', rootId: 'hero', power: 1000, skills: [T0] },
      { id: 'hero', instanceId: 'heroB', heroId: 'hero', rootId: 'hero', power: 2000, skills: [T0] }
    ],
    enemies: [{ id: 'e', power: 5000, skills: [] }],
    schedule: [
      { round: 1, side: 'allies', unitId: 'heroA', skillId: T0 },
      { round: 1, side: 'allies', unitId: 'heroB', skillId: T0 }
    ],
    maxRounds: 1
  });
  const a = r.finalState.allies.find(u => u.instanceId === 'heroA');
  const b = r.finalState.allies.find(u => u.instanceId === 'heroB');
  assert.equal(a.rootId, 'hero');
  assert.equal(b.rootId, 'hero');
  assert.notEqual(a.power, b.power);
  assert.ok(a.power > 1000 && b.power > 2000);

  // Two marked Narutos with the same legacy id both receive the type42 passive on marked Sasuke death.
  const { sim: simP } = make({ script: zeros(100) });
  const rp = simP.run({
    allies: [
      { id: 'sasuke', power: 100, isCommemSusanooSasuke: true, skills: [] },
      { id: 'naruto', power: 1000, isNaruto: true, skills: [T42] },
      { id: 'naruto', power: 1000, isNaruto: true, skills: [T42] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [T38] }],
    schedule: [{ round: 1, side: 'enemies', unitId: 'e', skillId: T38 }],
    maxRounds: 1
  });
  const triggers = rp.events.filter(e => e.kind === 'trigger.start' && e.skillId === T42);
  assert.deepEqual(triggers.map(t => t.unitId).sort(), ['naruto', 'naruto#2']);
  const narutos = rp.finalState.allies.filter(u => u.instanceId.startsWith('naruto'));
  assert.equal(narutos.length, 2);
  assert.equal(narutos.every(u => u.statuses.berserk && u.statuses.immuneNinjutsu), true);
  assert.equal(rp.finalState.enemies[0].power, 1);
});

test('ID-04 explicit duplicate instanceId and ambiguous schedule references are rejected', () => {
  const { sim } = make({ script: zeros(20) });
  assert.throws(() => sim.run({
    allies: [{ id: 'x', instanceId: 'same', power: 1000, skills: [T0] }, { id: 'y', instanceId: 'same', power: 1000, skills: [T0] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }]
  }), /ambiguous duplicate instanceId/);
  assert.throws(() => sim.run({
    allies: [{ id: 'x', instanceId: 'same', power: 1000, skills: [T0] }],
    enemies: [{ id: 'x', instanceId: 'same', power: 1000, skills: [] }]
  }), /ambiguous duplicate instanceId/);
  assert.throws(() => sim.run({
    allies: [{ id: 'x', power: 1000, skills: [T0] }, { id: 'x', power: 1000, skills: [T0] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'x', skillId: T0 }],
    maxRounds: 1
  }), /ambiguous actor reference/);

  const { sim: sim2, rng } = make({ script: zeros(20) });
  const r = sim2.run({
    allies: [{ id: 'x', power: 1000, skills: [T0] }, { id: 'x', power: 1000, skills: [T0] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'x#2', skillId: T0 }],
    maxRounds: 1
  });
  assert.equal(r.events.filter(e => e.kind === 'skill.action.result').length, 1);
  assert.equal(r.events.find(e => e.kind === 'skill.action.result').unitId, 'x#2');
  assert.equal(r.finalState.allies.find(u => u.instanceId === 'x').power, 1000);
  assert.ok(r.finalState.allies.find(u => u.instanceId === 'x#2').power > 1000);
  assert.equal(rng.log.length, 1);
});

test('STATUS-01 copiedNinjutsu is preserved while sealed and consumed only when the copied skill executes', () => {
  const { sim, rng } = make({ script: zeros(50) });
  const r = sim.run({
    allies: [{
      id: 'a', power: 1000, skills: [T0],
      statuses: { copiedNinjutsu: { skillId: T0 }, seal: { sourceSkillId: T34, duration: 2 } }
    }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [
      { round: 1, side: 'allies', unitId: 'a', skillId: T0 },
      { round: 2, side: 'allies', unitId: 'a', skillId: T0 },
      { round: 3, side: 'allies', unitId: 'a', skillId: T0 }
    ],
    maxRounds: 3
  });
  const results = r.events.filter(e => e.kind === 'skill.action.result');
  assert.deepEqual(results.map(e => e.outcome), ['blocked', 'blocked', 'applied']);
  assert.equal(results[0].blockedBy, 'seal');
  assert.equal(results[0].copied, true);
  assert.equal(results[1].copied, true);
  const copyUse = r.events.filter(e => e.kind === 'copied_skill.use');
  assert.equal(copyUse.length, 1);
  assert.equal(copyUse[0].round, 3);
  assert.equal(copyUse[0].unitId, 'a');
  const copiedRemoves = r.events.filter(e => e.kind === 'buff.remove' && e.status === 'copiedNinjutsu');
  assert.equal(copiedRemoves.length, 1);
  assert.ok(copiedRemoves[0].seq > results[1].seq); // not consumed before the eligible third attempt
  assert.equal(r.finalState.allies[0].statuses.copiedNinjutsu, undefined);
  assert.equal(r.finalState.allies[0].power, 1000 + 300); // T0 adds 30% of own 1000 once

  // Direct engine call with seal + copied statuses must return blocked without consuming either.
  const ex = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', script: zeros(10) });
  const self = { id: 's', power: 1000, initialPower: 1000, alive: true, statuses: { seal: { sourceSkillId: T34, duration: 2 }, copiedNinjutsu: { skillId: T0 } } };
  const enemy = { id: 'e', power: 1000, initialPower: 1000, alive: true, statuses: {} };
  const before = structuredClone(self.statuses);
  const res = ex.engine.executeSkill(T0, { self, enemy, allies: [self], enemies: [enemy], phase: 'during_battle', round: 1 });
  assert.equal(res.outcome, 'blocked');
  assert.equal(ex.rng.log.length, 0);
  assert.deepEqual(self.statuses, before);
});

test('STATUS-02 unsupported skill 21174 never consumes ninjutsuNegated, RNG, or state', () => {
  const { sim, rng } = make({ script: zeros(20) });
  const r = sim.run({
    allies: [{ id: 'a', power: 1000, skills: [21174], statuses: { ninjutsuNegated: { sourceSkillId: T34, duration: 2 } } }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: 21174 }],
    maxRounds: 1
  });
  const res = r.events.find(e => e.kind === 'skill.action.result');
  assert.equal(res.outcome, 'unsupported');
  assert.equal(res.reason, 'outside direct collection');
  assert.equal(res.attempted, true);
  assert.equal(res.triggered, false);
  assert.equal(r.finalState.allies[0].statuses.ninjutsuNegated !== undefined, true);
  assert.equal(r.finalState.allies[0].power, 1000);
  assert.equal(rng.log.length, 0);
  assert.equal(r.events.some(e => e.kind === 'buff.remove' || e.kind === 'skill.experimental.roll' || e.kind === 'skill.experimental.action'), false);

  // Direct engine call also preserves statuses and RNG.
  const ex = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', script: zeros(10) });
  const self = { id: 's', power: 1000, initialPower: 1000, alive: true, statuses: { ninjutsuNegated: { sourceSkillId: T34, duration: 2 }, copiedNinjutsu: { skillId: T0 } } };
  const enemy = { id: 'e', power: 1000, initialPower: 1000, alive: true, statuses: {} };
  const before = structuredClone(self.statuses);
  const res2 = ex.engine.executeSkill(21174, { self, enemy, allies: [self], enemies: [enemy], phase: 'during_battle', round: 1 });
  assert.equal(res2.status, 'UNSUPPORTED');
  assert.equal(ex.rng.log.length, 0);
  assert.deepEqual(self.statuses, before);
});

test('STATUS-03 wrong phase is rejected before blocking status consumption', () => {
  const { sim, rng } = make({ script: zeros(20) });
  const r = sim.run({
    allies: [{ id: 'a', power: 100, skills: [T30], statuses: { ninjutsuNegated: { sourceSkillId: T34, duration: 2 } } }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: T30 }],
    maxRounds: 1
  });
  const res = r.events.find(e => e.kind === 'skill.action.result');
  assert.equal(res.outcome, 'skipped');
  assert.match(res.reason, /phase/);
  assert.equal(res.blockedBy, null);
  assert.equal(r.finalState.allies[0].statuses.ninjutsuNegated !== undefined, true);
  assert.equal(rng.log.length, 0);
  assert.equal(r.finalState.enemies[0].statuses.ninjutsuDisabled, undefined);
});

test('STATUS-04 copiedNinjutsu is preserved on roll failure and missing required target', () => {
  // Roll failure on copied type 7 skill.
  const { sim } = make({ script: [9999, 9999] });
  const r = sim.run({
    allies: [{ id: 'a', power: 1000, skills: [T0], statuses: { copiedNinjutsu: { skillId: T7 } } }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: T0 }],
    maxRounds: 1
  });
  const res = r.events.find(e => e.kind === 'skill.action.result');
  assert.equal(res.skillId, T7);
  assert.equal(res.copied, true);
  assert.equal(res.outcome, 'skipped');
  assert.ok(res.roll && res.roll.success === false);
  assert.equal(r.events.some(e => e.kind === 'copied_skill.use'), false);
  assert.equal(r.finalState.allies[0].statuses.copiedNinjutsu !== undefined, true);
  assert.equal(r.finalState.allies[0].power, 1000);

  // Missing required target (type 20 revival with no dead ally) skips before RNG and keeps copy.
  const { sim: sim2, rng: rng2 } = make({ script: zeros(20) });
  const r2 = sim2.run({
    allies: [{ id: 'a', power: 1000, skills: [T0], statuses: { copiedNinjutsu: { skillId: T20 } } }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: T0 }],
    maxRounds: 1
  });
  const res2 = r2.events.find(e => e.kind === 'skill.action.result');
  assert.equal(res2.skillId, T20);
  assert.equal(res2.outcome, 'skipped');
  assert.equal(res2.reason, 'missing target');
  assert.equal(rng2.log.length, 0);
  assert.equal(r2.events.some(e => e.kind === 'copied_skill.use'), false);
  assert.equal(r2.finalState.allies[0].statuses.copiedNinjutsu !== undefined, true);
});

test('STATUS-05 eligible blocked attempt consumes only ninjutsuNegated; later action executes', () => {
  const { sim, rng } = make({ script: zeros(50) });
  const r = sim.run({
    allies: [{ id: 'a', power: 1000, skills: [T0], statuses: { ninjutsuNegated: { sourceSkillId: T34, duration: 2 } } }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [
      { round: 1, side: 'allies', unitId: 'a', skillId: T0 },
      { round: 2, side: 'allies', unitId: 'a', skillId: T0 }
    ],
    maxRounds: 2
  });
  const results = r.events.filter(e => e.kind === 'skill.action.result');
  assert.deepEqual(results.map(e => e.outcome), ['blocked', 'applied']);
  assert.equal(results[0].blockedBy, 'ninjutsuNegated');
  assert.equal(results[1].blockedBy, null);
  assert.equal(r.finalState.allies[0].statuses.ninjutsuNegated, undefined);
  assert.equal(rng.log.length, 1); // only the eligible round-2 attempt drew RNG
  assert.equal(r.finalState.allies[0].power, 1000 + 300);
});

test('COVER-01 corrected multi-turn coverage is honest and excludes trigger-only and battle-ending exceptions', () => {
  const c = readJson('MULTI_TURN_COVERAGE_CORRECTED.json');
  const a = readJson('SKILL_498_AUDIT.json');
  const s = c.summary;
  assert.equal(s.totalDirectSkills, 498);
  assert.equal(s.singleTurnExecutionTested, 498);
  assert.equal(s.multiRoundsCompleted, 498);
  assert.equal(s.threeOrMoreRoundsCompleted, 466);
  assert.equal(s.multiTurnTested, 498);
  assert.equal(s.effectSuccessfullyApplied, 498);
  assert.equal(s.crossRoundInteractionVerified, 99);
  assert.deepEqual(s.effectBlocked, { applicable: 408, tested: 408, notApplicable: 90 });
  assert.deepEqual(s.effectExpired, { applicable: 36, tested: 36, notApplicable: 462 });
  assert.equal(s.originalGameplayIndependentlyVerified, 0);
  assert.equal(s.triggerStartAloneCountsAsApplication, false);

  assert.equal(c.skills.length, 498);
  for (const row of c.skills) {
    assert.equal(row.originalGameplayIndependentlyVerified, false);
    if (row.multiTurnTested) {
      assert.ok(row.roundsCompleted >= 2, `${row.skillId} tested must complete >=2 rounds`);
      assert.ok(Array.isArray(row.resultOutcomes) && row.resultOutcomes.length > 0, `${row.skillId} tested needs a result event`);
    }
    if (row.effectSuccessfullyApplied) assert.equal(row.resultOutcomes.includes('applied'), true);
    if (row.effectBlockedTested) assert.equal(row.effectBlockedApplicable, true);
    if (row.effectExpiredTested) assert.equal(row.effectExpiredApplicable, true);
  }

  const byId = new Map(a.skills.map(r => [r.skillId, r]));
  for (const r of a.skills) {
    assert.equal(r.coverage.originalGameplayIndependentlyVerified, false);
    if (r.multiTurnTestStatus.tested) {
      assert.equal(r.multiTurnTestStatus.sawResult, true);
      assert.ok(r.multiTurnTestStatus.roundsCompleted >= 2);
    }
    if (r.multiTurnTestStatus.sawTrigger && !r.multiTurnTestStatus.sawResult) {
      assert.equal(r.multiTurnTestStatus.tested, false);
      assert.equal(r.coverage.multiTurnApplied, false);
    }
  }
  // Battle-ending trigger skills complete 2 rounds and carry an explicit exception.
  for (const r of a.skills.filter(x => [21, 32].includes(x.skillType))) {
    assert.equal(r.multiTurnTestStatus.roundsCompleted, 2);
    assert.ok(r.multiTurnTestStatus.exceptions.some(e => e.type === 'battle_ending_trigger'));
    assert.equal(r.coverage.multiTurnApplied, true);
  }
  // Owner-death trigger skills complete 3 rounds with surviving dummy and explicit exception.
  for (const r of a.skills.filter(x => [10, 30].includes(x.skillType))) {
    assert.equal(r.multiTurnTestStatus.roundsCompleted, 3);
    assert.ok(r.multiTurnTestStatus.exceptions.some(e => e.type === 'owner_death_trigger'));
  }
  // Cross-round evidence is claimed only where an explicit later-round interaction exists.
  const crossTypes = new Set([5, 15, 16, 19, 20, 30, 31, 34, 38, 41, 42]);
  for (const r of a.skills) {
    assert.equal(r.coverage.crossRoundInteractionVerified, crossTypes.has(r.skillType), `skill ${r.skillId} type ${r.skillType}`);
  }
  assert.equal(a.coverageSummary.totals.multiTurnTested, 498);
  assert.equal(a.coverageSummary.totals.effectSimulated, 498);
  assert.equal(a.coverageSummary.totals.originalGameplayIndependentlyVerified, 0);
  assert.equal(byId.size, 498);
});

test('STRESS-01 deterministic stress report records at least 10,000 passed scenarios and no failed seeds', () => {
  const t = readJson('STRESS_TEST_RESULTS.json');
  const f = readJson('FAILED_SEEDS.json');
  assert.ok(t.count >= 10000);
  assert.equal(t.results.passed, t.count);
  assert.equal(t.results.failed, 0);
  assert.deepEqual(t.failedSeeds, []);
  assert.equal(t.seedRange.to - t.seedRange.from + 1, t.count);
  assert.ok(t.invariants.length >= 9);
  assert.equal(f.failedCount, 0);
  assert.deepEqual(f.failedSeeds, []);
});
