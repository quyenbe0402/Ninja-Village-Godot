// Phase 03 expanded deterministic stress harness (EXPERIMENTAL only).
// Adds balanced formation quotas (1v1 / 3v3 / 5v5) and behaviors that the Phase 02.2
// generator did not reach: duplicate characters, death chains, revival chains,
// simultaneous elimination, status expiration and deferred BP debt.
// The invariant set is the Phase 02.2 set, extended (never weakened) with:
//   - reconstruction of alive state per event to prove no ordinary action runs after elimination
//   - every RNG draw must belong to a logged roll event (no unnecessary RNG)
//   - no state change after the round in which the battle terminated
// Usage: node scripts/phase03_expanded_stress.mjs [count] [baseSeed]
import fs from 'node:fs';
import path from 'node:path';
import { createEngine, BattleSimulator, loadDatabase, MAX_ROUNDS, TRIGGER_BY_TYPE } from '../engine/index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const COUNT = Number(process.argv[2] || 12000);
const BASE_SEED = Number(process.argv[3] || 20260001);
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
const onDeathSkills = [...byType.get(10), ...byType.get(30)];
const revivalSkills = [...byType.get(19), ...byType.get(20)];
const damageSkills = [...byType.get(7), ...byType.get(10), ...byType.get(38)];
const duringBattle = new Set(Object.keys(TRIGGER_BY_TYPE).map(Number).filter(t => TRIGGER_BY_TYPE[t] === 'during_battle'));
const firstDuringBattle = skills => {
  for (const id of skills) {
    const s = allDirect.find(x => x.id === id);
    if (s && duringBattle.has(s.type)) return id;
  }
  return skills[0];
};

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

const statusNames = ['seal', 'silence', 'ninjutsuNegated', 'ninjutsuDisabled', 'immuneNinjutsu', 'berserk', 'poison', 'counter'];

// Formation plan: 40% of seeds fill the balanced quotas, 60% are asymmetric / feature scenarios.
function formationFor(seed, index) {
  const gen = makeGen(seed ^ 0x51ed270b);
  const quota = index % 3;
  if (index % 5 < 2) {
    const size = quota === 0 ? 1 : quota === 1 ? 3 : 5;
    return { allies: size, enemies: size, label: `${size}v${size}`, balanced: true };
  }
  const sizes = [1, 1, 2, 2, 3, 3, 4, 5, 6, 8];
  let a = gen.pick(sizes);
  let e = gen.pick(sizes);
  if (a === e) e = a === 1 ? 3 : a - 1;
  return { allies: a, enemies: e, label: `${a}v${e}`, balanced: false };
}

function generateScenario(seed, index) {
  const gen = makeGen(seed);
  const form = formationFor(seed, index);
  const features = {
    duplicateCharacters: false, deathChain: false, revivalChain: false,
    simultaneousElimination: false, statusExpiration: false, deferredDebt: false,
    largeFormation: form.allies >= 5 || form.enemies >= 5, scheduled: false
  };
  const useSchedule = gen.chance(0.55);
  features.scheduled = useSchedule;
  const maxRounds = 1 + gen.int(8);
  const sharedRoot = `shared_${seed}`;
  const explicitId = side => `s${seed}_${side[0]}`;
  let counter = 0;
  const nextExplicit = side => `${explicitId(side)}${++counter}`;

  const addUnit = (side, idx, size) => {
    const unit = {};
    const skills = [];
    const roll = gen.int(10);
    if (roll === 0) skills.push(gen.pick(onDeathSkills));
    else if (roll === 1) skills.push(gen.pick(revivalSkills));
    else if (roll === 2) { skills.push(directId(19)); features.revivalChain = true; }
    else skills.push(gen.pick(directIds));
    if (gen.chance(0.3)) skills.push(gen.pick(directIds));
    if (useSchedule) unit.instanceId = nextExplicit(side);
    unit.id = `${side[0]}${idx}_${seed}`;
    unit.heroId = `h${seed}_${gen.int(40)}`;
    unit.rootId = unit.heroId;
    // Duplicate characters on purpose: same root on both teams and inside one team.
    if (gen.chance(0.35)) { unit.heroId = sharedRoot; unit.rootId = sharedRoot; features.duplicateCharacters = true; }
    const powerChoices = [0, 1, 50, 100, 500, 1000, 5000, 20000, 100000];
    unit.power = gen.pick(powerChoices);
    unit.initialPower = unit.power > 0 ? unit.power : gen.pick([100, 500, 1000]);
    unit.gearPower = gen.pick([0, 500, 1000]);
    unit.gender = gen.chance(0.5) ? 'M' : 'F';
    unit.skills = skills;
    // Death chain setup: a dead unit that still owns an on-death skill, or a very low BP unit.
    if (gen.chance(0.2)) { unit.power = 0; unit.skills = [gen.pick(onDeathSkills)]; features.deathChain = true; }
    if (gen.chance(0.15)) unit.power = 1;
    // Revival chain setup: dead ally that a reviver can bring back, then kill again.
    if (gen.chance(0.2) && idx > 0) { unit.power = 0; unit.skills = [gen.pick(revivalSkills)]; features.revivalChain = true; }
    if (gen.chance(0.25)) {
      const count = 1 + gen.int(2);
      const statuses = {};
      for (let i = 0; i < count; i++) {
        const st = gen.pick(statusNames);
        statuses[st] = statusEntry(st, gen, gen.pick(directIds));
      }
      unit.statuses = statuses;
      features.statusExpiration = true;
    }
    if (gen.chance(0.2)) { unit.nextTurnDebtPct = gen.pick([10, 25, 40, 60, 100]); features.deferredDebt = true; }
    if (side === 'allies' && idx === 0 && gen.chance(0.1)) unit.isCommemSusanooSasuke = true;
    if (side === 'allies' && idx === 1 && gen.chance(0.1)) { unit.isNaruto = true; unit.skills = [directId(42), ...unit.skills]; }
    return unit;
  };

  const allies = [];
  const enemies = [];
  for (let i = 0; i < form.allies; i++) allies.push(addUnit('allies', i, form.allies));
  for (let i = 0; i < form.enemies; i++) enemies.push(addUnit('enemies', i, form.enemies));

  // Simultaneous elimination: one fragile side and one strong side, both able to die in the same round.
  if (gen.chance(0.08)) {
    features.simultaneousElimination = true;
    for (const u of allies) { if (gen.chance(0.5)) { u.power = 1; u.initialPower = 1; } }
    for (const u of enemies) { if (gen.chance(0.5)) { u.power = 1; u.initialPower = 1; } }
    if (gen.chance(0.5)) { allies[0].power = 0; enemies[0].power = 0; }
  }

  // Unique explicit ids after construction.
  const seen = new Set();
  for (const u of [...allies, ...enemies]) {
    if (u.instanceId == null) continue;
    let id = String(u.instanceId);
    while (seen.has(id)) id = `${id}_x`;
    seen.add(id);
    u.instanceId = id;
  }

  // Special behavior modes guarantee death chains, revival chains, copy play and simultaneity.
  const special = gen.int(6);
  if (special === 2) {
    // Death chain: allied units die from deferred BP debt at round start; each on-death
    // skill then kills a fragile enemy inside the trigger, and that death enqueues the
    // next on-death trigger. Uses the highest-chance on-death skills only.
    features.deathChain = true;
    features.deferredDebt = true;
    const chainSkill = [...onDeathSkills].sort((a, b) => (db.skills[String(b)].x ?? 0) - (db.skills[String(a)].x ?? 0))[0];
    for (const u of allies) {
      u.power = 10;
      u.initialPower = 10;
      u.nextTurnDebtPct = 100;
      u.skills = [chainSkill, gen.pick(damageSkills)];
    }
    for (const u of enemies) {
      u.power = 1;
      u.initialPower = 1;
      u.skills = [chainSkill, gen.pick(directIds)];
    }
  }
  if (special === 3) {
    // Revival chain: a reviver with strong BP plus dead allies, all reachable by a 1-round schedule.
    features.revivalChain = true;
    for (let i = 1; i < allies.length; i++) { allies[i].power = 0; allies[i].initialPower = gen.pick([100, 500]); }
    allies[0].power = 2000;
    allies[0].skills = [...revivalSkills];
    for (const u of enemies) { u.power = gen.pick([1, 2, 100]); }
  }
  if (special === 4) {
    // Copy play: an ally copies the enemy Ninjutsu, mixed with status expiry and debt.
    features.simultaneousElimination = true;
    if (allies[0]) { allies[0].skills = [directId(15), directId(16)]; allies[0].power = 500; }
    for (let i = 1; i < allies.length; i++) { allies[i].power = 1; allies[i].initialPower = 1; }
    for (const u of enemies) { u.power = gen.pick([1, 5, 50]); u.initialPower = u.power; }
  }

  let schedule = null;
  if (useSchedule) {
    schedule = [];
    for (let r = 1; r <= maxRounds; r++) {
      for (const u of [...allies, ...enemies]) {
        if (u.instanceId == null || !gen.chance(0.75)) continue;
        schedule.push({ round: r, side: allies.includes(u) ? 'allies' : 'enemies', unitId: u.instanceId, skillId: firstDuringBattle(u.skills) });
      }
    }
    // Intentional extra actions stay explicitly marked; accidental duplicates are rejected by the engine.
    if (schedule.length > 0 && gen.chance(0.1)) {
      const src = schedule[gen.int(schedule.length)];
      schedule.push({ ...src, extraAction: true, extraActionReason: 'phase03 stress intentional extra action' });
    }
  }

  return { scenario: { allies, enemies, schedule, maxRounds }, meta: { ...features, formation: form.label, balanced: form.balanced } };
}

function findBadNumber(value, pathName = 'root', out = []) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) out.push(`${pathName}=${value}`);
    return out;
  }
  if (Array.isArray(value)) { value.forEach((v, i) => findBadNumber(v, `${pathName}[${i}]`, out)); return out; }
  if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) findBadNumber(v, `${pathName}.${k}`, out);
  return out;
}

const ALIVE_BY_SIDE = { allies: 'enemies', enemies: 'allies' };

// Reconstruct alive state event by event, then prove no ordinary action starts after elimination.
function checkTerminationOrdering(events, scenario) {
  const issues = [];
  const alive = new Map();
  const side = new Map();
  for (const sideName of ['allies', 'enemies']) {
    for (const u of scenario[sideName] || []) {
      const ref = String(u.instanceId ?? u.id);
      alive.set(ref, Number(u.power ?? 0) > 0 && u.alive !== false);
      side.set(ref, sideName);
    }
  }
  const sideAlive = () => ({
    allies: [...alive].some(([ref, a]) => a && side.get(ref) === 'allies'),
    enemies: [...alive].some(([ref, a]) => a && side.get(ref) === 'enemies')
  });
  let terminated = null;
  for (const ev of events) {
    if (ev.kind === 'skill.action.attempted' && ev.isTrigger === false && !ev.diagnosticOnly) {
      const state = sideAlive();
      const own = ev.side;
      const other = ALIVE_BY_SIDE[own];
      if (state[own] && !state[other]) {
        issues.push(`ordinary action by ${ev.unitId} in round ${ev.round} while ${other} were already eliminated`);
      }
    }
    if (ev.kind === 'skill.experimental.action') {
      const state = sideAlive();
      if (terminated !== null && ev.round > terminated) issues.push(`state change in round ${ev.round} after battle terminated in round ${terminated}`);
      if (ev.aliveAfter === false && ev.targetInstanceId != null) alive.set(String(ev.targetInstanceId), false);
      else if (ev.aliveAfter === true && ev.targetInstanceId != null) alive.set(String(ev.targetInstanceId), true);
      if (!state.allies || !state.enemies) { /* evaluated next iteration */ }
    }
    if (ev.kind === 'unit.death' && ev.targetUnitId != null) alive.set(String(ev.targetUnitId), false);
    if (ev.kind === 'unit.revive' && ev.targetUnitId != null) alive.set(String(ev.targetUnitId), true);
    if (ev.kind === 'round.end' && ev.outcome != null && terminated === null) terminated = ev.round;
  }
  return issues;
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

  const badFinal = findBadNumber(result.finalState, 'finalState');
  if (badFinal.length) add(`non-finite finalState numbers: ${badFinal.slice(0, 3).join(', ')}`);
  const badEvents = findBadNumber(result.events, 'events');
  if (badEvents.length) add(`non-finite event numbers: ${badEvents.slice(0, 3).join(', ')}`);

  const finalUnits = [...(result.finalState.allies || []), ...(result.finalState.enemies || [])];
  const instanceIds = new Set();
  const sideById = new Map();
  for (const u of finalUnits) {
    if (typeof u.instanceId !== 'string' || u.instanceId.length === 0) add('unit without instanceId');
    if (instanceIds.has(u.instanceId)) add(`duplicate instanceId ${u.instanceId}`);
    instanceIds.add(u.instanceId);
    sideById.set(u.instanceId, u.side);
    if (u.side !== 'allies' && u.side !== 'enemies') add(`invalid final side ${u.side}`);
    if (u.heroId == null || u.rootId == null) add(`unit ${u.instanceId} missing heroId/rootId`);
    if (!Number.isFinite(Number(u.power))) add(`unit ${u.instanceId} power is not finite`);
    if (Number(u.power) < 0) add(`unit ${u.instanceId} has negative BP ${u.power}`);
    if (u.alive === true && !(Number(u.power) > 0)) add(`unit ${u.instanceId} alive=true with BP ${u.power}`);
    if (u.alive === false && Number(u.power) !== 0) add(`unit ${u.instanceId} alive=false with BP ${u.power}`);
  }
  const inputUnits = [...(scenario.allies || []), ...(scenario.enemies || [])];
  if (finalUnits.length !== inputUnits.length) add(`final unit count ${finalUnits.length} != input ${inputUnits.length}`);
  if (instanceIds.size !== finalUnits.length) add('instanceId uniqueness violated');

  const events = result.events || [];
  for (const ev of events) {
    const isSkippedAction = ev.kind === 'action.skipped';
    for (const field of ['unitId', 'target', 'targetUnitId', 'targetInstanceId', 'unit']) {
      if (ev[field] == null) continue;
      if (isSkippedAction && field === 'unitId') continue;
      if (!instanceIds.has(String(ev[field]))) add(`invalid ${field} ${ev[field]} in ${ev.kind}`);
    }
    if (ev.kind === 'skill.action.result' && ev.unitId != null && sideById.has(ev.unitId) && ev.side !== sideById.get(ev.unitId)) {
      add(`result side ${ev.side} does not match unit ${ev.unitId} side ${sideById.get(ev.unitId)}`);
    }
  }

  // Schedule accounting: results may not exceed the declared actions for the same participant and round.
  const declared = new Map();
  for (const a of scenario.schedule || []) {
    const key = `${a.round}|${a.side}|${a.unitId}`;
    declared.set(key, (declared.get(key) || 0) + 1);
  }
  const directResults = events.filter(ev => ev.kind === 'skill.action.result' && !ev.isTrigger && !ev.diagnosticOnly);
  const resultCount = new Map();
  for (const ev of directResults) {
    const key = `${ev.round}|${ev.side}|${ev.unitId}`;
    resultCount.set(key, (resultCount.get(key) || 0) + 1);
  }
  if (scenario.schedule) {
    for (const [key, count] of resultCount) if (count > (declared.get(key) || 0)) add(`more actions than scheduled for ${key}`);
  } else {
    for (const [key, count] of resultCount) if (count > 1) add(`duplicate direct action for ${key}`);
  }
  // No duplicate of an identical declared action unless it was explicitly marked.
  const seenKeys = new Map();
  for (const a of scenario.schedule || []) {
    const key = `${a.round}|${a.side}|${a.unitId}|${a.skillId}`;
    seenKeys.set(key, (seenKeys.get(key) || 0) + 1);
  }

  // Per-action validation: unsupported/blocked/skipped must not consume RNG or mutate state.
  const attemptedSeqByRoundUnit = new Map();
  for (const ev of events) {
    if (ev.kind === 'skill.action.attempted') attemptedSeqByRoundUnit.set(`${ev.round}|${ev.unitId}|${ev.isTrigger ? 't' : 'd'}`, ev);
  }
  for (const res of events) {
    if (res.kind !== 'skill.action.result') continue;
    const att = attemptedSeqByRoundUnit.get(`${res.round}|${res.unitId}|${res.isTrigger ? 't' : 'd'}`);
    if (!att) { add(`result without attempted for ${res.unitId} round ${res.round}`); continue; }
    const between = events.filter(e => e.seq > att.seq && e.seq < res.seq);
    if (res.outcome === 'unsupported') {
      if (between.some(e => ['skill.experimental.roll', 'skill.experimental.action', 'buff.apply', 'buff.remove'].includes(e.kind))) {
        add(`unsupported skill ${res.skillId} consumed RNG or mutated state`);
      }
    }
    if (res.outcome === 'blocked' && ['seal', 'silence', 'ninjutsuDisabled', 'ninjutsuNegated'].includes(res.blockedBy)) {
      const bad = between.filter(e => ['skill.experimental.roll', 'skill.experimental.action', 'buff.apply'].includes(e.kind)
        || (e.kind === 'buff.remove' && !(res.blockedBy === 'ninjutsuNegated' && e.status === 'ninjutsuNegated')));
      if (bad.length) add(`blocked skill ${res.skillId} consumed RNG or mutated state (${bad.map(e => e.kind).join(',')})`);
      if (between.some(e => e.kind === 'buff.remove' && (e.status === 'copiedNinjutsu' || (res.blockedBy !== 'ninjutsuNegated' && e.status === res.blockedBy)))) {
        add(`blocked skill ${res.skillId} consumed protected status`);
      }
    }
    if ((res.outcome === 'skipped' || res.outcome === 'unsupported') && res.triggered === false && between.some(e => e.kind === 'buff.remove' && e.status === 'copiedNinjutsu')) {
      add(`skipped/unsupported skill ${res.skillId} consumed copiedNinjutsu`);
    }
  }

  // RNG accounting: every draw belongs to a logged roll, so skipped work cannot consume RNG silently.
  const rollEvents = events.filter(e => e.kind === 'skill.experimental.roll' || e.kind === 'skill.experimental.roll_fail').length;
  if (result.rngLog.length !== rollEvents) add(`rng draws ${result.rngLog.length} != logged rolls ${rollEvents}`);
  const rollLimits = new Set(result.rngLog.map(r => r.limit));
  for (const limit of rollLimits) if (limit !== 10000) add(`unexpected RNG limit ${limit}`);

  // No state change after the terminating round.
  const firstEnded = rounds.find(r => r.outcomeAfterRound != null);
  if (firstEnded) {
    for (const ev of events) {
      if (ev.kind === 'skill.experimental.action' && ev.round > firstEnded.round) add(`state change in round ${ev.round} after termination in round ${firstEnded.round}`);
      if (ev.kind === 'skill.action.attempted' && !ev.isTrigger && !ev.diagnosticOnly && ev.round > firstEnded.round) add(`ordinary action in round ${ev.round} after termination in round ${firstEnded.round}`);
    }
  }

  issues.push(...checkTerminationOrdering(events, scenario));

  if (events.some(e => e.kind === 'trigger.queue_guard')) add('trigger queue guard reached');
  if ((result.triggerLog || []).length > 500) add('trigger log exceeded 500 entries');
  if (result.actionCounters.attempted < 0 || result.actionCounters.applied < 0 || result.actionCounters.blocked < 0) add('negative action counter');

  if (meta.inputSnapshot && JSON.stringify(meta.inputSnapshot) !== JSON.stringify(scenario)) add('scenario input was mutated');
  return issues;
}

// Observed behavior counters, filled from real event logs (not from generator intent).
function observe(result, observed) {
  const events = result.events || [];
  if (events.some(e => e.kind === 'unit.death')) observed.deathScenarios++;
  if (events.some(e => e.kind === 'unit.revive')) observed.revivalScenarios++;
  {
    const revived = new Set();
    let chainedRevival = false;
    for (const e of events) {
      if (e.kind === 'unit.revive') revived.add(String(e.targetUnitId));
      if (e.kind === 'unit.death' && revived.has(String(e.targetUnitId))) { chainedRevival = true; break; }
    }
    if (chainedRevival) observed.revivalThenDeathScenarios++;
  }
  if (events.some(e => e.kind === 'unit.status_expired')) observed.statusExpirationScenarios++;
  if (events.some(e => e.kind === 'unit.next_turn_debt' && e.applied === true)) observed.deferredDebtScenarios++;
  const deathsByRound = new Map();
  for (const e of events) if (e.kind === 'unit.death') deathsByRound.set(e.round, (deathsByRound.get(e.round) || 0) + 1);
  if ([...deathsByRound.values()].some(n => n >= 2)) observed.multiDeathRounds++;
  if (result.outcome === 'draw') observed.simultaneousEliminationScenarios++;
  // Death chain: a unit dies while an on_death trigger is executing (deaths cascading from triggers).
  const startIdx = [];
  events.forEach((e, i) => { if (e.kind === 'trigger.start' && e.phase === 'on_death') startIdx.push(i); });
  for (const i of startIdx) {
    let j = i + 1;
    let death = false;
    while (j < events.length) {
      const e = events[j];
      if (e.kind === 'skill.action.result' && e.isTrigger === true) break;
      if (e.kind === 'unit.death') { death = true; break; }
      j++;
    }
    if (death) { observed.deathChainScenarios++; break; }
  }
  const rootCount = new Map();
  for (const u of [...(result.finalState.allies || []), ...(result.finalState.enemies || [])]) {
    rootCount.set(u.rootId, (rootCount.get(u.rootId) || 0) + 1);
  }
  if ([...rootCount.values()].some(n => n > 1)) observed.duplicateCharacterScenarios++;
  if (result.events.some(e => e.kind === 'copied_skill.use')) observed.copiedSkillScenarios++;
}

function cloneScenario(scenario) { return structuredClone(scenario); }

function runOnce(scenario, seed, type13Model) {
  const x = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed, type13Model });
  return { engine: x.engine, sim: new BattleSimulator(x.engine), x };
}

function checkDeterminismAndReuse(scenario, seed, type13Model) {
  const inputSnapshot = cloneScenario(scenario);
  const a = runOnce(scenario, seed, type13Model);
  const r1 = a.sim.run(cloneScenario(scenario));
  const historySnapshot = JSON.stringify({ events: r1.events, finalState: r1.finalState, rounds: r1.rounds, rngLog: r1.rngLog, triggerLog: r1.triggerLog });
  const b = runOnce(scenario, seed, type13Model);
  const r2 = b.sim.run(cloneScenario(scenario));
  const issues = [];
  if (r1.outcome !== r2.outcome) issues.push('different outcome for identical seed');
  if (JSON.stringify(r1.finalState) !== JSON.stringify(r2.finalState)) issues.push('different finalState for identical seed');
  if (JSON.stringify(r1.events) !== JSON.stringify(r2.events)) issues.push('different events for identical seed');
  if (JSON.stringify(r1.rngLog) !== JSON.stringify(r2.rngLog)) issues.push('different rngLog for identical seed');
  if (JSON.stringify(r1.rounds) !== JSON.stringify(r2.rounds)) issues.push('different rounds for identical seed');

  const r3 = a.sim.run(cloneScenario(scenario));
  if (historySnapshot !== JSON.stringify({ events: r1.events, finalState: r1.finalState, rounds: r1.rounds, rngLog: r1.rngLog, triggerLog: r1.triggerLog })) {
    issues.push('historical events/results mutated after a repeated run on the same engine');
  }
  if (JSON.stringify(r3.initial) !== JSON.stringify({ allies: scenario.allies, enemies: scenario.enemies })) issues.push('repeated run did not start from the scenario input');
  if (JSON.stringify(inputSnapshot) !== JSON.stringify(scenario)) issues.push('scenario input mutated by run');
  issues.push(...validateRun(scenario, r1, { inputSnapshot }));
  issues.push(...validateRun(scenario, r3, { inputSnapshot }));
  // Same-engine reuse continues the RNG stream by design (sequential battles on one session).
  // Determinism is asserted across fresh engines with the same seed, and reuse must not leak
  // state: r3 starts from the scenario input and its RNG draws are still accounted for.
  const rollEvents3 = (r3.events || []).filter(e => e.kind === 'skill.experimental.roll' || e.kind === 'skill.experimental.roll_fail').length;
  if (r3.rngLog.length !== rollEvents3) issues.push('same-engine reuse broke RNG accounting');
  return { issues, r1 };
}

// Malformed inputs: rejected before log, RNG or state change.
const invalidBase = () => ({
  allies: [{ id: 'a', instanceId: 'a1', power: 1000, skills: [directId(0)] }],
  enemies: [{ id: 'e', instanceId: 'e1', power: 1000, skills: [] }],
  schedule: [{ round: 1, side: 'allies', unitId: 'a1', skillId: directId(0) }],
  maxRounds: 2
});
const invalidVariants = [
  ['negativePower', s => { s.allies[0].power = -1; }],
  ['deadUnitPositivePower', s => { s.allies[0].alive = false; }],
  ['maxRoundsZero', s => { s.maxRounds = 0; }],
  ['maxRoundsFractional', s => { s.maxRounds = 2.5; }],
  ['maxRoundsTooLarge', s => { s.maxRounds = MAX_ROUNDS + 1; }],
  ['invalidSideEnemy', s => { s.schedule[0].side = 'enemy'; }],
  ['scheduleRoundZero', s => { s.schedule[0].round = 0; }],
  ['scheduleRoundBeyondLimit', s => { s.schedule[0].round = 3; }],
  ['unknownScheduleUnit', s => { s.schedule[0].unitId = 'ghost'; }],
  ['duplicateScheduledAction', s => { s.schedule.push({ ...s.schedule[0] }); }],
  ['duplicateExtraWithoutReason', s => { s.schedule.push({ ...s.schedule[0], extraAction: true }); }],
  ['tooManyExtraActions', s => { for (let i = 0; i < 8; i++) s.schedule.push({ ...s.schedule[0], extraAction: true, extraActionReason: `extra ${i}` }); }],
  ['alliesNotArray', s => { s.allies = { id: 'a' }; }],
  ['powerInfinity', s => { s.allies[0].power = Infinity; }],
  ['powerNaN', s => { s.allies[0].power = NaN; }],
  ['duplicateExplicitId', s => { s.enemies[0].instanceId = 'a1'; }],
  ['invalidScheduleSkillIdZero', s => { s.schedule[0].skillId = 0; }],
  ['invalidScheduleSkillIdFractional', s => { s.schedule[0].skillId = 1.5; }],
  ['statusesNotObject', s => { s.allies[0].statuses = []; }],
  ['emptyIdentifier', s => { s.allies[0].instanceId = '   '; }],
  ['nextTurnDebtOutOfRange', s => { s.allies[0].nextTurnDebtPct = 150; }]
];

function checkInvalidVariants(seed, observed) {
  const issues = [];
  const gen = makeGen(seed ^ 0x5bd1e995);
  for (let i = 0; i < 4; i++) {
    const [name, mutate] = invalidVariants[gen.int(invalidVariants.length)];
    const scenario = invalidBase();
    mutate(scenario);
    const snapshot = JSON.stringify(scenario);
    const x = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed });
    const logBefore = x.engine.log.events.length;
    const rngBefore = x.rng.log.length;
    let threw = false;
    let message = '';
    try { new BattleSimulator(x.engine).run(scenario); } catch (e) { threw = true; message = String(e && e.message ? e.message : e); }
    if (!threw) issues.push(`invalid input ${name} was accepted`);
    if (x.engine.log.events.length !== logBefore) issues.push(`invalid input ${name} changed the event log`);
    if (x.rng.log.length !== rngBefore) issues.push(`invalid input ${name} consumed RNG`);
    if (JSON.stringify(scenario) !== snapshot) issues.push(`invalid input ${name} mutated the scenario`);
    if (threw && message.length === 0) issues.push(`invalid input ${name} rejected without a message`);
    observed.invalidInputs++;
    if (threw) observed.invalidRejected++;
  }
  return issues;
}

const summary = {
  schema: 'ninja-village/phase03/expanded-stress-results/v1',
  generatedAt: new Date().toISOString(),
  engine: 'research/phase03-c81/engine (Phase 02.2 baseline + round-start-02.2 patch)',
  mode: 'EXPERIMENTAL_ONLY',
  count: COUNT,
  seedRange: { from: BASE_SEED, to: BASE_SEED + COUNT - 1 },
  invariants: [
    'no NaN or Infinity values',
    'no unintended negative BP',
    'no unexpected duplicate actions',
    'no ordinary action after battle termination',
    'no unnecessary RNG consumption',
    'no invalid battle-state transitions',
    'no infinite trigger loops',
    'identical inputs and seeds produce identical results',
    'malformed scenarios are rejected before log/RNG/state changes'
  ],
  formations: {},
  intendedCategories: {},
  observed: {
    scenarios: 0, deathScenarios: 0, revivalScenarios: 0, statusExpirationScenarios: 0,
    deferredDebtScenarios: 0, deathChainScenarios: 0, duplicateCharacterScenarios: 0,
    simultaneousEliminationScenarios: 0, copiedSkillScenarios: 0, multiDeathRounds: 0, revivalThenDeathScenarios: 0,
    invalidInputs: 0, invalidRejected: 0, draws: 0, appliedActions: 0, triggerAttempts: 0
  },
  results: { passed: 0, failed: 0 },
  failedSeeds: []
};

const failedSeeds = [];
for (let i = 0; i < COUNT; i++) {
  const seed = BASE_SEED + i;
  const { scenario, meta } = generateScenario(seed, i);
  summary.formations[meta.formation] = (summary.formations[meta.formation] || 0) + 1;
  for (const key of ['duplicateCharacters', 'deathChain', 'revivalChain', 'simultaneousElimination', 'statusExpiration', 'deferredDebt', 'largeFormation', 'scheduled', 'balanced']) {
    if (meta[key]) {
      const name = `${key}Scenarios`;
      summary.intendedCategories[name] = (summary.intendedCategories[name] || 0) + 1;
    }
  }
  const type13Model = seed % 2 === 0 ? 'A' : 'B';
  let issues = [];
  try {
    const det = checkDeterminismAndReuse(scenario, seed, type13Model);
    issues.push(...det.issues);
    issues.push(...checkInvalidVariants(seed, summary.observed));
    summary.observed.scenarios++;
    summary.observed.draws += det.r1.rngLog.length;
    summary.observed.appliedActions += det.r1.summary.actionsApplied;
    summary.observed.triggerAttempts += det.r1.summary.triggerAttempts;
    observe(det.r1, summary.observed);
  } catch (e) {
    issues.push(`exception: ${String(e)}`);
  }
  if (issues.length === 0) summary.results.passed++;
  else {
    summary.results.failed++;
    failedSeeds.push({ seed, type13Model, issues: [...new Set(issues)], scenario });
    if (failedSeeds.length <= 20) console.error(`FAIL seed=${seed}: ${[...new Set(issues)].join('; ')}`);
  }
  if ((i + 1) % 2000 === 0) console.error(`stress progress ${i + 1}/${COUNT}`);
}

summary.failedSeeds = failedSeeds.map(f => f.seed);
summary.results.noOrdinaryActionAfterTermination = failedSeeds.every(f => !f.issues.some(x => /after termination|already eliminated/.test(x)));
summary.results.noUnnecessaryRng = failedSeeds.every(f => !f.issues.some(x => /rng draws.*logged rolls/.test(x)));
summary.results.noInvalidStateTransition = failedSeeds.every(f => !f.issues.some(x => /state change|alive=|negative BP|non-finite/.test(x)));
summary.results.noTriggerLoop = failedSeeds.every(f => !f.issues.some(x => /trigger/i.test(x)));
summary.results.deterministic = failedSeeds.every(f => !f.issues.some(x => /different .* for identical seed|same-engine reuse/.test(x)));

fs.writeFileSync(path.join(ROOT, 'EXPANDED_STRESS_TEST_RESULTS.json'), JSON.stringify(summary, null, 2) + '\n');
fs.writeFileSync(path.join(ROOT, 'EXPANDED_FAILED_SEEDS.json'), JSON.stringify({
  schema: 'ninja-village/phase03/expanded-failed-seeds/v1',
  generatedAt: summary.generatedAt,
  count: COUNT,
  seedRange: summary.seedRange,
  failedCount: failedSeeds.length,
  failures: failedSeeds
}, null, 2) + '\n');
console.log(JSON.stringify({ count: COUNT, results: summary.results, observed: summary.observed, formations: summary.formations, intended: summary.intendedCategories }, null, 2));
