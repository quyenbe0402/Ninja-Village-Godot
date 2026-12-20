import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createEngine, BattleSimulator, loadDatabase, MAX_ROUNDS, MAX_TRIGGER_DEPTH_LIMIT } from '../engine/index.mjs';
import { buildMultiTurnScenario, runScenario, hasCrossRoundEvidence, zeros } from '../scripts/phase02_1_scenarios.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const { db, paramMap } = loadDatabase();
const direct = Object.values(db.skills).filter(s => s.inDirectCollection).sort((a, b) => a.id - b.id);
const firstId = t => direct.filter(s => s.type === t)[0].id;
const T0 = firstId(0), T5 = firstId(5), T15 = firstId(15), T16 = firstId(16), T19 = firstId(19);
const T20 = firstId(20), T30 = firstId(30), T31 = firstId(31), T34 = firstId(34), T38 = firstId(38);
const T41 = firstId(41), T42 = firstId(42);
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const make = ({ mode = 'EXPERIMENTAL', seed = 1, script = null, type13Model = 'B' } = {}) => {
  const x = createEngine({ db, paramMap, mode, seed, script, type13Model });
  return { ...x, sim: new BattleSimulator(x.engine) };
};

test('HARD-01 explicit instance IDs are pre-reserved across both teams; implicit IDs never collide', () => {
  const { sim } = make({ script: zeros(100) });
  const r = sim.run({
    allies: [
      { id: 'x', power: 1000, skills: [T0] },
      { heroId: 'y', instanceId: 'x', power: 1000, skills: [T0] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'x', skillId: T0 }],
    maxRounds: 1
  });
  const ids = r.finalState.allies.map(u => u.instanceId).sort();
  assert.deepEqual(ids, ['x', 'x#2']);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(r.finalState.allies.find(u => u.instanceId === 'x').heroId, 'y');
  assert.equal(r.finalState.allies.find(u => u.instanceId === 'x#2').heroId, 'x');
  // Schedule referenced the pre-reserved explicit participant only.
  const results = r.events.filter(e => e.kind === 'skill.action.result');
  assert.equal(results.length, 1);
  assert.equal(results[0].unitId, 'x');

  // Explicit ally id is reserved before an implicit enemy id would use the same text.
  const { sim: sim2 } = make({ script: zeros(100) });
  const r2 = sim2.run({
    allies: [{ id: 'z', power: 1000, skills: [] }],
    enemies: [{ heroId: 'z', instanceId: 'z', power: 1000, skills: [] }],
    maxRounds: 1
  });
  const allIds = [...r2.finalState.allies, ...r2.finalState.enemies].map(u => u.instanceId);
  assert.deepEqual(allIds.sort(), ['z', 'z#2']);
  assert.equal(new Set(allIds).size, allIds.length);
  assert.equal(r2.finalState.enemies[0].instanceId, 'z');
  assert.equal(r2.finalState.allies[0].instanceId, 'z#2');
});

test('HARD-02 duplicate scheduled actions are rejected before execution; intentional extra actions are explicit', () => {
  const { sim, log, rng } = make({ script: zeros(200) });
  const base = () => ({
    allies: [{ id: 'a', power: 1000, skills: [T0] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: T0 }],
    maxRounds: 1
  });
  const reject = (mutate, pattern) => {
    const scenario = base();
    mutate(scenario);
    const snapshot = structuredClone(scenario);
    const logBefore = log.events.length;
    const rngBefore = rng.log.length;
    assert.throws(() => sim.run(scenario), pattern);
    assert.equal(log.events.length, logBefore);
    assert.equal(rng.log.length, rngBefore);
    assert.deepEqual(scenario, snapshot);
  };
  reject(s => s.schedule.push({ ...s.schedule[0] }), /duplicate scheduled action/);
  reject(s => { s.schedule[0].side = 'enemy'; }, /invalid schedule side/);
  reject(s => { s.schedule[0].side = 'foes'; }, /invalid schedule side/);
  reject(s => { s.schedule[0].unitId = 'ghost'; }, /invalid schedule reference/);
  reject(s => { s.schedule[0].round = 0; }, /round/);
  reject(s => { s.schedule[0].round = 2; }, /round/);
  reject(s => { s.schedule[0].skillId = 0; }, /skillId/);
  reject(s => s.schedule.push({ ...s.schedule[0], extraAction: true }), /extraActionReason/);
  reject(s => { for (let i = 0; i < 8; i++) s.schedule.push({ ...s.schedule[0], extraAction: true, extraActionReason: `extra ${i}` }); }, /extra actions/);

  // Deliberate extra actions are allowed when explicitly marked, and the log records the distinction.
  const ok = sim.run({
    allies: [{ id: 'a', power: 1000, skills: [T0] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [
      { round: 1, side: 'allies', unitId: 'a', skillId: T0 },
      { round: 1, side: 'allies', unitId: 'a', skillId: T0, extraAction: true, extraActionReason: 'intentional double action test' }
    ],
    maxRounds: 1
  });
  const results = ok.events.filter(e => e.kind === 'skill.action.result');
  assert.equal(results.length, 2);
  const attempts = ok.events.filter(e => e.kind === 'skill.action.attempted');
  assert.deepEqual(attempts.map(e => e.extraAction), [false, true]);
  assert.equal(attempts[1].extraActionReason, 'intentional double action test');
  assert.equal(ok.finalState.allies[0].power, 1000 + 300 + 390); // 30% of current BP twice
});

test('HARD-03 malformed numeric, identifier, state and round input is rejected before side effects', () => {
  const { sim, log, rng } = make({ script: zeros(50) });
  const base = () => ({
    allies: [{ id: 'a', instanceId: 'a1', power: 1000, skills: [T0] }],
    enemies: [{ id: 'e', instanceId: 'e1', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a1', skillId: T0 }],
    maxRounds: 1
  });
  const cases = [
    ['negative power', s => { s.allies[0].power = -1; }, /power/],
    ['dead unit with positive power', s => { s.allies[0].alive = false; }, /dead unit/],
    ['non-finite power', s => { s.allies[0].power = Infinity; }, /power/],
    ['NaN power', s => { s.allies[0].power = NaN; }, /power/],
    ['zero maxRounds', s => { s.maxRounds = 0; }, /maxRounds/],
    ['fractional maxRounds', s => { s.maxRounds = 1.5; }, /maxRounds/],
    ['excessive maxRounds', s => { s.maxRounds = MAX_ROUNDS + 1; }, /maxRounds/],
    ['allies is not an array', s => { s.allies = {}; }, /allies must be an array/],
    ['empty identifier', s => { s.allies[0].instanceId = '   '; }, /empty identifier/],
    ['duplicate explicit id across teams', s => { s.enemies[0].instanceId = 'a1'; }, /ambiguous duplicate instanceId/],
    ['statuses is not an object', s => { s.allies[0].statuses = []; }, /statuses/],
    ['nextTurnDebtPct out of range', s => { s.allies[0].nextTurnDebtPct = 150; }, /nextTurnDebtPct/]
  ];
  for (const [name, mutate, pattern] of cases) {
    const scenario = base();
    mutate(scenario);
    const snapshot = structuredClone(scenario);
    const logBefore = log.events.length;
    const rngBefore = rng.log.length;
    assert.throws(() => sim.run(scenario), pattern, name);
    assert.equal(log.events.length, logBefore, `${name} changed the log`);
    assert.equal(rng.log.length, rngBefore, `${name} consumed RNG`);
    assert.deepEqual(scenario, snapshot, `${name} mutated the input`);
  }
  // Constructor limits are finite too.
  assert.throws(() => new BattleSimulator(make().engine, { maxRounds: 0 }), /maxRounds/);
  assert.throws(() => new BattleSimulator(make().engine, { maxRounds: 1.5 }), /maxRounds/);
  assert.throws(() => new BattleSimulator(make().engine, { maxTriggerDepth: MAX_TRIGGER_DEPTH_LIMIT + 1 }), /maxTriggerDepth/);
  // STRICT mode also rejects malformed input before it writes an unsupported event.
  const strict = make({ mode: 'STRICT' });
  assert.throws(() => strict.sim.run({ ...base(), maxRounds: 0 }), /maxRounds/);
  assert.equal(strict.log.events.length, 0);
  assert.equal(strict.rng.log.length, 0);
});

// Synthetic event helper for negative cross-round tests. Status events omit round on purpose,
// matching the real engine; the round is borrowed from the event stream.
const withSeq = events => events.map((e, i) => ({ ...e, seq: i + 1 }));
const fake = (events, { rounds = 3, allies = [], enemies = [] } = {}) => ({
  events: withSeq(events),
  rounds: Array.from({ length: rounds }, (_, i) => ({ round: i + 1, outcomeAfterRound: null })),
  finalState: { allies, enemies }
});
const skill = (id, type) => ({ id, type });

test('HARD-04 cross-round audit rejects same-round, wrong-target, wrong-source and out-of-order evidence', () => {
  const id = 21003;
  // Type 5: deferred debt must land in a later round on the same unit and source.
  const debtApply = { kind: 'skill.experimental.action', round: 1, skillId: id, target: 'a', status: 'nextTurnDebtPct', skipped: false };
  const debt = (round, target = 'a', source = id) => ({ kind: 'unit.next_turn_debt', round, target, sourceSkillId: source, applied: true });
  assert.equal(hasCrossRoundEvidence(skill(id, 5), fake([debtApply, debt(2)]), {}), true);
  assert.equal(hasCrossRoundEvidence(skill(id, 5), fake([debtApply, debt(1)]), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 5), fake([debtApply, debt(2, 'b')]), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 5), fake([debtApply, debt(2, 'a', 999)]), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 5), fake([debt(2), debtApply]), {}), false);

  // Type 34: silence application and blocked activation in the same round do not count.
  const silenceApply = { kind: 'buff.apply', status: 'silence', sourceSkillId: id, unit: 'e', after: { sourceSkillId: id } };
  const blocked = (round, unit = 'e') => ({ kind: 'skill.action.result', round, side: 'enemies', unitId: unit, blockedBy: 'silence', skillId: 21099 });
  assert.equal(hasCrossRoundEvidence(skill(id, 34), fake([
    { kind: 'round.start', round: 1 }, silenceApply, { kind: 'round.start', round: 2 }, blocked(2)
  ]), {}), true);
  assert.equal(hasCrossRoundEvidence(skill(id, 34), fake([
    { kind: 'round.start', round: 1 }, silenceApply, blocked(1)
  ]), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 34), fake([
    { kind: 'round.start', round: 1 }, silenceApply, { kind: 'round.start', round: 2 }, blocked(2, 'other')
  ]), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 34), fake([
    { kind: 'round.start', round: 1 }, { ...silenceApply, sourceSkillId: 999 }, { kind: 'round.start', round: 2 }, blocked(2)
  ]), {}), false);

  // Type 16: negation must be consumed by the later blocked attempt and attributed to this skill.
  const negateApply = { kind: 'buff.apply', status: 'ninjutsuNegated', sourceSkillId: id, unit: 'e', after: { sourceSkillId: id } };
  const consumed = { kind: 'buff.remove', status: 'ninjutsuNegated', unit: 'e', reason: 'negated_skill_consumed', before: { sourceSkillId: id } };
  const negatedResult = { kind: 'skill.action.result', round: 2, side: 'enemies', unitId: 'e', blockedBy: 'ninjutsuNegated', skillId: 21099 };
  assert.equal(hasCrossRoundEvidence(skill(id, 16), fake([
    { kind: 'round.start', round: 1 }, negateApply, { kind: 'round.start', round: 2 }, consumed, negatedResult
  ]), {}), true);
  assert.equal(hasCrossRoundEvidence(skill(id, 16), fake([
    { kind: 'round.start', round: 1 }, negateApply, consumed, { ...negatedResult, round: 1 }
  ]), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 16), fake([
    { kind: 'round.start', round: 1 }, negateApply, { kind: 'round.start', round: 2 }, negatedResult
  ]), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 16), fake([
    { kind: 'round.start', round: 1 }, { ...negateApply, sourceSkillId: 999 }, consumed, negatedResult
  ]), {}), false);

  // Type 31: poison-blocked revival must be a later round and leave poison on the same unit.
  const poisonApply = { kind: 'buff.apply', status: 'poison', sourceSkillId: id, unit: 'e', after: { sourceSkillId: id, count: 1 } };
  const poisonSkip = { kind: 'skill.experimental.action_skip', round: 2, target: 'e', skillId: 21006, reason: 'poisoned unit cannot be revived' };
  const poisonedFinal = [{ instanceId: 'e', alive: false, power: 0, statuses: { poison: { count: 1 } } }];
  assert.equal(hasCrossRoundEvidence(skill(id, 31), fake([
    { kind: 'round.start', round: 1 }, poisonApply, { kind: 'round.start', round: 2 }, poisonSkip
  ], { enemies: poisonedFinal }), {}), true);
  assert.equal(hasCrossRoundEvidence(skill(id, 31), fake([
    { kind: 'round.start', round: 1 }, poisonApply, { ...poisonSkip, round: 1 }
  ], { enemies: poisonedFinal }), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 31), fake([
    { kind: 'round.start', round: 1 }, poisonApply, { kind: 'round.start', round: 2 }, { ...poisonSkip, target: 'other' }
  ], { enemies: poisonedFinal }), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 31), fake([
    { kind: 'round.start', round: 1 }, poisonApply, { kind: 'round.start', round: 2 }, poisonSkip
  ], { enemies: [] }), {}), false);

  // Type 42: immunity must be applied before a later-round hostile block on the same unit.
  const berserk = { kind: 'buff.apply', status: 'berserk', sourceSkillId: id, unit: 'n', after: { sourceSkillId: id } };
  const immune = { kind: 'buff.apply', status: 'immuneNinjutsu', sourceSkillId: id, unit: 'n', after: { sourceSkillId: id } };
  const immuneBlock = (round, target = 'n') => ({ kind: 'effect.blocked_immunity', round, target, skillId: 21099 });
  assert.equal(hasCrossRoundEvidence(skill(id, 42), fake([
    { kind: 'round.start', round: 1 }, berserk, immune, { kind: 'round.start', round: 2 }, immuneBlock(2)
  ]), {}), true);
  assert.equal(hasCrossRoundEvidence(skill(id, 42), fake([
    { kind: 'round.start', round: 1 }, berserk, immune, immuneBlock(1)
  ]), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 42), fake([
    { kind: 'round.start', round: 1 }, berserk, immune, { kind: 'round.start', round: 2 }, immuneBlock(2, 'other')
  ]), {}), false);

  // Type 15: copied skill use must be later, attributed and remove the copied status first.
  const copyApply = { kind: 'buff.apply', status: 'copiedNinjutsu', sourceSkillId: id, unit: 'a', after: { sourceSkillId: id, skillId: 21099 } };
  const copyRemove = { kind: 'buff.remove', status: 'copiedNinjutsu', unit: 'a', reason: 'copied_skill_used', before: { sourceSkillId: id } };
  const copyUse = (round, source = id) => ({ kind: 'copied_skill.use', round, unitId: 'a', skillId: 21099, sourceSkillId: source });
  assert.equal(hasCrossRoundEvidence(skill(id, 15), fake([
    { kind: 'round.start', round: 1 }, copyApply, { kind: 'round.start', round: 2 }, copyRemove, copyUse(2)
  ]), {}), true);
  assert.equal(hasCrossRoundEvidence(skill(id, 15), fake([
    { kind: 'round.start', round: 1 }, copyApply, copyRemove, copyUse(1)
  ]), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 15), fake([
    { kind: 'round.start', round: 1 }, copyApply, { kind: 'round.start', round: 2 }, copyUse(2)
  ]), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 15), fake([
    { kind: 'round.start', round: 1 }, copyApply, { kind: 'round.start', round: 2 }, copyRemove, copyUse(2, 999)
  ]), {}), false);

  // Type 19/20: revived state must survive a later round and be asserted in final state.
  const reviveApply = { kind: 'skill.experimental.action', round: 1, skillId: id, target: 'd', op: 'revivePct', skipped: false, aliveAfter: true, after: 500 };
  const revive = { kind: 'unit.revive', round: 1, targetInstanceId: 'd', skillId: id };
  const revivedFinal = [{ instanceId: 'd', alive: true, power: 500, statuses: {} }];
  assert.equal(hasCrossRoundEvidence(skill(id, 19), fake([
    { kind: 'round.start', round: 1 }, reviveApply, revive, { kind: 'round.start', round: 2 }
  ], { allies: revivedFinal, rounds: 2 }), {}), true);
  assert.equal(hasCrossRoundEvidence(skill(id, 19), fake([
    { kind: 'round.start', round: 1 }, reviveApply, revive
  ], { allies: revivedFinal, rounds: 1 }), {}), false);
  assert.equal(hasCrossRoundEvidence(skill(id, 19), fake([
    { kind: 'round.start', round: 1 }, reviveApply, revive, { kind: 'round.start', round: 2 }
  ], { allies: [{ ...revivedFinal[0], alive: false, power: 0 }], rounds: 2 }), {}), false);
});

test('HARD-04B cross-round evidence remains true for real multi-turn scenarios of each evidence type', () => {
  for (const t of [5, 15, 16, 19, 20, 30, 31, 34, 38, 41, 42]) {
    const s = direct.filter(x => x.type === t)[0];
    const scenario = buildMultiTurnScenario(s);
    const { result } = runScenario({ db, paramMap, skill: s, scenario, script: zeros(1200) });
    assert.equal(hasCrossRoundEvidence(s, result, scenario), true, `type ${t} skill ${s.id}`);
  }
});

test('HARD-05 stress report covers the Phase 02.2 hardening categories with no failed seeds', () => {
  const t = readJson('STRESS_TEST_RESULTS.json');
  const f = readJson('FAILED_SEEDS.json');
  assert.equal(t.schema.startsWith('skill-effect-recovery-02.2/'), true);
  assert.ok(t.count >= 10000);
  assert.equal(t.results.passed, t.count);
  assert.equal(t.results.failed, 0);
  assert.equal(t.results.duplicateActionViolations, 0);
  assert.equal(t.results.invalidInputViolations, 0);
  assert.equal(t.results.uniquenessViolations, 0);
  assert.deepEqual(t.failedSeeds, []);
  assert.equal(t.seedRange.to - t.seedRange.from + 1, t.count);
  const required = ['sameTeamDuplicate', 'crossTeamDuplicate', 'mixedImplicitExplicit', 'crossTeamIdPreReservation', 'intentionalExtraActionScenarios', 'largerFormations', 'sameEngineReuse', 'invalidInputScenarios'];
  for (const key of required) assert.ok(t.categories[key] > 0, key);
  assert.ok(t.categories.invalidInputScenarios >= t.count * 4);
  assert.ok(t.invalidInputsRejected >= t.count * 4);
  assert.ok(Object.keys(t.invalidInputNames).length >= 20);
  assert.ok(t.invariants.some(x => /instanceId/.test(x)));
  assert.ok(t.invariants.some(x => /malformed/.test(x)));
  assert.ok(t.invariants.some(x => /same engine/.test(x)));
  assert.equal(f.schema.startsWith('skill-effect-recovery-02.2/'), true);
  assert.equal(f.failedCount, 0);
  assert.deepEqual(f.failedSeeds, []);
});
