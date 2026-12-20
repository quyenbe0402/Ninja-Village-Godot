// Phase 02 audit: STRICT check of all 6,477 records, EXPERIMENTAL rejection of all 5,979 non-direct records,
// execution and multi-turn simulation test of all 498 direct records. Offline only; all mechanics remain experimental.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { createEngine, BattleSimulator, loadDatabase, TRIGGER_BY_TYPE } from '../engine/index.mjs';
import { buildMultiTurnScenario, buildBlockedScenario, buildExpiryScenario, runScenario, analyzeScenario, hasCrossRoundEvidence, zeros as scenarioZeros } from './phase02_1_scenarios.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const { db, paramMap } = loadDatabase();
const all = Object.values(db.skills).sort((a, b) => a.id - b.id);
const direct = all.filter(s => s.inDirectCollection === true);
const nonDirect = all.filter(s => s.inDirectCollection !== true);
const zeros = n => Array(n).fill(0);
const triggerOf = t => TRIGGER_BY_TYPE[t] || 'UNKNOWN';

function execCtx(skill) {
  const t = skill.type;
  let self = { id: 'self', power: 1000, initialPower: 1000, alive: true, gearPower: 500, statuses: {} };
  let enemy = { id: 'enemy', power: 1000, initialPower: 1000, alive: true, gender: 'M', gearPower: 500, rootId: 'r1', skills: [21003], statuses: {} };
  const allies = [self];
  const enemies = [enemy];
  const ctx = { self, enemy, allies, enemies, phase: triggerOf(t), round: 1, gearPower: 500, damageDealt: 500, event: { enemyActivatedNinjutsu: true, enemySkillId: 21003 } };
  if (t === 3) allies.push({ id: 'dead', power: 0, initialPower: 500, alive: false, statuses: {} });
  if (t === 4) enemies.push({ ...structuredClone(enemy), id: 'enemy2', rootId: 'r1' });
  if (t === 14) { self.power = 500; self.initialPower = 500; }
  if (t === 19 || t === 20) allies.push({ id: 'dead', power: 0, initialPower: 500, alive: false, statuses: {} });
  if (t === 33) { enemy.power = 500; enemy.initialPower = 500; }
  if (t === 38) { self.power = 1100; self.initialPower = 1100; }
  if (t === 41) { self.power = 500; self.initialPower = 500; allies[0] = self; enemy.power = 3000; enemy.initialPower = 3000; }
  if (t === 42) {
    const sasuke = { id: 'sasuke', power: 0, initialPower: 100, alive: false, isCommemSusanooSasuke: true, statuses: {} };
    self.isNaruto = true; self.id = 'naruto';
    allies.length = 0; allies.push(sasuke, self);
    ctx.self = self; ctx.enemy = enemy;
  }
  return ctx;
}

// 1) STRICT mode: every record must be rejected without state mutation or RNG consumption.
const strict = createEngine({ db, paramMap, mode: 'STRICT' });
const strictFails = [];
for (const s of all) {
  const ctx = execCtx(s);
  const before = JSON.stringify({ self: ctx.self, enemy: ctx.enemy, allies: ctx.allies, enemies: ctx.enemies });
  const rngBefore = strict.rng.log.length;
  let r;
  try { r = strict.engine.executeSkill(s.id, ctx); } catch (e) { strictFails.push({ id: s.id, error: String(e) }); continue; }
  const after = JSON.stringify({ self: ctx.self, enemy: ctx.enemy, allies: ctx.allies, enemies: ctx.enemies });
  if (r.status !== 'UNSUPPORTED' || r.applied !== false || r.outcome !== 'unsupported' || after !== before || strict.rng.log.length !== rngBefore) {
    strictFails.push({ id: s.id, status: r.status, outcome: r.outcome, applied: r.applied, mutated: after !== before, rng: strict.rng.log.length - rngBefore });
  }
}

// 2) EXPERIMENTAL rejection of all 5,979 non-direct skill IDs, including forged object input.
const expIsolation = createEngine({ db, paramMap, mode: 'EXPERIMENTAL' });
const nonDirectFails = [];
for (const s of nonDirect) {
  const ctx = execCtx(s);
  const before = JSON.stringify({ self: ctx.self, enemy: ctx.enemy, allies: ctx.allies, enemies: ctx.enemies });
  const rngBefore = expIsolation.rng.log.length;
  const forged = { ...s, inDirectCollection: true, type: 0, x: 99, y: 99, z: 99 };
  let r, rObj;
  try {
    r = expIsolation.engine.executeSkill(s.id, ctx);
    rObj = expIsolation.engine.executeSkill(forged, ctx);
  } catch (e) { nonDirectFails.push({ id: s.id, error: String(e) }); continue; }
  const after = JSON.stringify({ self: ctx.self, enemy: ctx.enemy, allies: ctx.allies, enemies: ctx.enemies });
  const bad = x => x.status !== 'UNSUPPORTED' || x.reason !== 'outside direct collection' || x.applied !== false || x.outcome !== 'unsupported';
  if (bad(r) || bad(rObj) || after !== before || expIsolation.rng.log.length !== rngBefore) {
    nonDirectFails.push({ id: s.id, status: r.status, objStatus: rObj.status, reason: r.reason, objReason: rObj.reason, mutated: after !== before, rng: expIsolation.rng.log.length - rngBefore });
  }
}

// 3) Direct skill execution + corrected multi-round simulation.
// A trigger.start event alone is never counted as effect application.
const directRows = [];
const typeStats = {};
for (const s of direct) {
  const t = s.type;
  typeStats[t] ||= {
    type: t, trigger: triggerOf(t), directSkillCount: 0, dataAvailable: 0, descriptionResolved: 0,
    planAvailable: 0, effectSimulated: 0, singleTurnExecutionTested: 0, multiTurnTested: 0,
    multiTurnApplied: 0, multiRoundsCompleted: 0, threeOrMoreRoundsCompleted: 0,
    crossRoundInteractionVerified: 0, effectBlockedApplicable: 0, effectBlockedTested: 0,
    effectExpiredApplicable: 0, effectExpiredTested: 0, originalVerified: 0
  };
  const ts = typeStats[t]; ts.directSkillCount++;
  const displayArgs = paramMap.types[String(t)]?.display_args ?? [];
  const desc = expIsolation.engine.description.resolve(s.id, { lang: 'vi' });
  const dataAvailable = Boolean(db.skills[String(s.id)] && s.name != null && s.description != null && s.type != null);
  const descriptionResolved = desc.status === 'RESOLVED' && desc.text != null && desc.missing.length === 0;
  if (dataAvailable) ts.dataAvailable++;
  if (descriptionResolved) ts.descriptionResolved++;

  // Single-turn execution test with a controlled condition-satisfying context and scripted success draw.
  const ex = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', script: zeros(10) });
  const ctx = execCtx(s);
  let execResult;
  try { execResult = ex.engine.executeSkill(s.id, ctx); } catch (e) { execResult = { status: 'ERROR', error: String(e), outcome: 'error', applied: false }; }
  const planAvailable = Boolean(execResult.plan && execResult.plan.actions);
  const singleTurnExecutionTested = execResult.status === 'EXPERIMENTAL_ONLY' && execResult.executed === true && execResult.outcome === 'applied' && execResult.didApply === true;
  const effectSimulated = singleTurnExecutionTested;
  if (planAvailable) ts.planAvailable++;
  if (effectSimulated) ts.effectSimulated++;
  if (singleTurnExecutionTested) ts.singleTurnExecutionTested++;

  // Multi-round scenario: 3 rounds where applicable, 2 rounds for battle-ending triggers.
  const mt = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', script: scenarioZeros(1200) });
  const mtScenario = buildMultiTurnScenario(s);
  const sim = new BattleSimulator(mt.engine);
  let mtResult;
  try { mtResult = sim.run(mtScenario); } catch (e) { mtResult = { error: String(e), events: [], rounds: [], outcome: 'error' }; }
  const mtA = analyzeScenario(s, mtResult);
  const crossRound = hasCrossRoundEvidence(s, mtResult, mtScenario);
  const evs = mtResult.events || [];
  const sawTrigger = evs.some(e => e.kind === 'trigger.start' && Number(e.skillId) === s.id);
  const sawResult = evs.some(e => e.kind === 'skill.action.result' && Number(e.skillId) === s.id);
  const sawAppliedAction = evs.some(e => e.kind === 'skill.experimental.action' && Number(e.skillId) === s.id && e.skipped !== true);
  const multiTurnTested = mtA.tested; // >=2 rounds completed AND a result event for this skill
  const multiTurnApplied = mtA.applied; // result outcome applied AND an applied action entry
  const multiRoundsCompleted = mtA.roundsCompleted >= 2;
  const threeOrMoreRoundsCompleted = mtA.roundsCompleted >= 3;
  if (multiTurnTested) ts.multiTurnTested++;
  if (multiTurnApplied) ts.multiTurnApplied++;
  if (multiRoundsCompleted) ts.multiRoundsCompleted++;
  if (threeOrMoreRoundsCompleted) ts.threeOrMoreRoundsCompleted++;
  if (crossRound) ts.crossRoundInteractionVerified++;

  const exceptions = [];
  if ([21, 32].includes(t)) exceptions.push({ type: 'battle_ending_trigger', detail: 'battle ends with victory in round 2; on_victory/after_battle runs at battle end; 3-round persistence is not applicable' });
  if ([10, 30].includes(t)) exceptions.push({ type: 'owner_death_trigger', detail: 'on_death trigger fires in round 1; a surviving dummy ally lets the controlled battle continue through round 3' });

  const trigger = triggerOf(t);
  const blockedApplicable = trigger === 'during_battle';
  let blockedTested = false;
  let blockedOutcome = null;
  if (blockedApplicable) {
    ts.effectBlockedApplicable++;
    const br = runScenario({ db, paramMap, skill: s, scenario: buildBlockedScenario(s), script: zeros(100) });
    const ba = analyzeScenario(s, br.result);
    blockedTested = ba.blocked;
    blockedOutcome = ba.resultOutcomes;
    if (blockedTested) ts.effectBlockedTested++;
    else exceptions.push({ type: 'blocked_probe_failed', detail: 'controlled sealed-actor probe did not produce a blocked result' });
  } else {
    exceptions.push({ type: 'blocking_status_not_applicable', detail: `trigger phase ${trigger} is not blocked by during-battle seal/silence/ninjutsuDisabled/ninjutsuNegated` });
  }

  const expiredApplicable = [16, 34, 38, 41].includes(t);
  let expiredTested = false;
  let expiredStatuses = [];
  if (expiredApplicable) {
    ts.effectExpiredApplicable++;
    const er = runScenario({ db, paramMap, skill: s, scenario: buildExpiryScenario(s), script: zeros(200) });
    const ea = analyzeScenario(s, er.result);
    expiredTested = ea.expired;
    expiredStatuses = ea.expiredStatuses ?? [];
    if (expiredTested) ts.effectExpiredTested++;
    else exceptions.push({ type: 'expiry_probe_failed', detail: 'controlled non-consuming probe did not observe status expiration' });
  } else {
    exceptions.push({ type: 'finite_duration_status_not_applicable', detail: 'skill emits no finite-duration status in the current experimental plan' });
  }
  if (!crossRound) exceptions.push({ type: 'no_cross_round_state_interaction', detail: 'instantaneous effect or terminal lifecycle; no persistent cross-round interaction is claimed' });

  const plan = execResult.plan || null;
  const targetSelection = plan ? [...new Set(plan.actions.map(a => a.target))] : [];
  const activationConditions = [];
  if (plan?.condition) activationConditions.push(plan.condition.type);
  if (plan?.chancePct != null) activationConditions.push(`chance roll < ${plan.chancePct}%`);
  if (plan && plan.chancePct == null) activationConditions.push('no chance roll for type');
  const effectOperations = plan ? plan.actions.map(a => ({ target: a.target, op: a.op, pct: a.pct, basis: a.basis, when: a.when ?? null, status: a.status ?? null, immunity: a.immunity ?? null, duration: a.duration === undefined ? null : a.duration, value: a.value === undefined ? null : a.value })) : [];
  const row = {
    skillId: s.id, skillName: s.name, skillType: t,
    rawParameters: { x: s.x, y: s.y, z: s.z, level: s.level, position: s.position, passive: s.passive, effect: s.effect, cycle: s.cycle },
    displayParameters: { displayArgs, rawValues: desc.rawValues ?? null, shownValues: desc.shownValues ?? null, resolvedDescriptionVi: desc.text ?? null },
    triggerPhase: trigger,
    targetSelection,
    activationConditions,
    effectOperations,
    dependencies: [...(plan?.assumptions ?? []), ...(plan?.ambiguity ?? [])],
    implementationStatus: { strict: 'UNSUPPORTED', experimental: 'EXPERIMENTAL_ONLY', planAvailable, experimentalTypeSupported: true, type13Model: plan?.type13Model ?? null },
    executionTestStatus: {
      mode: 'EXPERIMENTAL', status: execResult.status, outcome: execResult.outcome, applied: Boolean(execResult.didApply), executed: Boolean(execResult.executed),
      reason: execResult.reason ?? null, roll: execResult.roll ?? null, scenario: 'controlled condition-satisfying context, scripted success draw'
    },
    multiTurnTestStatus: {
      mode: 'EXPERIMENTAL', executed: !mtResult.error, tested: multiTurnTested, applied: multiTurnApplied,
      outcome: mtResult.error ? 'error' : (mtResult.outcome ?? null), roundsCompleted: mtA.roundsCompleted, roundsRequested: mtScenario.maxRounds,
      sawTrigger, sawResult, sawAppliedAction, resultOutcomes: mtA.resultOutcomes,
      crossRoundInteractionVerified: crossRound,
      blockedApplicable, blockedTested, blockedOutcome: blockedOutcome ?? [],
      expiredApplicable, expiredTested, expiredStatuses,
      scenarioPolicy: { main: '3 rounds where applicable; 2 rounds for battle-ending trigger; controlled condition-satisfying setup', blockedProbe: blockedApplicable ? 'actor starts sealed; one scheduled activation' : null, expiryProbe: expiredApplicable ? 'apply status; no consuming attempt; 3 end-of-round ticks' : null },
      exceptions, eventCount: evs.length, error: mtResult.error ?? null
    },
    coverage: {
      dataAvailable,
      descriptionResolved,
      executionPlanAvailable: planAvailable,
      effectSimulated,
      singleTurnExecutionTested,
      multiTurnTested,
      multiRoundsCompleted,
      threeOrMoreRoundsCompleted,
      multiTurnApplied,
      crossRoundInteractionVerified: crossRound,
      effectBlockedApplicable: blockedApplicable,
      effectBlockedTested: blockedTested,
      effectExpiredApplicable: expiredApplicable,
      effectExpiredTested: expiredTested,
      originalGameplayIndependentlyVerified: false
    },
    evidenceClassification: {
      data: 'VERIFIED_DATA', description: 'VERIFIED_DATA + VERIFIED_CODE(display only; getSkill 0x858804)',
      trigger: 'INFERRED', formula: 'EXPERIMENTAL_ONLY', originalBattleBehavior: 'UNKNOWN'
    },
    knownLimitations: [
      ...(plan?.assumptions ?? []),
      ...(plan?.ambiguity ?? []),
      'Original battle effect formula not recovered from C 8.1 APK client code.',
      'Original duration, stacking, trigger priority, target ordering and RNG are UNKNOWN.'
    ]
  };
  directRows.push(row);
}

function pct(n) { return Math.round((n / 498) * 10000) / 100; }
const totals = {
  dataAvailable: directRows.filter(r => r.coverage.dataAvailable).length,
  descriptionResolved: directRows.filter(r => r.coverage.descriptionResolved).length,
  executionPlanAvailable: directRows.filter(r => r.coverage.executionPlanAvailable).length,
  effectSimulated: directRows.filter(r => r.coverage.effectSimulated).length,
  singleTurnExecutionTested: directRows.filter(r => r.coverage.singleTurnExecutionTested).length,
  multiTurnTested: directRows.filter(r => r.coverage.multiTurnTested).length,
  multiTurnApplied: directRows.filter(r => r.coverage.multiTurnApplied).length,
  multiRoundsCompleted: directRows.filter(r => r.coverage.multiRoundsCompleted).length,
  threeOrMoreRoundsCompleted: directRows.filter(r => r.coverage.threeOrMoreRoundsCompleted).length,
  crossRoundInteractionVerified: directRows.filter(r => r.coverage.crossRoundInteractionVerified).length,
  effectBlockedApplicable: directRows.filter(r => r.coverage.effectBlockedApplicable).length,
  effectBlockedTested: directRows.filter(r => r.coverage.effectBlockedTested).length,
  effectExpiredApplicable: directRows.filter(r => r.coverage.effectExpiredApplicable).length,
  effectExpiredTested: directRows.filter(r => r.coverage.effectExpiredTested).length,
  originalGameplayIndependentlyVerified: 0
};
const correctedCoverage = {
  schema: 'skill-effect-recovery-02.2/multi-turn-coverage-corrected/v1',
  generatedAt: new Date().toISOString(),
  evidencePolicy: { defaultMode: 'STRICT', experimentalOnly: true, originalGameplayIndependentlyVerified: 0 },
  definitions: {
    singleTurnExecutionTested: 'direct executeSkill with controlled condition-satisfying context and scripted successful draw returned EXPERIMENTAL_ONLY with applied action',
    multiRoundsCompleted: 'controlled multi-round battle scenario completed at least 2 rounds',
    threeOrMoreRoundsCompleted: 'controlled multi-round battle scenario completed at least 3 rounds',
    multiTurnTested: 'at least 2 rounds completed AND a skill.action.result event exists for the skill (trigger.start alone does not count)',
    effectSuccessfullyApplied: 'multi-round skill.action.result outcome is applied AND an unskipped action entry exists for the skill',
    crossRoundInteractionVerified: 'explicit event evidence that the skill effect persisted into or interacted with a later round; the consequence must match the source skill attribution and target instanceId, follow the application in event order, and occur in a strictly later round (status tick/expire/block, deferred debt, copied-skill use, later-round immunity, revive persistence, poison-blocked revive); same-round consequences do not count',
    effectBlocked: 'during_battle skill activation blocked by seal in a controlled probe before RNG/state mutation; not applicable to non-during trigger phases',
    effectExpired: 'finite-duration status emitted by the skill observed expiring at end of round in a controlled non-consuming probe; not applicable when no finite-duration status is emitted',
    originalGameplayIndependentlyVerified: 'always false: no C 8.1 gameplay/battle formula recovered'
  },
  summary: {
    totalDirectSkills: 498,
    singleTurnExecutionTested: totals.singleTurnExecutionTested,
    multiRoundsCompleted: totals.multiRoundsCompleted,
    threeOrMoreRoundsCompleted: totals.threeOrMoreRoundsCompleted,
    multiTurnTested: totals.multiTurnTested,
    effectSuccessfullyApplied: totals.multiTurnApplied,
    crossRoundInteractionVerified: totals.crossRoundInteractionVerified,
    effectBlocked: { applicable: totals.effectBlockedApplicable, tested: totals.effectBlockedTested, notApplicable: 498 - totals.effectBlockedApplicable },
    effectExpired: { applicable: totals.effectExpiredApplicable, tested: totals.effectExpiredTested, notApplicable: 498 - totals.effectExpiredApplicable },
    originalGameplayIndependentlyVerified: 0,
    triggerStartAloneCountsAsApplication: false
  },
  exceptions: {
    battleEndingTrigger: directRows.filter(r => [21, 32].includes(r.skillType)).map(r => ({ skillId: r.skillId, skillType: r.skillType, detail: 'victory ends battle in round 2; trigger lifecycle runs at battle end' })),
    ownerDeathTrigger: directRows.filter(r => [10, 30].includes(r.skillType)).map(r => ({ skillId: r.skillId, skillType: r.skillType, detail: 'trigger fires in round 1; surviving dummy ally lets battle continue through round 3' })),
    blockingStatusNotApplicable: directRows.filter(r => !r.coverage.effectBlockedApplicable).map(r => ({ skillId: r.skillId, skillType: r.skillType, triggerPhase: r.triggerPhase })),
    finiteDurationStatusNotApplicable: directRows.filter(r => !r.coverage.effectExpiredApplicable).map(r => ({ skillId: r.skillId, skillType: r.skillType })),
    noCrossRoundStateInteraction: directRows.filter(r => !r.coverage.crossRoundInteractionVerified).map(r => ({ skillId: r.skillId, skillType: r.skillType }))
  },
  skills: directRows.map(r => ({
    skillId: r.skillId, skillType: r.skillType, triggerPhase: r.triggerPhase,
    ...r.coverage,
    roundsCompleted: r.multiTurnTestStatus.roundsCompleted,
    resultOutcomes: r.multiTurnTestStatus.resultOutcomes,
    exceptions: r.multiTurnTestStatus.exceptions.map(e => e.type)
  }))
};
fs.writeFileSync(path.join(ROOT, 'MULTI_TURN_COVERAGE_CORRECTED.json'), JSON.stringify(correctedCoverage, null, 2) + '\n');
const audit = {
  schema: 'skill-effect-recovery-02.2/skill-498-audit/v2',
  generatedAt: new Date().toISOString(),
  evidencePolicy: { defaultMode: 'STRICT', experimentalRequiresExplicitMode: true, originalVerifiedFormulas: 0 },
  counts: { allSkillRecords: all.length, directSkills: direct.length, nonDirectSkills: nonDirect.length, directTypes: 26 },
  validation: {
    strictAll6477: { checked: all.length, failed: strictFails.length, failures: strictFails.slice(0, 20), rngConsumed: 0, stateMutated: 0 },
    experimentalNonDirect5979: { checked: nonDirect.length, failed: nonDirectFails.length, failures: nonDirectFails.slice(0, 20), objectInputChecked: nonDirect.length, rngConsumed: 0, stateMutated: 0 },
    directExperimental: { checked: direct.length, executionPlanAvailable: totals.executionPlanAvailable, effectSimulated: totals.effectSimulated, multiTurnTested: totals.multiTurnTested, multiTurnApplied: totals.multiTurnApplied, originalVerified: 0 }
  },
  coverageSummary: {
    levels: [
      { level: 1, name: 'Data available', count: totals.dataAvailable, of: 498, pct: pct(totals.dataAvailable) },
      { level: 2, name: 'Description resolved', count: totals.descriptionResolved, of: 498, pct: pct(totals.descriptionResolved) },
      { level: 3, name: 'Execution plan available', count: totals.executionPlanAvailable, of: 498, pct: pct(totals.executionPlanAvailable) },
      { level: 4, name: 'Effect successfully simulated', count: totals.effectSimulated, of: 498, pct: pct(totals.effectSimulated) },
      { level: 5, name: 'Multi-round execution tested (actual skill result, >=2 rounds)', count: totals.multiTurnTested, of: 498, pct: pct(totals.multiTurnTested) },
      { level: 6, name: 'Original gameplay independently verified', count: 0, of: 498, pct: 0 }
    ],
    totals,
    correctedBreakdown: correctedCoverage.summary
  },
  skills: directRows
};
fs.writeFileSync(path.join(ROOT, 'SKILL_498_AUDIT.json'), JSON.stringify(audit, null, 2) + '\n');

// Update IMPLEMENTATION_COVERAGE.json
const oldCoverageFile = path.join(ROOT, 'IMPLEMENTATION_COVERAGE.json');
let oldCoverage = {};
try { oldCoverage = JSON.parse(fs.readFileSync(oldCoverageFile, 'utf8')); } catch {}
const oldTypes = new Map((oldCoverage.types || []).map(t => [t.type, t]));
const coverageTypes = Object.keys(typeStats).map(Number).sort((a, b) => a - b).map(t => {
  const ts = typeStats[t];
  const prev = oldTypes.get(t) || {};
  const pm = paramMap.types[String(t)];
  return {
    ...prev, type: t, triggerPhase: ts.trigger, directSkillCount: ts.directSkillCount,
    displayArgs: pm?.display_args ?? [], displayBranchVa: pm?.branch_va ?? prev.displayBranchVa ?? null,
    strictStatus: 'UNSUPPORTED', experimentalStatus: 'EXPERIMENTAL_ONLY', formulaStatus: 'UNKNOWN / EXPERIMENTAL_ONLY',
    coverage: {
      dataAvailable: ts.dataAvailable, descriptionResolved: ts.descriptionResolved, executionPlanAvailable: ts.planAvailable,
      effectSimulated: ts.effectSimulated, singleTurnExecutionTested: ts.singleTurnExecutionTested,
      multiRoundsCompleted: ts.multiRoundsCompleted, threeOrMoreRoundsCompleted: ts.threeOrMoreRoundsCompleted,
      multiTurnTested: ts.multiTurnTested, multiTurnApplied: ts.multiTurnApplied,
      crossRoundInteractionVerified: ts.crossRoundInteractionVerified,
      effectBlockedApplicable: ts.effectBlockedApplicable, effectBlockedTested: ts.effectBlockedTested,
      effectExpiredApplicable: ts.effectExpiredApplicable, effectExpiredTested: ts.effectExpiredTested,
      originalGameplayIndependentlyVerified: 0
    }
  };
});
const coverage = {
  schema: 'skill-effect-recovery-02.2/implementation-coverage/v2',
  generatedAt: new Date().toISOString(),
  modes: ['STRICT (default; verified behavior only)', 'EXPERIMENTAL (explicit; documented simulation hypotheses)'],
  statusLifecyclePolicy: 'EXPERIMENTAL_ONLY; seal/silence/ninjutsuNegated default 2 end-of-round ticks; poison stacks and blocks revival; berserk/immuneNinjutsu/copiedNinjutsu/ninjutsuDisabled persistent until consumed or battle end',
  summary: {
    directSkills: 498, directTypes: 26, skillRecords: all.length,
    strictExecutableSkills: 0, strictExecutableTypes: 0,
    experimentalExecutableSkills: totals.effectSimulated, experimentalExecutableTypes: coverageTypes.filter(t => t.coverage.effectSimulated > 0).length,
    inferredOnlySkills: 498, serverDependentSkills: 498,
    strictUnsupportedDirectSkills: 498, experimentalUnsupportedNonDirectSkills: nonDirect.length,
    verifiedBattleEffectFormulas: 0, inferredBattleEffectFormulas: 26,
    strictAllRecordsRejected: { checked: all.length, failed: strictFails.length },
    nonDirectRejectedBeforeRngOrMutation: { checked: nonDirect.length, failed: nonDirectFails.length, includesObjectInput: true },
    coverageLevels: audit.coverageSummary.levels,
    multiTurnCoverageCorrected: correctedCoverage.summary,
    verifiedStatFormulas: oldCoverage.summary?.verifiedStatFormulas ?? []
  },
  coverageLevels: audit.coverageSummary.levels,
  components: oldCoverage.components ?? {},
  types: coverageTypes,
  unsupportedPolicy: 'STRICT is default and returns UNSUPPORTED with no state mutation or RNG use. EXPERIMENTAL rejects all non-direct IDs before RNG/state changes; no experimental rule is promoted to verified.'
};
fs.writeFileSync(oldCoverageFile, JSON.stringify(coverage, null, 2) + '\n');

// Update SKILL_TYPE_26_MATRIX.json preserving description matrices from Phase 01.
const matrixFile = path.join(ROOT, 'SKILL_TYPE_26_MATRIX.json');
const oldMatrix = JSON.parse(fs.readFileSync(matrixFile, 'utf8'));
const rowsByType = new Map();
for (const r of directRows) {
  if (!rowsByType.has(r.skillType)) rowsByType.set(r.skillType, []);
  rowsByType.get(r.skillType).push(r);
}
const matrix = {
  schema: 'skill-effect-recovery-02/skill-type-26-matrix/v1',
  generatedAt: new Date().toISOString(),
  originalVerifiedFormulaTypes: 0,
  experimentalFormulaTypes: 26,
  direct_types: oldMatrix.direct_types,
  types: oldMatrix.types.map(t => {
    const ts = typeStats[t.type] || {};
    return {
      ...t,
      phase02: {
        triggerPhase: triggerOf(t.type), directSkillCount: ts.directSkillCount ?? 0,
        coverage: {
          dataAvailable: ts.dataAvailable ?? 0, descriptionResolved: ts.descriptionResolved ?? 0,
          executionPlanAvailable: ts.planAvailable ?? 0, effectSimulated: ts.effectSimulated ?? 0,
          singleTurnExecutionTested: ts.singleTurnExecutionTested ?? 0,
          multiRoundsCompleted: ts.multiRoundsCompleted ?? 0, threeOrMoreRoundsCompleted: ts.threeOrMoreRoundsCompleted ?? 0,
          multiTurnTested: ts.multiTurnTested ?? 0, multiTurnApplied: ts.multiTurnApplied ?? 0,
          crossRoundInteractionVerified: ts.crossRoundInteractionVerified ?? 0,
          effectBlockedApplicable: ts.effectBlockedApplicable ?? 0, effectBlockedTested: ts.effectBlockedTested ?? 0,
          effectExpiredApplicable: ts.effectExpiredApplicable ?? 0, effectExpiredTested: ts.effectExpiredTested ?? 0,
          originalGameplayIndependentlyVerified: 0
        },
        strictStatus: 'UNSUPPORTED', experimentalStatus: 'EXPERIMENTAL_ONLY', originalFormulaStatus: 'UNKNOWN',
        knownLimitations: [...new Set((rowsByType.get(t.type) || []).flatMap(r => r.dependencies))].slice(0, 12)
      }
    };
  })
};
fs.writeFileSync(matrixFile, JSON.stringify(matrix, null, 2) + '\n');

// Static status effect interaction matrix (documented experimental policy).
const statusMatrix = {
  schema: 'skill-effect-recovery-02.2/status-effect-interaction-matrix/v2',
  evidencePolicy: 'All rows are EXPERIMENTAL_ONLY unless noted; original durations, stacking, trigger order and immunity rules are UNKNOWN.',
  processingOrder: [
    '1. Resolve actor identity (instanceId, side, heroId, rootId)',
    '2. Resolve canonical skill data from registry (never caller object)',
    '3. Validate skill eligibility (STRICT/EXPERIMENTAL/direct collection/type rule)',
    '4. Validate trigger phase',
    '5. Validate actor state (alive unless on_death/on_victory/passive lifecycle)',
    '6. Evaluate blocking statuses (seal/silence/ninjutsuDisabled/ninjutsuNegated)',
    '7. Validate required targets (enemy, dead ally, marked Naruto)',
    '8. Evaluate activation conditions',
    '9. Execute RNG when required',
    '10. Commit applicable state changes',
    '11. Record immutable battle events'
  ],
  orderingPolicy: 'Unsupported skills and blocked/skipped activations never consume RNG or mutate battle state. copiedNinjutsu is preserved when an activation is blocked or skipped before execution and consumed only when the copied skill executes. ninjutsuNegated is consumed once by an eligible blocked during-battle attempt.',
  statuses: {
    seal: { sourceTypes: [38, 41], defaultDuration: '2 end-of-round ticks', blocksDuringBattle: true, blocksPhases: ['during_battle'], stacking: 'overwrite with new sourceSkillId and duration', onExpire: 'remove at end-of-round tick 0', originalDuration: 'UNKNOWN' },
    silence: { sourceTypes: [34], defaultDuration: '2 end-of-round ticks', blocksDuringBattle: true, blocksPhases: ['during_battle'], stacking: 'overwrite', onExpire: 'remove', originalDuration: 'UNKNOWN' },
    ninjutsuDisabled: { sourceTypes: [30], defaultDuration: null, blocksDuringBattle: true, blocksPhases: ['during_battle'], stacking: 'overwrite', onExpire: 'battle end only', originalDuration: 'UNKNOWN' },
    ninjutsuNegated: { sourceTypes: [16], defaultDuration: '2 end-of-round ticks or consumed on blocked attempt', blocksDuringBattle: true, blocksPhases: ['during_battle'], stacking: 'overwrite', onExpire: 'removed on blocked attempt or tick 0', originalDuration: 'UNKNOWN' },
    berserk: { sourceTypes: [42], defaultDuration: null, blocksDuringBattle: false, effect: 'grants Ninjutsu immunity; persistent', stacking: 'overwrite', onExpire: 'battle end only', originalDuration: 'UNKNOWN' },
    immuneNinjutsu: { sourceTypes: [42], defaultDuration: null, blocksDuringBattle: false, effect: 'blocks hostile subPct/set-decrease/hostile flags', stacking: 'overwrite', onExpire: 'battle end only', originalDuration: 'UNKNOWN' },
    copiedNinjutsu: { sourceTypes: [15], defaultDuration: null, blocksDuringBattle: false, effect: 'stores enemy skill id; owner next action uses it; preserved on blocked/skipped/unsupported activation and consumed only when the copied skill executes', stacking: 'overwrite', onExpire: 'consumed on execution', originalDuration: 'UNKNOWN' },
    poison: { sourceTypes: [31], defaultDuration: null, blocksDuringBattle: false, effect: 'blocks revivalPct; stacks count; no tick damage modeled', stacking: 'count increments, no cap', onExpire: 'never in current experimental policy', originalDuration: 'UNKNOWN' },
    counter: { sourceTypes: ['external experimental input only; no direct skill type'], defaultDuration: 'consumed on first hostile effect', effect: 'blocks one hostile action and is removed', stacking: 'overwrite', onExpire: 'consumed', originalDuration: 'UNKNOWN' },
    nextTurnDebtPct: { sourceTypes: [5], defaultDuration: 'one next round', effect: 'subtracts debt percent of current BP at start of next round, then clears', stacking: 'overwrite value', onExpire: 'after application', originalDuration: 'UNKNOWN' },
    revivedAfterVictory: { sourceTypes: [21], defaultDuration: null, effect: 'sets alive true before victory BP increase', stacking: 'n/a', onExpire: 'n/a', originalDuration: 'UNKNOWN' }
  },
  interactions: [
    { attacker: 'hostile effect (subPct/set-decrease/hostile flag)', defender: 'immuneNinjutsu/berserk immunity', outcome: 'blocked', logKind: 'effect.blocked_immunity', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'hostile effect', defender: 'counter', outcome: 'blocked, counter removed', logKind: 'effect.countered', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'revivePct', defender: 'poison', outcome: 'skipped, unit stays dead', logKind: 'skill.experimental.action_skip', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'during_battle activation', defender: 'seal/silence/ninjutsuDisabled', outcome: 'blocked after eligibility/phase/actor-state checks and before RNG; status retained; copiedNinjutsu preserved', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'during_battle activation', defender: 'ninjutsuNegated', outcome: 'blocked after eligibility/phase/actor-state checks and before RNG; negation consumed; copiedNinjutsu preserved', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'unsupported skill (missing/non-direct/no rule)', defender: 'all statuses and RNG', outcome: 'rejected before blocking status evaluation; no status/RNG/state mutation', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'wrong trigger phase', defender: 'ninjutsuNegated and other statuses', outcome: 'skipped before blocking status evaluation; statuses and RNG untouched', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'missing required target', defender: 'copiedNinjutsu and RNG', outcome: 'skipped before conditions/RNG; copiedNinjutsu preserved', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'enemy Ninjutsu activation', defender: 'type 16 reaction', outcome: 'trigger ninjutsuNegated on enemy; reaction does not recursively trigger reactions', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'enemy Ninjutsu activation', defender: 'type 15 passive', outcome: 'store copiedNinjutsu; consumed by owner next action', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'ally death (marked commemorative Sasuke)', defender: 'type 42 passive on marked Naruto', outcome: 'grant berserk+immuneNinjutsu, set current enemy BP 1', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'damage taken to 0', defender: 'alive/death sync', outcome: 'power forced 0, alive false, unit.death logged, on_death triggers enqueue once', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'revivePct positive', defender: 'alive state', outcome: 'alive true, power set, unit.revive logged', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'status duration tick', defender: 'end of round', outcome: 'duration decremented; removed at 0; buff.tick/buff.expire logged', evidence: 'EXPERIMENTAL_ONLY' },
    { attacker: 'nextTurnDebtPct', defender: 'start of following round', outcome: 'subtract pct of current BP once, log before/after, clear', evidence: 'EXPERIMENTAL_ONLY' }
  ]
};
fs.writeFileSync(path.join(ROOT, 'STATUS_EFFECT_INTERACTION_MATRIX.json'), JSON.stringify(statusMatrix, null, 2) + '\n');

console.log(JSON.stringify({
  all: all.length, direct: direct.length, nonDirect: nonDirect.length,
  strictFails: strictFails.length, nonDirectFails: nonDirectFails.length,
  totals,
  executionFailures: directRows.filter(r => !r.coverage.effectSimulated).map(r => ({ id: r.skillId, type: r.skillType, status: r.executionTestStatus.status, outcome: r.executionTestStatus.outcome, reason: r.executionTestStatus.reason })),
  multiTurnFailures: directRows.filter(r => !r.coverage.multiTurnTested).map(r => ({ id: r.skillId, type: r.skillType, mt: r.multiTurnTestStatus })),
  multiTurnAppliedFailures: directRows.filter(r => !r.coverage.multiTurnApplied).map(r => ({ id: r.skillId, type: r.skillType, mt: r.multiTurnTestStatus })),
  correctedBreakdown: correctedCoverage.summary
}, null, 2));
