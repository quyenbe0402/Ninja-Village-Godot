// Phase 02.1 deterministic stress test harness (EXPERIMENTAL only).
// Generates >=10,000 seeded battle scenarios and checks invariants.
// Usage: node scripts/phase02_1_stress.mjs [count] [baseSeed]
import fs from 'node:fs';
import path from 'node:path';
import { createEngine, BattleSimulator, loadDatabase } from '../engine/index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const COUNT = Number(process.argv[2] || 10000);
const BASE_SEED = Number(process.argv[3] || 1);
if (!Number.isInteger(COUNT) || COUNT < 1) throw new Error('count must be a positive integer');
if (!Number.isInteger(BASE_SEED) || BASE_SEED < 1) throw new Error('baseSeed must be a positive integer');

const { db, paramMap } = loadDatabase();
const allDirect = Object.values(db.skills).filter(s => s.inDirectCollection).sort((a, b) => a.id - b.id);
const directIds = allDirect.map(s => s.id);
const byType = new Map();
for (const s of allDirect) {
  if (!byType.has(s.type)) byType.set(s.type, []);
  byType.get(s.type).push(s.id);
}
const directId = t => byType.get(t)[0];
const statusNames = ['seal', 'silence', 'ninjutsuNegated', 'ninjutsuDisabled', 'immuneNinjutsu', 'berserk', 'poison', 'counter'];

function makeGen(seed) {
  let state = (seed ^ 0x9e3779b9) >>> 0;
  const next = () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state; };
  return {
    float: () => next() / 4294967296,
    int: n => next() % n,
    pick: arr => arr[next() % arr.length],
    chance: p => (next() / 4294967296) < p
  };
}

function statusEntry(status, gen, sourceId) {
  if (status === 'poison') return { sourceSkillId: directId(31), count: 1 + gen.int(3) };
  if (status === 'berserk') return { sourceSkillId: directId(42), duration: null, immunity: 'ninjutsu' };
  if (status === 'immuneNinjutsu') return { sourceSkillId: directId(42), duration: null };
  if (status === 'counter') return { sourceSkillId: null, duration: null };
  if (status === 'copiedNinjutsu') return { sourceSkillId: directId(15), duration: null, skillId: gen.pick(directIds) };
  if (status === 'ninjutsuDisabled') return { sourceSkillId: directId(30), duration: null };
  if (status === 'ninjutsuNegated') return { sourceSkillId: directId(16), duration: 2 };
  return { sourceSkillId: sourceId || null, duration: 2 };
}

function makeUnit(gen, side, idx, opts = {}) {
  const power = opts.power !== undefined ? opts.power : gen.pick([0, 1, 100, 500, 1000, 2000, 5000, 20000, 100000]);
  const alive = power > 0;
  const idBase = opts.id !== undefined ? opts.id : (opts.duplicateId ? opts.duplicateId : `${side[0]}${idx}`);
  const unit = {
    id: idBase,
    power,
    initialPower: power > 0 ? power : gen.pick([100, 500, 1000]),
    alive,
    skillSequence: undefined
  };
  if (opts.rootId != null) unit.rootId = opts.rootId;
  if (opts.heroId != null) unit.heroId = opts.heroId;
  if (opts.instanceId != null) unit.instanceId = opts.instanceId;
  if (opts.isNaruto) unit.isNaruto = true;
  if (opts.isCommemSusanooSasuke) unit.isCommemSusanooSasuke = true;
  unit.gearPower = gen.pick([0, 500, 1000]);
  unit.gender = gen.chance(0.5) ? 'M' : 'F';
  unit.skills = opts.skills || [gen.pick(directIds)];
  if (opts.extraSkill) unit.skills.push(opts.extraSkill);
  if (opts.statuses) unit.statuses = opts.statuses;
  if (opts.nextTurnDebtPct != null) unit.nextTurnDebtPct = opts.nextTurnDebtPct;
  delete unit.skillSequence;
  return unit;
}

function generateScenario(seed) {
  const gen = makeGen(seed);
  const teamSize = () => gen.pick([1, 1, 1, 3, 3, 5, 5]);
  const aSize = teamSize();
  const eSize = teamSize();
  const duplicateMode = gen.int(9);
  const useSchedule = gen.chance(0.55);
  const allDeadOneSide = gen.chance(0.04);
  const allies = [];
  const enemies = [];
  const usedExplicitInstance = new Set();
  let uCounter = 0;
  const nextInstance = () => `u${++uCounter}`;

  const addUnit = (side, idx) => {
    const opts = {};
    const skills = [gen.pick(directIds)];
    // Include helper skills often to exercise type interactions.
    if (gen.chance(0.25)) skills.push(gen.pick(directIds));
    if (gen.chance(0.2)) skills.push(directId(gen.pick([0, 15, 16, 20, 31, 38])));
    opts.skills = skills;
    if (useSchedule) opts.instanceId = nextInstance();
    // Duplicate / evolution-stage patterns.
    if (duplicateMode === 0 && side === 'allies' && idx === 1) {
      opts.id = allies[0]?.id;
      opts.heroId = allies[0]?.heroId;
      opts.rootId = allies[0]?.rootId;
    }
    if (duplicateMode === 1 && side === 'enemies' && idx === 0 && allies.length > 0) {
      opts.id = allies[0].id;
      opts.heroId = allies[0].heroId;
      opts.rootId = allies[0].rootId;
    }
    if (duplicateMode === 2 && side === 'allies' && idx === 1) {
      opts.id = `evo_${seed}`;
      opts.heroId = `evo_${seed}`;
      opts.rootId = `evo_${seed}`;
      opts.power = gen.pick([100, 500, 1000]);
    }
    if (duplicateMode === 2 && side === 'enemies' && idx === 0) {
      opts.id = `evo_${seed}`;
      opts.heroId = `evo_${seed}`;
      opts.rootId = `evo_${seed}`;
      opts.power = gen.pick([1000, 5000]);
    }
    // Naruto / commemorative Sasuke markers for passive type 42.
    if (gen.chance(0.12)) {
      if (side === 'allies' && idx === 0) opts.isCommemSusanooSasuke = true;
      if (side === 'allies' && idx === 1) { opts.isNaruto = true; opts.skills = [directId(42), ...opts.skills]; }
    }
    // Revival setup.
    if (gen.chance(0.15) && idx > 0) {
      opts.power = 0;
      opts.skills = [gen.pick([directId(19), directId(20)])];
    }
    if (allDeadOneSide && side === 'enemies') opts.power = 0;
    // Initial statuses.
    const statuses = {};
    if (gen.chance(0.3)) {
      const count = 1 + gen.int(2);
      for (let i = 0; i < count; i++) {
        const st = gen.pick(statusNames);
        statuses[st] = statusEntry(st, gen, gen.pick(directIds));
      }
    }
    if (Object.keys(statuses).length) opts.statuses = statuses;
    if (gen.chance(0.1)) opts.nextTurnDebtPct = gen.pick([10, 25, 40, 60]);
    return makeUnit(gen, side, idx, opts);
  };

  for (let i = 0; i < aSize; i++) allies.push(addUnit('allies', i));
  for (let i = 0; i < eSize; i++) enemies.push(addUnit('enemies', i));
  if (duplicateMode === 0 && allies.length >= 2) {
    allies[1].id = allies[0].id;
    allies[1].heroId = allies[0].heroId;
    allies[1].rootId = allies[0].rootId;
  }
  if (duplicateMode === 1 && allies.length >= 1 && enemies.length >= 1) {
    enemies[0].id = allies[0].id;
    enemies[0].heroId = allies[0].heroId;
    enemies[0].rootId = allies[0].rootId;
  }

  const maxRounds = 1 + gen.int(6);
  let schedule = null;
  if (useSchedule) {
    schedule = [];
    for (let r = 1; r <= maxRounds; r++) {
      for (const u of allies) {
        if (gen.chance(0.7)) schedule.push({ round: r, side: 'allies', unitId: u.instanceId, skillId: gen.pick(u.skills) });
      }
      for (const u of enemies) {
        if (gen.chance(0.7)) schedule.push({ round: r, side: 'enemies', unitId: u.instanceId, skillId: gen.pick(u.skills) });
      }
    }
    // Occasionally add a missing actor to test invalid references.
    if (gen.chance(0.15)) schedule.push({ round: 1 + gen.int(maxRounds), side: gen.chance(0.5) ? 'allies' : 'enemies', unitId: 'ghost_missing', skillId: gen.pick(directIds) });
  }

  return {
    allies,
    enemies,
    schedule,
    maxRounds,
    _meta: { teamSizes: `${aSize}v${eSize}`, duplicateMode, useSchedule, allDeadOneSide }
  };
}

function findBadNumber(value, pathName = 'root', out = []) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) out.push(`${pathName}=${value}`);
    return out;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => findBadNumber(v, `${pathName}[${i}]`, out));
    return out;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) findBadNumber(v, `${pathName}.${k}`, out);
  }
  return out;
}

function validateRun(scenario, result, meta = {}) {
  const issues = [];
  const add = msg => { if (!issues.includes(msg)) issues.push(msg); };
  if (!result || result.status !== 'EXPERIMENTAL_ONLY') { add('run did not return EXPERIMENTAL_ONLY'); return issues; }
  const rounds = result.rounds || [];
  const maxRounds = scenario.maxRounds ?? 10;
  if (rounds.length > maxRounds) add(`rounds ${rounds.length} exceeded maxRounds ${maxRounds}`);
  if (rounds.length < 1) add('no rounds completed');
  if (result.outcome == null) add('missing outcome');

  // Finite numbers everywhere in final state / initial / events / rngLog.
  const badFinal = findBadNumber(result.finalState, 'finalState');
  if (badFinal.length) add(`non-finite finalState numbers: ${badFinal.slice(0, 3).join(', ')}`);
  const badEvents = findBadNumber(result.events, 'events');
  if (badEvents.length) add(`non-finite event numbers: ${badEvents.slice(0, 3).join(', ')}`);

  // Final-state invariants: non-negative finite BP and alive/dead consistency.
  const finalUnits = [...(result.finalState.allies || []), ...(result.finalState.enemies || [])];
  for (const u of finalUnits) {
    if (!Number.isFinite(Number(u.power))) add(`unit ${u.instanceId} power is not finite`);
    if (Number(u.power) < 0) add(`unit ${u.instanceId} has negative BP ${u.power}`);
    if (u.alive === true && !(Number(u.power) > 0)) add(`unit ${u.instanceId} alive=true with BP ${u.power}`);
    if (u.alive === false && Number(u.power) > 0) add(`unit ${u.instanceId} alive=false with positive BP ${u.power}`);
  }

  const validIds = new Set(finalUnits.map(u => String(u.instanceId)));
  const events = result.events || [];

  // Event identity/target references must be valid, except explicit missing-actor skips.
  for (const ev of events) {
    // action.skipped may refer to a missing scheduled actor or an action after battle end.
    const isSkippedAction = ev.kind === 'action.skipped';
    for (const field of ['unitId', 'target', 'targetUnitId', 'targetInstanceId', 'unit']) {
      if (ev[field] == null) continue;
      if (isSkippedAction && field === 'unitId') continue;
      if (!validIds.has(String(ev[field]))) add(`invalid ${field} ${ev[field]} in ${ev.kind}`);
    }
  }

  // Duplicate direct actions: at most one scheduled/direct result per instance per round.
  const directActions = new Map();
  for (const ev of events) {
    if (ev.kind !== 'skill.action.result' || ev.isTrigger) continue;
    const key = `${ev.round}|${ev.unitId}`;
    if (directActions.has(key)) add(`duplicate direct action for ${ev.unitId} in round ${ev.round}`);
    directActions.set(key, ev.skillId);
  }
  // Scheduled duplicate in input is not generated; check result duplicates by round/unit/skill.
  const exactActions = new Set();
  for (const ev of events) {
    if (ev.kind !== 'skill.action.result' || ev.isTrigger) continue;
    const key = `${ev.round}|${ev.side}|${ev.unitId}|${ev.skillId}`;
    if (exactActions.has(key)) add(`duplicate identical direct action ${key}`);
    exactActions.add(key);
  }

  // Per-action validation: unsupported/blocked/skipped must not consume RNG or mutate state unexpectedly.
  const attemptedSeqByRoundUnit = new Map();
  for (const ev of events) {
    if (ev.kind === 'skill.action.attempted') {
      attemptedSeqByRoundUnit.set(`${ev.round}|${ev.unitId}|${ev.isTrigger ? 't' : 'd'}`, ev);
    }
  }
  for (let i = 0; i < events.length; i++) {
    const res = events[i];
    if (res.kind !== 'skill.action.result') continue;
    const att = attemptedSeqByRoundUnit.get(`${res.round}|${res.unitId}|${res.isTrigger ? 't' : 'd'}`);
    if (!att) { add(`result without attempted for ${res.unitId} round ${res.round}`); continue; }
    const between = events.filter(e => e.seq > att.seq && e.seq < res.seq);
    if (res.outcome === 'unsupported') {
      if (between.some(e => e.kind === 'skill.experimental.roll' || e.kind === 'skill.experimental.action' || e.kind === 'buff.apply' || e.kind === 'buff.remove')) {
        add(`unsupported skill ${res.skillId} consumed RNG or mutated state`);
      }
    }
    if (res.outcome === 'blocked' && ['seal', 'silence', 'ninjutsuDisabled', 'ninjutsuNegated'].includes(res.blockedBy)) {
      const bad = between.filter(e => e.kind === 'skill.experimental.roll' || e.kind === 'skill.experimental.action' || e.kind === 'buff.apply' || (e.kind === 'buff.remove' && !(res.blockedBy === 'ninjutsuNegated' && e.status === 'ninjutsuNegated')));
      if (bad.length) add(`blocked skill ${res.skillId} consumed RNG or mutated state (${bad.map(e => e.kind).join(',')})`);
      if (between.some(e => e.kind === 'buff.remove' && (e.status === 'copiedNinjutsu' || (res.blockedBy !== 'ninjutsuNegated' && e.status === res.blockedBy)))) {
        add(`blocked skill ${res.skillId} consumed protected status`);
      }
    }
    // copiedNinjutsu is consumed only when the copied skill actually executes (triggered true).
    // Activation blocked/skipped/unsupported before execution must preserve it.
    if ((res.outcome === 'skipped' || res.outcome === 'unsupported') && res.triggered === false && between.some(e => e.kind === 'buff.remove' && e.status === 'copiedNinjutsu')) {
      add(`skipped/unsupported skill ${res.skillId} consumed copiedNinjutsu`);
    }
    if (res.outcome === 'blocked' && ['seal', 'silence', 'ninjutsuDisabled', 'ninjutsuNegated'].includes(res.blockedBy) && between.some(e => e.kind === 'buff.remove' && e.status === 'copiedNinjutsu')) {
      add(`blocked skill ${res.skillId} consumed copiedNinjutsu`);
    }
  }

  // No infinite trigger loops / guard exhaustion.
  if (events.some(e => e.kind === 'trigger.queue_guard')) add('trigger queue guard reached');
  if (result.summary?.duplicateTriggersSkipped < 0) add('negative duplicate trigger count');
  if ((result.triggerLog || []).length > 500) add('trigger log exceeded 500 entries');
  if (result.actionCounters.attempted < 0 || result.actionCounters.applied < 0 || result.actionCounters.blocked < 0) add('negative action counter');

  // No mutation of scenario input.
  if (meta.inputSnapshot && JSON.stringify(meta.inputSnapshot) !== JSON.stringify(scenario)) add('scenario input was mutated');

  return issues;
}

function cloneScenario(scenario) { return structuredClone(scenario); }

// Determinism check: identical input and seed must produce identical result.
function checkDeterminism(scenario, seed, type13Model) {
  const s1 = cloneScenario(scenario);
  const s2 = cloneScenario(scenario);
  const inputSnapshot = cloneScenario(scenario);
  const run1 = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed, type13Model });
  const r1 = new BattleSimulator(run1.engine).run(s1);
  const historySnapshot = JSON.stringify({ events: r1.events, finalState: r1.finalState, rounds: r1.rounds, rngLog: r1.rngLog, triggerLog: r1.triggerLog });
  const run2 = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed, type13Model });
  const r2 = new BattleSimulator(run2.engine).run(s2);
  const issues = [];
  const after = JSON.stringify({ events: r1.events, finalState: r1.finalState, rounds: r1.rounds, rngLog: r1.rngLog, triggerLog: r1.triggerLog });
  if (historySnapshot !== after) issues.push('historical events/results mutated after a second run');
  if (JSON.stringify(s1) !== JSON.stringify(s2)) issues.push('scenario inputs diverged');
  if (JSON.stringify(inputSnapshot) !== JSON.stringify(scenario)) issues.push('scenario input mutated by run');
  if (r1.outcome !== r2.outcome) issues.push('different outcome for identical seed');
  if (JSON.stringify(r1.finalState) !== JSON.stringify(r2.finalState)) issues.push('different finalState for identical seed');
  if (JSON.stringify(r1.events) !== JSON.stringify(r2.events)) issues.push('different events for identical seed');
  if (JSON.stringify(r1.rngLog) !== JSON.stringify(r2.rngLog)) issues.push('different rngLog for identical seed');
  return { issues, r1, inputSnapshot };
}

function minimizeScenario(scenario, seed, type13Model, knownIssues) {
  // Greedy minimization preserving the same invariant failure(s).
  let best = cloneScenario(scenario);
  best._meta = undefined;
  const stillFails = cand => {
    try {
      const run = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed, type13Model });
      const r = new BattleSimulator(run.engine).run(cloneScenario(cand));
      const issues = validateRun(cand, r, {});
      return knownIssues.some(k => issues.some(x => x.includes(k) || k.includes(x)));
    } catch { return false; }
  };
  if (!stillFails(best)) return best;
  // Reduce maxRounds.
  for (let mr = 1; mr < (best.maxRounds ?? 10); mr++) {
    const cand = { ...best, maxRounds: mr };
    if (stillFails(cand)) { best = cand; break; }
  }
  // Remove team members.
  for (const side of ['allies', 'enemies']) {
    let changed = true;
    while (changed && best[side].length > 1) {
      changed = false;
      for (let i = best[side].length - 1; i >= 0; i--) {
        if (best[side].length <= 1) break;
        const cand = { ...best, [side]: best[side].filter((_, idx) => idx !== i) };
        // Drop schedule actions referencing removed units.
        const remaining = new Set([...cand.allies, ...cand.enemies].map(u => u.instanceId ?? u.id));
        if (cand.schedule) cand.schedule = cand.schedule.filter(a => a.unitId === 'ghost_missing' || remaining.has(a.unitId));
        if (stillFails(cand)) { best = cand; changed = true; break; }
      }
    }
  }
  // Remove schedule entries.
  if (best.schedule) {
    let changed = true;
    while (changed && best.schedule.length > 1) {
      changed = false;
      for (let i = best.schedule.length - 1; i >= 0; i--) {
        const cand = { ...best, schedule: best.schedule.filter((_, idx) => idx !== i) };
        if (stillFails(cand)) { best = cand; changed = true; break; }
      }
    }
  }
  // Remove statuses where possible.
  for (const side of ['allies', 'enemies']) {
    best[side] = best[side].map(u => {
      if (!u.statuses) return u;
      const statuses = { ...u.statuses };
      for (const key of Object.keys(statuses)) {
        const candU = { ...u, statuses: Object.fromEntries(Object.entries(statuses).filter(([k]) => k !== key)) };
        const cand = { ...best, [side]: best[side].map(x => x === u ? candU : x) };
        if (stillFails(cand)) { u = candU; delete statuses[key]; }
      }
      return u;
    });
  }
  return best;
}

const summary = {
  schema: 'skill-effect-recovery-02.1/stress-test-results/v1',
  generatedAt: new Date().toISOString(),
  mode: 'EXPERIMENTAL_ONLY',
  count: COUNT,
  seedRange: { from: BASE_SEED, to: BASE_SEED + COUNT - 1 },
  invariants: [
    'no NaN or Infinity values',
    'no unintended negative BP',
    'no unintended duplicate actions',
    'no invalid target references',
    'no unintended status/RNG consumption',
    'no infinite trigger loops',
    'consistent alive/dead state',
    'historical events not mutated',
    'identical inputs and seeds produce identical results'
  ],
  categories: {},
  results: { passed: 0, failed: 0 },
  failedSeeds: []
};

const failedSeeds = [];
for (let i = 0; i < COUNT; i++) {
  const seed = BASE_SEED + i;
  const scenario = generateScenario(seed);
  const meta = scenario._meta;
  delete scenario._meta;
  const type13Model = (seed % 2 === 0) ? 'A' : 'B';
  if (!summary.categories.teamSizes) summary.categories.teamSizes = {};
  summary.categories.teamSizes[meta.teamSizes] = (summary.categories.teamSizes[meta.teamSizes] || 0) + 1;
  if (meta.duplicateMode === 0) summary.categories.sameTeamDuplicate = (summary.categories.sameTeamDuplicate || 0) + 1;
  if (meta.duplicateMode === 1) summary.categories.opposingTeamDuplicate = (summary.categories.opposingTeamDuplicate || 0) + 1;
  if (meta.duplicateMode === 2) summary.categories.evolutionStageDuplicate = (summary.categories.evolutionStageDuplicate || 0) + 1;
  if (meta.useSchedule) summary.categories.scheduledScenarios = (summary.categories.scheduledScenarios || 0) + 1;
  else summary.categories.automaticScenarios = (summary.categories.automaticScenarios || 0) + 1;
  if (meta.allDeadOneSide) summary.categories.zeroPowerSideScenarios = (summary.categories.zeroPowerSideScenarios || 0) + 1;
  if (seed % 2 === 0) summary.categories.modelA = (summary.categories.modelA || 0) + 1;
  else summary.categories.modelB = (summary.categories.modelB || 0) + 1;

  let issues = [];
  try {
    const det = checkDeterminism(scenario, seed, type13Model);
    issues.push(...det.issues);
    issues.push(...validateRun(scenario, det.r1, { inputSnapshot: det.inputSnapshot }));
  } catch (e) {
    issues.push(`exception: ${String(e)}`);
  }
  if (issues.length === 0) {
    summary.results.passed++;
  } else {
    summary.results.failed++;
    let minimized = null;
    try { minimized = minimizeScenario(scenario, seed, type13Model, issues); } catch (e) { minimized = { error: String(e) }; }
    const failure = { seed, type13Model, issues: [...new Set(issues)], scenario, minimizedScenario: minimized };
    failedSeeds.push(failure);
    if (failedSeeds.length <= 25) console.error(`FAIL seed=${seed}: ${failure.issues.join('; ')}`);
  }
  if ((i + 1) % 2000 === 0) console.error(`stress progress ${i + 1}/${COUNT}`);
}

summary.failedSeeds = failedSeeds.map(f => f.seed);
summary.results.historicalMutationDetected = failedSeeds.filter(f => f.issues.some(x => /mutated/.test(x))).length;
summary.results.nonDeterministic = failedSeeds.filter(f => f.issues.some(x => /different|diverged/.test(x))).length;
summary.results.statusConsumptionViolations = failedSeeds.filter(f => f.issues.some(x => /consumed|RNG|mutated state/.test(x))).length;
summary.results.triggerLoopViolations = failedSeeds.filter(f => f.issues.some(x => /trigger/i.test(x))).length;
summary.results.invalidTargetViolations = failedSeeds.filter(f => f.issues.some(x => /invalid|target/i.test(x))).length;
summary.results.duplicateActionViolations = failedSeeds.filter(f => f.issues.some(x => /duplicate/i.test(x))).length;

fs.writeFileSync(path.join(ROOT, 'STRESS_TEST_RESULTS.json'), JSON.stringify(summary, null, 2) + '\n');
fs.writeFileSync(path.join(ROOT, 'FAILED_SEEDS.json'), JSON.stringify({
  schema: 'skill-effect-recovery-02.1/failed-seeds/v1',
  generatedAt: summary.generatedAt,
  count: COUNT,
  seedRange: summary.seedRange,
  failedCount: failedSeeds.length,
  failedSeeds: summary.failedSeeds,
  failures: failedSeeds
}, null, 2) + '\n');
console.log(JSON.stringify({ count: COUNT, seedRange: summary.seedRange, results: summary.results, failedSeeds: summary.failedSeeds.slice(0, 10), categories: summary.categories }, null, 2));
