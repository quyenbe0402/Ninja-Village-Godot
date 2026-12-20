// Reproduces the Phase 02.2 reviewer defects against the hardened engine and writes evidence.
// Run: node scripts/phase02_2_reproduce.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createEngine, BattleSimulator, loadDatabase, MAX_ROUNDS } from '../engine/index.mjs';
import { hasCrossRoundEvidence, zeros } from './phase02_1_scenarios.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const { db, paramMap } = loadDatabase();
const direct = Object.values(db.skills).filter(s => s.inDirectCollection).sort((a, b) => a.id - b.id);
const T0 = direct.filter(s => s.type === 0)[0].id;
const T34 = direct.filter(s => s.type === 34)[0].id;
const make = () => {
  const x = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', script: zeros(200) });
  return { x, sim: new BattleSimulator(x.engine) };
};
const tryRun = (scenario) => {
  const { x, sim } = make();
  const logBefore = x.log.events.length;
  const rngBefore = x.rng.log.length;
  const snapshot = JSON.stringify(scenario);
  try {
    const result = sim.run(scenario);
    return {
      accepted: true,
      instanceIds: [...(result.finalState.allies || []), ...(result.finalState.enemies || [])].map(u => u.instanceId),
      events: result.events.filter(e => ['skill.action.result', 'action.skipped'].includes(e.kind)).map(e => ({ kind: e.kind, round: e.round, unitId: e.unitId, skillId: e.skillId, outcome: e.outcome ?? null, reason: e.reason ?? null })),
      logChanged: x.log.events.length !== logBefore,
      rngChanged: x.rng.log.length !== rngBefore,
      inputMutated: JSON.stringify(scenario) !== snapshot
    };
  } catch (e) {
    return {
      accepted: false,
      error: String(e.message ?? e),
      logChanged: x.log.events.length !== logBefore,
      rngChanged: x.rng.log.length !== rngBefore,
      inputMutated: JSON.stringify(scenario) !== snapshot
    };
  }
};

const reproductions = [];
{
  const scenario = {
    allies: [
      { id: 'x', power: 1000, skills: [T0] },
      { heroId: 'y', instanceId: 'x', power: 1000, skills: [T0] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    maxRounds: 1
  };
  reproductions.push({
    id: 'P0-INSTANCE-ID-COLLISION',
    reviewerScenario: scenario,
    beforeFix: 'both allies received instanceId "x"',
    afterFix: tryRun(scenario)
  });
}
{
  const base = {
    allies: [{ id: 'a', power: 1000, skills: [T0] }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    maxRounds: 1
  };
  reproductions.push({
    id: 'P0-DUPLICATE-SCHEDULE',
    reviewerScenario: { ...base, schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: T0 }, { round: 1, side: 'allies', unitId: 'a', skillId: T0 }] },
    beforeFix: 'both identical scheduled actions executed',
    afterFix: tryRun({ ...base, schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: T0 }, { round: 1, side: 'allies', unitId: 'a', skillId: T0 }] })
  });
  reproductions.push({
    id: 'P0-INTENTIONAL-EXTRA-ACTION',
    reviewerScenario: { ...base, schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: T0 }, { round: 1, side: 'allies', unitId: 'a', skillId: T0, extraAction: true, extraActionReason: 'explicit double action' }] },
    afterFix: tryRun({ ...base, schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: T0 }, { round: 1, side: 'allies', unitId: 'a', skillId: T0, extraAction: true, extraActionReason: 'explicit double action' }] })
  });
}
const invalidCases = [
  ['P1-NEGATIVE-POWER', { allies: [{ id: 'a', power: -5, skills: [T0] }], enemies: [{ id: 'e', power: 1000, skills: [] }] }],
  ['P1-DEAD-UNIT-POSITIVE-POWER', { allies: [{ id: 'a', power: 1000, alive: false, skills: [T0] }], enemies: [{ id: 'e', power: 1000, skills: [] }] }],
  ['P1-ZERO-MAX-ROUNDS', { allies: [{ id: 'a', power: 1000, skills: [T0] }], enemies: [{ id: 'e', power: 1000, skills: [] }], maxRounds: 0 }],
  ['P1-FRACTIONAL-MAX-ROUNDS', { allies: [{ id: 'a', power: 1000, skills: [T0] }], enemies: [{ id: 'e', power: 1000, skills: [] }], maxRounds: 1.5 }],
  ['P1-OVERSIZED-MAX-ROUNDS', { allies: [{ id: 'a', power: 1000, skills: [T0] }], enemies: [{ id: 'e', power: 1000, skills: [] }], maxRounds: MAX_ROUNDS + 1 }],
  ['P1-INVALID-SCHEDULE-SIDE', { allies: [{ id: 'a', power: 1000, skills: [T0] }], enemies: [{ id: 'e', power: 1000, skills: [] }], schedule: [{ round: 1, side: 'enemy', unitId: 'a', skillId: T0 }], maxRounds: 1 }]
];
for (const [id, scenario] of invalidCases) {
  reproductions.push({ id, reviewerScenario: scenario, beforeFix: 'accepted and executed', afterFix: tryRun(scenario) });
}

// Cross-round audit negative case: application and consequence in the same round.
const id = 21003;
const sameRound = hasCrossRoundEvidence({ id, type: 34 }, {
  events: [
    { seq: 1, kind: 'round.start', round: 1 },
    { seq: 2, kind: 'buff.apply', status: 'silence', sourceSkillId: id, unit: 'e', after: { sourceSkillId: id } },
    { seq: 3, kind: 'skill.action.result', round: 1, side: 'enemies', unitId: 'e', blockedBy: 'silence', skillId: 21099 }
  ],
  rounds: [{ round: 1 }],
  finalState: { allies: [], enemies: [] }
}, {});
const laterRound = hasCrossRoundEvidence({ id, type: 34 }, {
  events: [
    { seq: 1, kind: 'round.start', round: 1 },
    { seq: 2, kind: 'buff.apply', status: 'silence', sourceSkillId: id, unit: 'e', after: { sourceSkillId: id } },
    { seq: 3, kind: 'round.start', round: 2 },
    { seq: 4, kind: 'skill.action.result', round: 2, side: 'enemies', unitId: 'e', blockedBy: 'silence', skillId: 21099 }
  ],
  rounds: [{ round: 1 }, { round: 2 }],
  finalState: { allies: [], enemies: [] }
}, {});
reproductions.push({
  id: 'P1-CROSS-ROUND-AUDIT',
  beforeFix: 'hasCrossRoundEvidence returned true when application and consequence were in the same round',
  afterFix: { sameRoundEvidence: sameRound, laterRoundEvidence: laterRound }
});

fs.writeFileSync(path.join(ROOT, 'reports', 'PHASE_02_2_REPRODUCTIONS.json'), JSON.stringify({
  schema: 'skill-effect-recovery-02.2/reproductions/v1',
  generatedAt: new Date().toISOString(),
  evidencePolicy: 'EXPERIMENTAL_ONLY simulations; not recovered C 8.1 gameplay',
  reproductions
}, null, 2) + '\n');
console.log(JSON.stringify({ reproductions: reproductions.map(r => ({ id: r.id, accepted: r.afterFix.accepted, error: r.afterFix.error ?? null, sameRoundEvidence: r.afterFix.sameRoundEvidence ?? null, laterRoundEvidence: r.afterFix.laterRoundEvidence ?? null })) }, null, 2));
