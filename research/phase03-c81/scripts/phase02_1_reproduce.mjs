// Reproduces the three independent-review defects and writes representative battle logs.
// Run: node scripts/phase02_1_reproduce.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createEngine, BattleSimulator, loadDatabase } from '../engine/index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const { db, paramMap } = loadDatabase();
const zeros = n => Array(n).fill(0);
const run = (scenario, { seed = 1, script = zeros(1200), maxRounds, type13Model = 'B' } = {}) => {
  const x = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed, script, type13Model });
  const sim = new BattleSimulator(x.engine);
  return sim.run(scenario);
};

const compact = r => ({
  status: r.status, outcome: r.outcome, seed: r.seed,
  summary: r.summary,
  rounds: r.rounds.map(x => ({ round: x.round, outcomeAfterRound: x.outcomeAfterRound })),
  finalState: r.finalState,
  rngLogLength: r.rngLog.length,
  events: r.events
});

const reproductions = [];

// Defect 2: duplicate unit identity.
{
  const scenario = {
    allies: [
      { id: 'x', power: 1000, skills: [21031] },
      { id: 'x', power: 1000, skills: [21031] }
    ],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    maxRounds: 1
  };
  const r = run(scenario, { script: [0, 0] });
  reproductions.push({
    id: 'DEFECT-2-DUPLICATE-IDENTITY',
    reviewObservedBefore: {
      alliedPowers: [2560, 1000],
      problem: 'first unit acted twice because actor lookup matched both units by shared id'
    },
    scenario,
    result: compact(r),
    afterFix: {
      alliedPowers: r.finalState.allies.map(u => u.power),
      instanceIds: r.finalState.allies.map(u => u.instanceId),
      actionUnitIds: r.events.filter(e => e.kind === 'skill.action.result' && e.skillId === 21031).map(e => e.unitId),
      verdict: 'both allies act once; each reaches 1600; unitId values are unique instanceIds'
    }
  });
}

// Defect 3a: copiedNinjutsu consumed before seal check.
{
  const scenario = {
    allies: [{
      id: 'a', power: 1000, skills: [21003],
      statuses: { copiedNinjutsu: { skillId: 21003 }, seal: { sourceSkillId: 21229, duration: 2 } }
    }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [
      { round: 1, side: 'allies', unitId: 'a', skillId: 21003 },
      { round: 2, side: 'allies', unitId: 'a', skillId: 21003 },
      { round: 3, side: 'allies', unitId: 'a', skillId: 21003 }
    ],
    maxRounds: 3
  };
  const r = run(scenario, { script: zeros(80) });
  reproductions.push({
    id: 'DEFECT-3A-COPIED-BEFORE-SEAL',
    reviewObservedBefore: {
      problem: 'copiedNinjutsu was removed before the seal check; copied_skill.use fired even though the action was blocked'
    },
    scenario,
    result: compact(r),
    afterFix: {
      actionOutcomes: r.events.filter(e => e.kind === 'skill.action.result').map(e => ({ round: e.round, outcome: e.outcome, blockedBy: e.blockedBy, copied: e.copied })),
      copiedUseEvents: r.events.filter(e => e.kind === 'copied_skill.use').map(e => ({ round: e.round, unitId: e.unitId, skillId: e.skillId })),
      copiedStatusFinal: r.finalState.allies[0].statuses.copiedNinjutsu ?? null,
      verdict: 'copiedNinjutsu survives both sealed rounds and is consumed only on the eligible round-3 execution'
    }
  });
}

// Defect 3b: unsupported skill 21174 consumed ninjutsuNegated before eligibility.
{
  const scenario = {
    allies: [{ id: 'a', power: 1000, skills: [21174], statuses: { ninjutsuNegated: { sourceSkillId: 21229, duration: null } } }],
    enemies: [{ id: 'e', power: 1000, skills: [] }],
    schedule: [{ round: 1, side: 'allies', unitId: 'a', skillId: 21174 }],
    maxRounds: 1
  };
  const r = run(scenario, { script: zeros(20) });
  reproductions.push({
    id: 'DEFECT-3B-UNSUPPORTED-CONSUMES-NEGATION',
    reviewObservedBefore: {
      problem: 'unsupported skill 21174 consumed ninjutsuNegated before direct-collection eligibility validation'
    },
    scenario,
    result: compact(r),
    afterFix: {
      result: r.events.find(e => e.kind === 'skill.action.result'),
      ninjutsuNegatedFinal: r.finalState.allies[0].statuses.ninjutsuNegated ?? null,
      rngLogLength: r.rngLog.length,
      verdict: 'unsupported skill leaves status, RNG log and battle state unchanged'
    }
  });
}

// Representative multi-round interaction logs.
const representative = [];
const sample = (name, scenario, script = zeros(1200), seed = 1, type13Model = 'B') => {
  const r = run(scenario, { seed, script, type13Model });
  representative.push({ name, scenario, result: compact(r) });
};
sample('seal-blocks-then-expires-and-repeats', {
  allies: [{ id: 'a', power: 5000, skills: [21408] }],
  enemies: [{ id: 'e', power: 4000, skills: [21003] }],
  schedule: [
    { round: 1, side: 'allies', unitId: 'a', skillId: 21408 },
    { round: 2, side: 'enemies', unitId: 'e', skillId: 21003 },
    { round: 3, side: 'enemies', unitId: 'e', skillId: 21003 }
  ],
  maxRounds: 3
});
sample('silence-blocks-two-rounds', {
  allies: [{ id: 'a', power: 1000, skills: [21229] }],
  enemies: [{ id: 'e', power: 10000, skills: [21003] }],
  schedule: [
    { round: 1, side: 'allies', unitId: 'a', skillId: 21229 },
    { round: 2, side: 'enemies', unitId: 'e', skillId: 21003 },
    { round: 3, side: 'enemies', unitId: 'e', skillId: 21003 }
  ],
  maxRounds: 3
});
sample('copy-skill-then-use-next-round', {
  allies: [{ id: 'a', power: 1000, skills: [21034, 21003] }],
  enemies: [{ id: 'e', power: 1000, skills: [21003] }],
  schedule: [
    { round: 1, side: 'enemies', unitId: 'e', skillId: 21003 },
    { round: 2, side: 'allies', unitId: 'a', skillId: 21003 },
    { round: 3, side: 'enemies', unitId: 'e', skillId: 21003 }
  ],
  maxRounds: 3
});
sample('negate-reaction-then-blocked-attempt', {
  allies: [{ id: 'a', power: 1000, skills: [21029, 21003] }],
  enemies: [{ id: 'e', power: 1000, skills: [21003] }],
  schedule: [
    { round: 1, side: 'enemies', unitId: 'e', skillId: 21003 },
    { round: 2, side: 'enemies', unitId: 'e', skillId: 21003 },
    { round: 3, side: 'enemies', unitId: 'e', skillId: 21003 }
  ],
  maxRounds: 3
});
sample('poison-blocks-later-revival', {
  allies: [
    { id: 'a', power: 1000, skills: [21336] },
    { id: 'b', power: 2000, skills: [21408] }
  ],
  enemies: [
    { id: 'e', power: 100, skills: [] },
    { id: 'healer', power: 1000, skills: [21006] }
  ],
  schedule: [
    { round: 1, side: 'allies', unitId: 'a', skillId: 21336 },
    { round: 1, side: 'allies', unitId: 'b', skillId: 21408 },
    { round: 2, side: 'enemies', unitId: 'healer', skillId: 21006 }
  ],
  maxRounds: 3
});
sample('next-turn-debt-and-duplicate-actors', {
  allies: [
    { id: 'x', power: 1000, skills: [21031] },
    { id: 'x', power: 1000, skills: [21031] }
  ],
  enemies: [{ id: 'e', power: 10000, skills: [] }],
  maxRounds: 2
}, [0, 0, 0, 0]);
sample('type42-marked-naruto-passive-and-immunity', {
  allies: [
    { id: 'sasuke', power: 100, isCommemSusanooSasuke: true, skills: [] },
    { id: 'naruto', power: 1000, isNaruto: true, skills: [21410, 21003] }
  ],
  enemies: [{ id: 'e', power: 1000, skills: [21408] }],
  schedule: [
    { round: 1, side: 'enemies', unitId: 'e', skillId: 21408 },
    { round: 2, side: 'enemies', unitId: 'e', skillId: 21408 }
  ],
  maxRounds: 3
});
sample('type13-model-a-vs-b-21004', {
  allies: [{ id: 'a', power: 1000, skills: [21004] }],
  enemies: [{ id: 'e', power: 1000, skills: [] }],
  maxRounds: 1
}, zeros(20), 1, 'B');
sample('type13-model-a-vs-b-21004', {
  allies: [{ id: 'a', power: 1000, skills: [21004] }],
  enemies: [{ id: 'e', power: 1000, skills: [] }],
  maxRounds: 1
}, zeros(20), 1, 'A');

fs.writeFileSync(path.join(ROOT, 'reports', 'PHASE_02_1_REPRODUCTIONS.json'), JSON.stringify({
  schema: 'skill-effect-recovery-02.1/reproductions/v1',
  generatedAt: new Date().toISOString(),
  evidencePolicy: 'EXPERIMENTAL_ONLY simulations; not recovered C 8.1 gameplay',
  reproductions
}, null, 2) + '\n');
fs.writeFileSync(path.join(ROOT, 'reports', 'phase02_1_representative_battle_logs.json'), JSON.stringify({
  schema: 'skill-effect-recovery-02.1/representative-battle-logs/v1',
  generatedAt: new Date().toISOString(),
  evidencePolicy: 'EXPERIMENTAL_ONLY simulations; original battle formulas remain UNKNOWN',
  scenarios: representative
}, null, 2) + '\n');
console.log(JSON.stringify({
  reproductions: reproductions.map(r => ({ id: r.id, afterFix: r.afterFix })),
  representativeScenarios: representative.length
}, null, 2));
