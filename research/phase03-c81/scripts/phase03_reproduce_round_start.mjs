// Stage A reproduction: compare the preserved Phase 02.2 baseline engine with the
// patched working copy on the two reviewer defects.
//   Defect 1: a surviving ninja acts when every opposing unit is dead at battle start.
//   Defect 2: a surviving ninja acts after the last opponent dies from deferred debt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as base from '../../skill-effect-recovery-02/engine/index.mjs';
import * as patched from '../engine/index.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '..', 'reports', 'PHASE_03_ROUND_START_REPRODUCTION.json');

function run(engineModule, debt) {
  const loaded = engineModule.loadDatabase();
  const { engine } = engineModule.createEngine({ ...loaded, mode: 'EXPERIMENTAL', script: [0, 0, 0] });
  const scenario = {
    allies: [{ id: 'a', power: 100, skills: [21003] }],
    enemies: [{ id: 'b', power: debt ? 100 : 0, nextTurnDebtPct: debt ? 100 : null }]
  };
  const result = new engineModule.BattleSimulator(engine, { maxRounds: 10 }).run(scenario);
  const applied = result.events.filter(e => e.kind === 'skill.action.result' && e.outcome === 'applied').length;
  const attempted = result.events.filter(e => e.kind === 'skill.action.result').length;
  return {
    outcome: result.outcome,
    allyPower: result.finalState.allies[0].power,
    rngDraws: result.rngLog.length,
    actionsAttempted: result.summary.actionsAttempted,
    actionsApplied: result.summary.actionsApplied,
    appliedResults: applied,
    resultEvents: attempted,
    battleEndEvents: result.events.filter(e => e.kind === 'battle.end').length,
    defects: {
      ordinaryActionAfterElimination: attempted > 0 || applied > 0,
      allyPowerChangedByAction: result.finalState.allies[0].power !== 100,
      rngConsumed: result.rngLog.length > 0
    }
  };
}

const cases = [];
for (const debt of [false, true]) {
  const label = debt ? 'deferred_bp_debt' : 'initial_ko';
  cases.push({
    case: label,
    scenario: { allies: [{ id: 'a', power: 100, skills: [21003] }], enemies: [{ id: 'b', power: debt ? 100 : 0, nextTurnDebtPct: debt ? 100 : null }] },
    baseline_02_2: run(base, debt),
    patched: run(patched, debt)
  });
}

// Missing-target logging must stay unchanged for scheduled actions inside a round
// where the battle ends before the action runs.
function scheduledDiagnostics(engineModule) {
  const loaded = engineModule.loadDatabase();
  const { engine } = engineModule.createEngine({ ...loaded, mode: 'EXPERIMENTAL' });
  const r = new engineModule.BattleSimulator(engine, { maxRounds: 5 }).run({
    allies: [{ instanceId: 'a1', power: 1000, skills: [21003] }, { instanceId: 'a2', power: 900, skills: [21003] }],
    enemies: [{ instanceId: 'e1', power: 1, skills: [21003] }],
    schedule: [
      { round: 1, side: 'allies', unitId: 'a1' },
      { round: 1, side: 'enemies', unitId: 'e1' },
      { round: 1, side: 'allies', unitId: 'a2' }
    ]
  });
  return {
    outcome: r.outcome,
    skippedAfterElimination: r.events.filter(e => e.reason === 'battle_over').length,
    missingTargetResults: r.events.filter(e => e.kind === 'skill.action.result' && e.reason === 'missing target').length
  };
}

const report = {
  schema: 'ninja-village/phase03/round-start-reproduction',
  generatedAt: new Date().toISOString(),
  baselineEngine: '../../skill-effect-recovery-02/engine/index.mjs',
  patchedEngine: '../engine/index.mjs',
  cases,
  missingTargetLogging: { baseline_02_2: scheduledDiagnostics(base), patched: scheduledDiagnostics(patched) },
  summary: {
    baselineDefectsReproduced: cases.every(c => c.baseline_02_2.defects.ordinaryActionAfterElimination),
    patchedDefectsCleared: cases.every(c => !c.patched.defects.ordinaryActionAfterElimination && c.patched.outcome === 'allies_win' && c.patched.rngDraws === 0),
    missingTargetLoggingPreserved: (() => {
      const b = scheduledDiagnostics(base); const p = scheduledDiagnostics(patched);
      return b.missingTargetResults === p.missingTargetResults && b.skippedAfterElimination === p.skippedAfterElimination;
    })()
  }
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary, null, 2));
for (const c of cases) {
  console.log(c.case, 'baseline:', JSON.stringify(c.baseline_02_2), 'patched:', JSON.stringify({ outcome: c.patched.outcome, power: c.patched.allyPower, rng: c.patched.rngDraws, results: c.patched.resultEvents }));
}
