// Generate representative battle logs and structured before/after comparisons for SKILL_EFFECT_RECOVERY_02.
import fs from 'node:fs';
import path from 'node:path';
import { createEngine, BattleSimulator, loadDatabase } from '../engine/index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const { db, paramMap } = loadDatabase();
const zeros = n => Array(n).fill(0);

function runScenario(name, note, scenario, { mode = 'EXPERIMENTAL', seed = 7, script = zeros(200), type13Model = 'B' } = {}) {
  const { engine, rng, log } = createEngine({ db, paramMap, mode, seed, script, type13Model });
  const sim = new BattleSimulator(engine);
  const result = sim.run(structuredClone(scenario));
  return {
    name, note, mode, seed, type13Model,
    scenario,
    result: {
      status: result.status, outcome: result.outcome, mutated: result.mutated ?? true,
      summary: result.summary ?? null, finalState: result.finalState ?? null,
      triggers: result.triggerLog ?? null, rngLog: result.rngLog ?? rng.log, events: result.events ?? log.events
    }
  };
}

const examples = [];
examples.push(runScenario(
  'type42_naruto_sasuke_death',
  'Enemy kills marked commemorative Sasuke. Marked Naruto type 42 triggers: berserk + immuneNinjutsu, enemy BP set to 1. Next enemy hostile seal is blocked by immunity.',
  {
    allies: [
      { id: 'sasuke', power: 100, isCommemSusanooSasuke: true, skills: [] },
      { id: 'naruto', power: 1000, isNaruto: true, skills: [21410, 21003] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [21408] }],
    schedule: [
      { round: 1, side: 'enemies', unitId: 'e', skillId: 21408 },
      { round: 2, side: 'enemies', unitId: 'e', skillId: 21408 }
    ],
    maxRounds: 2
  }
));

examples.push(runScenario(
  'poison_stacks_blocks_revival',
  'Enemy applies poison twice then kills ally A. Ally B tries type 20 revival. Poison count remains 2 and revival is skipped.',
  {
    allies: [
      { id: 'a', power: 100, skills: [] },
      { id: 'b', power: 1000, skills: [21006] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [21336, 21408] }],
    schedule: [
      { round: 1, side: 'enemies', unitId: 'e', skillId: 21336 },
      { round: 1, side: 'enemies', unitId: 'e', skillId: 21336 },
      { round: 1, side: 'enemies', unitId: 'e', skillId: 21408 },
      { round: 2, side: 'allies', unitId: 'b', skillId: 21006 }
    ],
    maxRounds: 2
  }
));

examples.push(runScenario(
  'silence_blocks_then_expires',
  'Type 34 silence blocks enemy type 0 in rounds 1 and 2. At the end of round 2 the two-tick duration expires; round 3 enemy action applies.',
  {
    allies: [{ id: 'a', power: 1000, skills: [21229] }],
    enemies: [{ id: 'e', power: 1000, skills: [21003] }],
    schedule: [
      { round: 1, side: 'allies', unitId: 'a', skillId: 21229 },
      { round: 1, side: 'enemies', unitId: 'e', skillId: 21003 },
      { round: 2, side: 'enemies', unitId: 'e', skillId: 21003 },
      { round: 3, side: 'enemies', unitId: 'e', skillId: 21003 }
    ],
    maxRounds: 3
  }
));

examples.push(runScenario(
  'victory_and_after_battle',
  'Ally kills enemy with 21408. on_victory type 21 adds 25% of initial BP, then after_battle type 32 adds 33% of damage dealt.',
  {
    allies: [{ id: 'a', power: 2000, skills: [21408, 21017, 21333] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: 21408 }],
    maxRounds: 1
  }
));

examples.push(runScenario(
  'next_turn_debt',
  'Type 5 21031 adds 60% current BP and stores 40 next-turn debt. At start of round 2, 40% of current BP is subtracted once and debt clears.',
  {
    allies: [{ id: 'a', power: 1000, skills: [21031] }],
    enemies: [{ id: 'e', power: 10000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: 21031 }],
    maxRounds: 3
  }
));
const enemyAct = runScenario(
  'enemy_ninjutsu_reaction_copy',
  'Enemy uses type 0. Ally type 15 copies it; round 2 ally uses the copied skill and consumes copiedNinjutsu.',
  {
    allies: [{ id: 'a', power: 1000, skills: [21034, 21003] }],
    enemies: [{ id: 'e', power: 1000, skills: [21003] }],
    schedule: [
      { round: 1, side: 'enemies', unitId: 'e', skillId: 21003 },
      { round: 2, side: 'allies', unitId: 'a', skillId: 21003 }
    ],
    maxRounds: 2
  }
);
// Use explicit seed for both models so the example is reproducible.
examples.push(enemyAct);
examples.push(runScenario(
  'type13_21004_model_A',
  'Isolated MODEL A (enemy reduction uses y=15). Opponent exists only as a labelled experiment.',
  {
    allies: [{ id: 'a', power: 1000, skills: [21004] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: 21004 }],
    maxRounds: 1
  },
  { type13Model: 'A' }
));
examples.push(runScenario(
  'type13_21004_model_B_default',
  'Default MODEL B (enemy reduction uses z=0).',
  {
    allies: [{ id: 'a', power: 1000, skills: [21004] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: 21004 }],
    maxRounds: 1
  },
  { type13Model: 'B' }
));
examples.push(runScenario(
  'strict_simulation_rejected',
  'STRICT mode returns UNSUPPORTED and does not mutate the input scenario or consume RNG.',
  {
    allies: [{ id: 'a', power: 1000, skills: [21003] }],
    enemies: [{ id: 'e', power: 1000, skills: [21003] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: 21003 }],
    maxRounds: 1
  },
  { mode: 'STRICT', script: null }
));

const beforeAfter = {
  schema: 'skill-effect-recovery-02/before-after-comparisons/v1',
  generatedAt: new Date().toISOString(),
  patchComparison: [
    { testGroup: 'Original skill tests (Phase 01 copy)', before: '28/28 PASS (work/original_28.txt)', after: '28/28 PASS in combined 66 tests' },
    { testGroup: 'GPT review tests before patch', before: '2/16 PASS, 14 FAIL (work/review01_before.txt)', after: '16/16 PASS (work/review01_after.txt)' },
    { testGroup: 'Combined engine tests after patch + Phase 02 additions', before: '28 original + 2/16 review = 30/44 PASS', after: '66/66 PASS (44 existing + 18 multi-turn + 4 type13)' },
    { testGroup: 'STRICT scan all 6,477 records', before: 'Phase 01 boundary had 1,737 non-direct IDs entering EXPERIMENTAL branch (per REVIEW.md)', after: '6,477/6,477 UNSUPPORTED with 0 mutation and 0 RNG consumption' },
    { testGroup: 'Non-direct IDs in EXPERIMENTAL', before: '1,737 non-direct IDs could enter experimental path (REVIEW.md)', after: '5,979/5,979 rejected before RNG/state mutation, including forged object input' },
    { testGroup: 'Naruto target identification', before: 'Tsunade 10106/15106 could be used as Naruto fallback (R04/R05)', after: 'Only isNaruto === true is accepted; Tsunade tests are skipped safely' },
    { testGroup: 'Historical log integrity', before: 'Poison stack count and buff duration log values could mutate retroactively (R06/R07)', after: 'structuredClone snapshots; regression R06/R07 and SIM-13 pass' },
    { testGroup: 'Vietnamese type 38 percent display', before: 'One percent sign missing in VN template (R10)', after: 'Both percent signs retained; raw template kept' },
    { testGroup: 'RNG bound validation', before: 'Scripted draw could bypass 32-bit upper-bound validation (R16)', after: 'Scripted and normal draw validate 1..2^32; R16 passes' },
    { testGroup: 'Phase 03.1 regression', before: 'Historical archived run: 42 core + 4 app + 273 hardening = 319/319 PASS', after: 'Re-run in current workspace: 42/42 core, 4/4 app, 273/273 hardening = 319/319 PASS' }
  ],
  battleStateBeforeAfter: examples.map(ex => ({
    name: ex.name, mode: ex.mode, outcome: ex.result.outcome,
    initial: ex.result.finalState ? {
      allies: (ex.scenario.allies || []).map(u => ({ id: u.id, power: u.power, alive: u.alive ?? (u.power > 0) })),
      enemies: (ex.scenario.enemies || []).map(u => ({ id: u.id, power: u.power, alive: u.alive ?? (u.power > 0) }))
    } : null,
    final: ex.result.finalState ? {
      allies: ex.result.finalState.allies.map(u => ({ id: u.id, power: u.power, alive: u.alive, statuses: u.statuses })),
      enemies: ex.result.finalState.enemies.map(u => ({ id: u.id, power: u.power, alive: u.alive, statuses: u.statuses }))
    } : null,
    keyEvents: ex.result.events.filter(e => ['trigger.start', 'skill.action.result', 'skill.experimental.action', 'effect.blocked_immunity', 'effect.countered', 'unit.death', 'unit.revive', 'unit.next_turn_debt', 'buff.expire', 'battle.sim.unsupported'].includes(e.kind)).map(e => ({ seq: e.seq, round: e.round, kind: e.kind, skillId: e.skillId ?? null, target: e.target ?? e.targetUnitId ?? null, op: e.op ?? null, before: e.before, after: e.after, outcome: e.outcome ?? null, reason: e.reason ?? null, blockedBy: e.blockedBy ?? null, status: e.status ?? null }))
  }))
};

fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'reports', 'sample_battle_logs.json'), JSON.stringify(examples, null, 2) + '\n');
fs.writeFileSync(path.join(ROOT, 'reports', 'before_after_comparisons.json'), JSON.stringify(beforeAfter, null, 2) + '\n');
console.log(JSON.stringify(examples.map(e => ({ name: e.name, mode: e.mode, outcome: e.result.outcome, allied: e.result.finalState?.allies?.map(u => [u.id, u.power, u.alive, Object.keys(u.statuses || {})]), enemy: e.result.finalState?.enemies?.map(u => [u.id, u.power, u.alive, Object.keys(u.statuses || {})]), events: e.result.events.length })), null, 2));
