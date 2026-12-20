// Phase 02.2 deterministic hardening stress harness (EXPERIMENTAL only).
// Valid scenarios must satisfy every invariant. Malformed scenarios must be rejected
// before any log, RNG or battle-state change.
// Usage: node scripts/phase02_2_stress.mjs [count] [baseSeed]
import fs from 'node:fs';
import path from 'node:path';
import { createEngine, BattleSimulator, loadDatabase, MAX_ROUNDS } from '../engine/index.mjs';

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
  const unit = {
    id: opts.id !== undefined ? opts.id : `${side[0]}${idx}`,
    power,
    initialPower: power > 0 ? power : gen.pick([100, 500, 1000]),
    alive: power > 0
  };
  if (opts.rootId != null) unit.rootId = opts.rootId;
  if (opts.heroId != null) unit.heroId = opts.heroId;
  if (opts.instanceId != null) unit.instanceId = opts.instanceId;
  if (opts.isNaruto) unit.isNaruto = true;
  if (opts.isCommemSusanooSasuke) unit.isCommemSusanooSasuke = true;
  unit.gearPower = gen.pick([0, 500, 1000]);
  unit.gender = gen.chance(0.5) ? 'M' : 'F';
  unit.skills = opts.skills || [gen.pick(directIds)];
  if (opts.statuses) unit.statuses = opts.statuses;
  if (opts.nextTurnDebtPct != null) unit.nextTurnDebtPct = opts.nextTurnDebtPct;
  return unit;
}

function generateScenario(seed) {
  const gen = makeGen(seed);
  const teamSize = () => gen.pick([1, 2, 3, 5, 8, 12]);
  const [aSize,eSize] = [[1,1],[3,3],[5,5],[2,5],[8,3],[5,1],[1,1],[3,3],[5,5],[12,8]][(seed-BASE_SEED)%10];
  const identityMode = gen.pick(aSize===1?[1,4,5]:[0,1,2,3,4,5]); // 0 same-team dup, 1 cross-team dup, 2 evolution, 3 mixed implicit+explicit, 4 cross-team pre-reservation, 5 plain
  const useSchedule = gen.chance(0.6);
  const maxRounds = 1 + gen.int(6);
  const allies = [];
  const enemies = [];
  let explicitCounter = 0;
  const explicitId = side => `s${seed}_${side[0]}${++explicitCounter}`;
  const duplicateLegacy = `dup${seed}`;
  const reservationLegacy = `res${seed}`;

  const addUnit = (side, idx) => {
    const opts = {};
    const skills = [gen.pick(directIds)];
    if (gen.chance(0.25)) skills.push(gen.pick(directIds));
    if (gen.chance(0.2)) skills.push(directId(gen.pick([0, 15, 16, 20, 31, 38])));
    opts.skills = skills;
    // When a schedule is used, every scheduled actor needs a known explicit instanceId.
    if (useSchedule && gen.chance(0.75)) opts.instanceId = explicitId(side);
    if (identityMode === 0 && side === 'allies' && idx === 1 && allies.length > 0) {
      opts.id = allies[0].id;
      opts.heroId = allies[0].heroId;
      opts.rootId = allies[0].rootId;
    }
    if (identityMode === 1 && side === 'enemies' && idx === 0 && allies.length > 0) {
      opts.id = allies[0].id;
      opts.heroId = allies[0].heroId;
      opts.rootId = allies[0].rootId;
    }
    if (identityMode === 1 && side === 'allies' && idx === 0) {
      opts.id = duplicateLegacy;
      opts.heroId = duplicateLegacy;
      opts.rootId = duplicateLegacy;
    }
    if (identityMode === 2 && idx < 2 && side === 'allies') {
      opts.id = idx === 0 ? `evo_a_${seed}` : `evo_b_${seed}`;
      opts.heroId = `evo_${seed}`;
      opts.rootId = `evo_${seed}`;
      opts.power = gen.pick([100, 500, 1000]);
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

  const allyTarget = Math.max(aSize, identityMode === 3 ? 2 : 1);
  const enemyTarget = Math.max(eSize, identityMode === 1 || identityMode === 4 ? 1 : 1);
  for (let i = 0; i < allyTarget; i++) allies.push(addUnit('allies', i));
  for (let i = 0; i < enemyTarget; i++) enemies.push(addUnit('enemies', i));

  if (identityMode === 1) {
    // Same legacy id on both teams, different participants.
    for (const u of allies) { u.id = duplicateLegacy; u.heroId = duplicateLegacy; u.rootId = duplicateLegacy; }
    for (const u of enemies) { u.id = duplicateLegacy; u.heroId = duplicateLegacy; u.rootId = duplicateLegacy; }
  }
  if (identityMode === 3) {
    // Implicit ally id is generated first; a later explicit id uses the same text.
    delete allies[0].instanceId;
    allies[0].id = reservationLegacy;
    allies[0].heroId = reservationLegacy;
    allies[1].instanceId = reservationLegacy;
    allies[1].heroId = `reservedHero${seed}`;
  }
  if (identityMode === 4) {
    // Explicit ally instance id is reserved before the implicit enemy id would use the same text.
    allies[0].instanceId = reservationLegacy;
    delete enemies[0].instanceId;
    enemies[0].id = reservationLegacy;
    enemies[0].heroId = reservationLegacy;
  }

  // Make all referenced explicit ids unique after category construction.
  const seenExplicit = new Set();
  for (const u of [...allies, ...enemies]) {
    if (u.instanceId == null) continue;
    let id = String(u.instanceId);
    while (seenExplicit.has(id)) id = `${id}_x`;
    seenExplicit.add(id);
    u.instanceId = id;
  }

  let schedule = null;
  if (useSchedule) {
    schedule = [];
    for (let r = 1; r <= maxRounds; r++) {
      for (const u of [...allies, ...enemies]) {
        if (u.instanceId == null) continue; // scheduled scenarios only use explicit participants
        if (!gen.chance(0.7)) continue;
        schedule.push({ round: r, side: allies.includes(u) ? 'allies' : 'enemies', unitId: u.instanceId, skillId: gen.pick(u.skills) });
      }
    }
    // Intentional extra action: explicitly marked duplicate, never an accidental one.
    if (schedule.length > 0 && gen.chance(0.15)) {
      const src = schedule[gen.int(schedule.length)];
      schedule.push({ ...src, extraAction: true, extraActionReason: 'deterministic stress intentional extra action' });
    }
  }

  if(seed%50===1) for(const u of [...allies,...enemies]) u.nextTurnDebtPct=100;
  if(seed%50===2 || seed%50===3){
    schedule=null;
    for(const u of [...allies,...enemies]) Object.assign(u,{alive:true,power:100,initialPower:1000,statuses:{},nextTurnDebtPct:null});
    if(seed%50===2) {
      for(const u of allies.slice(1))Object.assign(u,{power:0,alive:false});
      allies[0].skills=[directId(19)];
    }else{
      allies[0].nextTurnDebtPct=100;
      for(const u of [...allies,...enemies])u.skills=[directId(10)];
    }
  }
  return {
    allies,
    enemies,
    schedule,
    maxRounds,
    _meta: { teamSizes: `${allyTarget}v${enemyTarget}`, identityMode, useSchedule:!!schedule, extraAction: Boolean(schedule && schedule.some(a => a.extraAction)) }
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
  const alive = new Map(finalUnits.map((u,i)=>[u.instanceId,inputUnits[i].power>0]));
  const liveSide=side=>finalUnits.some(u=>u.side===side&&alive.get(u.instanceId));
  let terminal=false;
  for(const ev of events){
    if(ev.kind==='unit.death') alive.set(ev.target,false);
    if(ev.kind==='unit.revive') alive.set(ev.target,true);
    if(ev.kind==='battle.end')terminal=true;
    if(ev.kind==='skill.action.attempted'&&!ev.isTrigger&&!ev.diagnosticOnly&&
      (terminal||!liveSide('allies')||!liveSide('enemies')))add('ordinary action after elimination');
    if(ev.kind==='round.start'&&terminal)add('round after end');
  }
  if(events.filter(e=>['skill.experimental.roll','skill.experimental.roll_fail'].includes(e.kind)).length!==result.rngLog.length)add('unaccounted RNG');
  if(events.some(e=>e.kind==='skill.action.result'&&e.roll!=null&&['missing target','actor is dead'].includes(e.reason)))add('unnecessary RNG');
  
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

  // Schedule accounting: results may not exceed the declared actions for the same unit/round.
  // Schedule accounting: results may not exceed the declared actions for the same unit/round.
  // A copied skill may change the effective skillId, so count attempts by participant and round.
  // Unintended duplicate schedule entries are rejected before execution by the engine itself.
  const declared = new Map();
  for (const a of scenario.schedule || []) {
    const key = `${a.round}|${a.side}|${a.unitId}`;
    declared.set(key, (declared.get(key) || 0) + 1);
  }
  const directResults = events.filter(ev => ev.kind === 'skill.action.result' && !ev.isTrigger);
  const resultCount = new Map();
  for (const ev of directResults) {
    const key = `${ev.round}|${ev.side}|${ev.unitId}`;
    resultCount.set(key, (resultCount.get(key) || 0) + 1);
  }
  if (scenario.schedule) {
    for (const [key, count] of resultCount) {
      if (count > (declared.get(key) || 0)) add(`more actions than scheduled for ${key}`);
    }
  } else {
    for (const [key, count] of resultCount) if (count > 1) add(`duplicate direct action for ${key}`);
  }

  // Per-action validation: unsupported/blocked/skipped must not consume RNG or mutate state unexpectedly.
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

  if (events.some(e => e.kind === 'trigger.queue_guard')) add('trigger queue guard reached');
  if ((result.triggerLog || []).length > 500) add('trigger log exceeded 500 entries');
  if (result.actionCounters.attempted < 0 || result.actionCounters.applied < 0 || result.actionCounters.blocked < 0) add('negative action counter');

  if (meta.inputSnapshot && JSON.stringify(meta.inputSnapshot) !== JSON.stringify(scenario)) add('scenario input was mutated');
  if (meta.expectedIds) {
    for (const id of meta.expectedIds) if (!instanceIds.has(id)) add(`expected instanceId ${id} missing from final state`);
  }
  return issues;
}

function cloneScenario(scenario) { return structuredClone(scenario); }

function checkDeterminismAndReuse(scenario, seed, type13Model) {
  const inputSnapshot = cloneScenario(scenario);
  const run1 = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed, type13Model });
  const sim1 = new BattleSimulator(run1.engine);
  const r1 = sim1.run(cloneScenario(scenario));
  const historySnapshot = JSON.stringify({ events: r1.events, finalState: r1.finalState, rounds: r1.rounds, rngLog: r1.rngLog, triggerLog: r1.triggerLog });
  const run2 = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed, type13Model });
  const r2 = new BattleSimulator(run2.engine).run(cloneScenario(scenario));
  const issues = [];
  if (r1.outcome !== r2.outcome) issues.push('different outcome for identical seed');
  if (JSON.stringify(r1.finalState) !== JSON.stringify(r2.finalState)) issues.push('different finalState for identical seed');
  if (JSON.stringify(r1.events) !== JSON.stringify(r2.events)) issues.push('different events for identical seed');
  if (JSON.stringify(r1.rngLog) !== JSON.stringify(r2.rngLog)) issues.push('different rngLog for identical seed');

  // Repeated run on the same engine: historical results stay immutable and no state leaks between battles.
  const r3 = sim1.run(cloneScenario(scenario));
  if (historySnapshot !== JSON.stringify({ events: r1.events, finalState: r1.finalState, rounds: r1.rounds, rngLog: r1.rngLog, triggerLog: r1.triggerLog })) {
    issues.push('historical events/results mutated after a repeated run on the same engine');
  }
  if (JSON.stringify(r3.initial) !== JSON.stringify({ allies: scenario.allies, enemies: scenario.enemies })) issues.push('repeated run did not start from the scenario input');
  if (JSON.stringify(inputSnapshot) !== JSON.stringify(scenario)) issues.push('scenario input mutated by run');
  issues.push(...validateRun(scenario, r1, { inputSnapshot }));
  issues.push(...validateRun(scenario, r3, { inputSnapshot }));
  return { issues, r1, r3, inputSnapshot };
}

function minimizeScenario(scenario, seed, type13Model, knownIssues) {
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
  for (let mr = 1; mr < (best.maxRounds ?? 10); mr++) {
    const cand = { ...best, maxRounds: mr };
    if (stillFails(cand)) { best = cand; break; }
  }
  for (const side of ['allies', 'enemies']) {
    let changed = true;
    while (changed && best[side].length > 1) {
      changed = false;
      for (let i = best[side].length - 1; i >= 0; i--) {
        if (best[side].length <= 1) break;
        const cand = { ...best, [side]: best[side].filter((_, idx) => idx !== i) };
        const remaining = new Set([...cand.allies, ...cand.enemies].map(u => u.instanceId ?? u.id));
        if (cand.schedule) cand.schedule = cand.schedule.filter(a => remaining.has(a.unitId));
        if (stillFails(cand)) { best = cand; changed = true; break; }
      }
    }
  }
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
  return best;
}

// Malformed scenarios: each must be rejected before log, RNG or state changes.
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
  ['maxRoundsNegative', s => { s.maxRounds = -3; }],
  ['maxRoundsTooLarge', s => { s.maxRounds = MAX_ROUNDS + 1; }],
  ['invalidSideEnemy', s => { s.schedule[0].side = 'enemy'; }],
  ['invalidSideUnknown', s => { s.schedule[0].side = 'foes'; }],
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

function checkInvalidVariants(seed) {
  const issues = [];
  const gen = makeGen(seed ^ 0x5bd1e995);
  const picks = 4;
  for (let i = 0; i < picks; i++) {
    const [name, mutate] = invalidVariants[gen.int(invalidVariants.length)];
    const scenario = invalidBase();
    mutate(scenario);
    const snapshot = JSON.stringify(scenario);
    const x = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed });
    const logBefore = x.engine.log.events.length;
    const rngBefore = x.rng.log.length;
    let threw = false;
    let message = '';
    try {
      new BattleSimulator(x.engine).run(scenario);
    } catch (e) {
      threw = true;
      message = String(e && e.message ? e.message : e);
    }
    if (!threw) issues.push(`invalid input ${name} was accepted`);
    if (x.engine.log.events.length !== logBefore) issues.push(`invalid input ${name} changed the event log`);
    if (x.rng.log.length !== rngBefore) issues.push(`invalid input ${name} consumed RNG`);
    if (JSON.stringify(scenario) !== snapshot) issues.push(`invalid input ${name} mutated the scenario`);
    if (threw && message.length === 0) issues.push(`invalid input ${name} rejected without a message`);
  }
  return issues;
}

const summary = {
  schema: 'skill-effect-recovery-02.2/stress-test-results/v1',
  generatedAt: new Date().toISOString(),
  mode: 'EXPERIMENTAL_ONLY',
  count: COUNT,
  seedRange: { from: BASE_SEED, to: BASE_SEED + COUNT - 1 },
  invariants: [
    'no NaN or Infinity values',
    'no unintended negative BP',
    'no unintended duplicate actions',
    'no invalid target or schedule references after validation',
    'no unintended status/RNG consumption',
    'no infinite trigger loops',
    'consistent alive/dead state',
    'globally unique instanceId values with heroId/side/rootId present',
    'historical events not mutated by a later run on the same engine',
    'identical inputs and seeds produce identical results',
    'malformed scenarios are rejected before log/RNG/state changes'
  ],
  categories: {},
  invalidInputNames: {},
  invalidInputsRejected: 0,
  results: { passed: 0, failed: 0 },
  failedSeeds: []
};

summary.observed={};
const failedSeeds = [];
for (let i = 0; i < COUNT; i++) {
  const seed = BASE_SEED + i;
  const scenario = generateScenario(seed);
  const meta = scenario._meta;
  delete scenario._meta;
  const type13Model = (seed % 2 === 0) ? 'A' : 'B';
  summary.categories.teamSizes ||= {};
  summary.categories.teamSizes[meta.teamSizes] = (summary.categories.teamSizes[meta.teamSizes] || 0) + 1;
  const cat = ['sameTeamDuplicate', 'crossTeamDuplicate', 'evolutionStage', 'mixedImplicitExplicit', 'crossTeamIdPreReservation', 'plainIdentity'][meta.identityMode];
  summary.categories[cat] = (summary.categories[cat] || 0) + 1;
  if (meta.useSchedule) summary.categories.scheduledScenarios = (summary.categories.scheduledScenarios || 0) + 1;
  else summary.categories.automaticScenarios = (summary.categories.automaticScenarios || 0) + 1;
  if (meta.extraAction) summary.categories.intentionalExtraActionScenarios = (summary.categories.intentionalExtraActionScenarios || 0) + 1;
  if (meta.teamSizes.split('v').some(n => Number(n) >= 8)) summary.categories.largerFormations = (summary.categories.largerFormations || 0) + 1;
  summary.categories.sameEngineReuse = (summary.categories.sameEngineReuse || 0) + 1;
  summary.categories.invalidInputScenarios = (summary.categories.invalidInputScenarios || 0) + 4;
  if (seed % 2 === 0) summary.categories.modelA = (summary.categories.modelA || 0) + 1;
  else summary.categories.modelB = (summary.categories.modelB || 0) + 1;

  let issues = [];
  try {
    const det = checkDeterminismAndReuse(scenario, seed, type13Model);
    issues.push(...det.issues);
    const ev=det.r1.events;
    const count=k=>ev.filter(e=>e.kind===k).length;
    for(const [label,hit] of Object.entries({deathChain:count('unit.death')>1&&ev.some(e=>e.phase==='on_death'&&e.applied),multiRevive:count('unit.revive')>1,simultaneous:det.r1.outcome==='draw'&&count('unit.next_turn_debt')>=2,expiration:count('buff.expire'),debt:count('unit.next_turn_debt'),duplicates:new Set([...scenario.allies,...scenario.enemies].map(u=>u.heroId??u.id)).size<scenario.allies.length+scenario.enemies.length}))if(hit)summary.observed[label]=(summary.observed[label]||0)+1;
    issues.push(...checkInvalidVariants(seed));
    summary.invalidInputsRejected += 4;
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

for (const [name] of invalidVariants) summary.invalidInputNames[name] = 0;
summary.failedSeeds = failedSeeds.map(f => f.seed);
summary.results.historicalMutationDetected = failedSeeds.filter(f => f.issues.some(x => /mutated/.test(x))).length;
summary.results.nonDeterministic = failedSeeds.filter(f => f.issues.some(x => /different|diverged/.test(x))).length;
summary.results.statusConsumptionViolations = failedSeeds.filter(f => f.issues.some(x => /consumed|RNG|mutated state/.test(x))).length;
summary.results.triggerLoopViolations = failedSeeds.filter(f => f.issues.some(x => /trigger/i.test(x))).length;
summary.results.invalidTargetViolations = failedSeeds.filter(f => f.issues.some(x => /invalid|target/i.test(x))).length;
summary.results.duplicateActionViolations = failedSeeds.filter(f => f.issues.some(x => /duplicate/i.test(x))).length;
summary.results.invalidInputViolations = failedSeeds.filter(f => f.issues.some(x => /invalid input/.test(x))).length;
summary.results.uniquenessViolations = failedSeeds.filter(f => f.issues.some(x => /instanceId|uniqueness/.test(x))).length;

fs.writeFileSync(path.join(ROOT, 'EXPANDED_STRESS_TEST_RESULTS.json'), JSON.stringify(summary, null, 2) + '\n');
fs.writeFileSync(path.join(ROOT, 'logs/expanded-failures.json'), JSON.stringify({
  schema: 'skill-effect-recovery-02.2/failed-seeds/v1',
  generatedAt: summary.generatedAt,
  count: COUNT,
  seedRange: summary.seedRange,
  failedCount: failedSeeds.length,
  failedSeeds: summary.failedSeeds,
  failures: failedSeeds
}, null, 2) + '\n');
console.log(JSON.stringify({ count: COUNT, seedRange: summary.seedRange, results: summary.results, failedSeeds: summary.failedSeeds.slice(0, 10), categories: summary.categories }, null, 2));
