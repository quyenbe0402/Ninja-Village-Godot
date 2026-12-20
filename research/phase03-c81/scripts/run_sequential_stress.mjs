// Deterministic 10,000-scenario stress comparison (JavaScript vs Godot) for SEQUENTIAL_BP_V1.
// Usage: node scripts/run_sequential_stress.mjs [--count 10000] [--godot <path>]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createEngine, createBattleSimulator, loadDatabase } from '../engine/index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const REPO = path.resolve(ROOT, '..', '..');
const args = process.argv.slice(2);
const getArg = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const COUNT = Number(getArg('--count', 10000));
const GODOT = getArg('--godot', process.env.GODOT || '/home/hieu/tools/Godot_v4.8-stable_linux.x86_64');
const { db, paramMap } = loadDatabase();
const allDirect = Object.values(db.skills).filter(s => s.inDirectCollection).sort((a, b) => a.id - b.id);
const types = [...new Set(allDirect.map(s => s.type))];
const statusNames = ['seal', 'silence', 'ninjutsuNegated', 'ninjutsuDisabled', 'immuneNinjutsu', 'berserk', 'poison', 'counter'];

function makeGen(seed) {
  let state = (seed ^ 0x9e3779b9) >>> 0;
  const next = () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state; };
  return { next, int: n => next() % n, pick: arr => arr[next() % arr.length], chance: p => (next() / 4294967296) < p };
}

const fixtures = [];
for (let i = 0; i < COUNT; i++) {
  const seed = 900000 + i;
  const gen = makeGen(seed);
  const makeUnit = (side, index) => {
    const power = gen.pick([1, 50, 200, 500, 1000, 1500, 3000, 8000]);
    const skills = [];
    const skillCount = gen.pick([0, 1, 1, 2]);
    for (let k = 0; k < skillCount; k++) skills.push(gen.pick(allDirect).id);
    const unit = {
      instanceId: `st${i}_${side[0]}${index}`,
      heroId: gen.chance(0.2) ? `dup${i % 37}` : `h${i}_${index}`,
      rootId: gen.chance(0.2) ? `dup${i % 37}` : `h${i}_${index}`,
      power, initialPower: power, gearPower: gen.pick([0, 100, 400, 800]), skills,
    };
    if (gen.chance(0.3)) {
      const statuses = {};
      const st = gen.pick(statusNames);
      if (st === 'poison') statuses[st] = { sourceSkillId: allDirect.find(s => s.type === 31).id, count: 1 + gen.int(2) };
      else if (st === 'counter') statuses[st] = { sourceSkillId: null, duration: null };
      else if (st === 'copiedNinjutsu') statuses[st] = { sourceSkillId: allDirect.find(s => s.type === 15).id, duration: null, skillId: gen.pick(allDirect).id };
      else statuses[st] = { sourceSkillId: gen.pick(allDirect).id, duration: gen.pick([1, 2, null]) };
      unit.statuses = statuses;
    }
    if (gen.chance(0.15)) unit.nextTurnDebtPct = gen.pick([10, 25, 50, 100]);
    if (gen.chance(0.08)) unit.isNaruto = true;
    if (gen.chance(0.08)) unit.isCommemSusanooSasuke = true;
    if (gen.chance(0.15)) unit.gender = gen.pick(['M', 'F']);
    return unit;
  };
  const size = gen.pick([1, 1, 2, 3, 3, 5]);
  const enemySize = gen.chance(0.3) ? gen.pick([1, 2, 3, 5]) : size;
  const allies = Array.from({ length: size }, (_, idx) => makeUnit('allies', idx));
  const enemies = Array.from({ length: enemySize }, (_, idx) => makeUnit('enemies', idx));
  fixtures.push({
    id: `stress-${i}`, seed, type13Model: seed % 2 === 0 ? 'A' : 'B', coverage: { stress: true },
    scenario: {
      allies, enemies,
      maxConfrontations: gen.pick([3, 4, 6]),
      maxRevivesPerUnit: gen.pick([0, 1]),
    },
  });
}
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nv-seq-stress-'));
const fixturePath = path.join(tmpDir, 'stress_scenarios.json');
const godotOut = path.join(tmpDir, 'stress_godot.jsonl');
fs.writeFileSync(fixturePath, JSON.stringify(fixtures));
if (!fs.existsSync(GODOT)) {
  console.error('Godot binary not found: ' + GODOT);
  process.exit(2);
}
const started = Date.now();
const godotProc = spawnSync(GODOT, ['--headless', '--path', path.join(ROOT, 'godot'), '--script', 'tools/diff_runner.gd', '--', '--in', fixturePath, '--out', godotOut, '--model', 'SEQUENTIAL_BP_V1'], { encoding: 'utf8', timeout: 1200000, maxBuffer: 64 * 1024 * 1024 });
if (godotProc.status !== 0) {
  console.error('Godot stress runner failed:', godotProc.status, (godotProc.stdout || '').slice(-1000), (godotProc.stderr || '').slice(-1000));
  process.exit(2);
}
console.log(godotProc.stdout.trim());
const godotLines = fs.readFileSync(godotOut, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l));
const godotById = new Map(godotLines.map(r => [String(r.id), r]));

function normalize(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? (Object.is(value, -0) ? 0 : value) : String(value);
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = normalize(value[key]);
    return out;
  }
  return value;
}
function diff(a, b, pathName = '', out = []) {
  if (out.length >= 5) return out;
  if (typeof a !== typeof b) { out.push(`${pathName}: type ${typeof a} != ${typeof b}`); return out; }
  if (typeof a === 'number') { if (!(a === b)) out.push(`${pathName}: ${a} != ${b}`); return out; }
  if (Array.isArray(a)) {
    if (!Array.isArray(b)) { out.push(`${pathName}: array vs non-array`); return out; }
    if (a.length !== b.length) out.push(`${pathName}.length: ${a.length} != ${b.length}`);
    for (let i = 0; i < Math.min(a.length, b.length); i++) diff(a[i], b[i], `${pathName}[${i}]`, out);
    return out;
  }
  if (a && typeof a === 'object') {
    const ka = Object.keys(a).sort(); const kb = b && typeof b === 'object' ? Object.keys(b).sort() : [];
    for (const k of ka) { if (!kb.includes(k)) out.push(`${pathName}.${k}: missing in godot`); else diff(a[k], b[k], `${pathName}.${k}`, out); }
    for (const k of kb) if (!ka.includes(k)) out.push(`${pathName}.${k}: extra in godot`);
    return out;
  }
  if (a !== b) out.push(`${pathName}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
  return out;
}

const fields = ['outcome', 'rounds', 'finalState', 'events', 'rngLog', 'summary', 'actionCounters', 'triggerLog'];
const metrics = { activePairSelections: 0, collisions: 0, collisionsWithBeforeAfter: 0, bpBeforeAfterMatched: 0, skillActivationAttempts: 0, skillActivationsApplied: 0, rngDraws: 0, deathEvents: 0, revivalEvents: 0, replacements: 0, safetyLimitOutcomes: 0, remainingBpChecks: 0 };
const outcomes = {};
const coverage = { skills: new Set(), types: new Set(), sizes: new Set(), statuses: 0, duplicates: 0, equipment: 0, debt: 0 };
let compared = 0, matched = 0;
const mismatches = [];
for (const fixture of fixtures) {
  const { engine } = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed: fixture.seed, type13Model: fixture.type13Model });
  const sim = createBattleSimulator(engine, { combatModel: 'SEQUENTIAL_BP_V1', maxConfrontations: fixture.scenario.maxConfrontations, maxRevivesPerUnit: fixture.scenario.maxRevivesPerUnit });
  const r = sim.run(fixture.scenario);
  const js = { outcome: r.outcome, rounds: r.rounds, finalState: r.finalState, events: r.events, rngLog: r.rngLog, summary: r.summary, actionCounters: r.actionCounters, triggerLog: r.triggerLog };
  const g = godotById.get(String(fixture.id));
  compared++;
  outcomes[r.outcome] = (outcomes[r.outcome] || 0) + 1;
  for (const u of [...fixture.scenario.allies, ...fixture.scenario.enemies]) {
    for (const s of u.skills || []) { coverage.skills.add(s); coverage.types.add(db.skills[String(s)].type); }
    if (u.statuses) coverage.statuses++;
    if (u.gearPower) coverage.equipment++;
    if (u.nextTurnDebtPct) coverage.debt++;
  }
  coverage.sizes.add(`${fixture.scenario.allies.length}v${fixture.scenario.enemies.length}`);
  if (new Set([...fixture.scenario.allies, ...fixture.scenario.enemies].map(u => u.rootId)).size < fixture.scenario.allies.length + fixture.scenario.enemies.length) coverage.duplicates++;
  for (const e of r.events) {
    if (e.kind === 'active_pair') metrics.activePairSelections++;
    else if (e.kind === 'bp.collision') {
      metrics.collisions++;
      if (typeof e.attackerBefore === 'number' && typeof e.defenderBefore === 'number' && typeof e.attackerAfter === 'number' && typeof e.defenderAfter === 'number') metrics.collisionsWithBeforeAfter++;
      const dmg = Math.min(e.attackerBefore, e.defenderBefore);
      if (e.damage === dmg && e.attackerAfter === Math.max(0, e.attackerBefore - dmg) && e.defenderAfter === Math.max(0, e.defenderBefore - dmg)) metrics.bpBeforeAfterMatched++;
    } else if (e.kind === 'skill.action.attempted') metrics.skillActivationAttempts++;
    else if (e.kind === 'skill.action.result' && e.outcome === 'applied') metrics.skillActivationsApplied++;
    else if (e.kind === 'unit.death') metrics.deathEvents++;
    else if (e.kind === 'unit.revive') metrics.revivalEvents++;
    else if (e.kind === 'unit.replaced') metrics.replacements++;
    else if (e.kind === 'battle.safety_limit') metrics.safetyLimitOutcomes++;
  }
  metrics.rngDraws += r.rngLog.length;
  metrics.remainingBpChecks += r.finalState.allies.length + r.finalState.enemies.length;
  if (!g) {
    mismatches.push({ id: fixture.id, reason: 'missing result from Godot' });
    continue;
  }
  const diffs = [];
  for (const f of fields) diff(normalize(js[f]), normalize(g[f]), f, diffs);
  if (diffs.length === 0) matched++;
  else mismatches.push({ id: fixture.id, seed: fixture.seed, diffs: diffs.slice(0, 5) });
}
const elapsedMs = Date.now() - started;
const result = {
  schema: 'ninja-village/phase03-3/sequential-stress-results/v1',
  generatedAt: new Date().toISOString(),
  combatModel: 'SEQUENTIAL_BP_V1',
  reference: 'research/phase03-c81/engine (JavaScript)',
  candidate: 'research/phase03-c81/godot/scripts/engine (GDScript)',
  scenarios: COUNT,
  compared,
  matched,
  mismatched: mismatches.length,
  fieldsCompared: fields,
  metricsCompared: ['active pair selection', 'BP before and after collision', 'skill activation', 'RNG sequence', 'death and revival events', 'unit replacement', 'final outcome', 'remaining BP', 'replay state (event log, rounds and final state)'],
  seedRange: { first: 900000, last: 900000 + COUNT - 1 },
  deterministicGenerator: 'LCG (1664525*x+1013904223) seeded per scenario',
  elapsedMs,
  outcomes,
  aggregateMetrics: metrics,
  coverage: {
    uniqueSkills: coverage.skills.size,
    uniqueTypes: coverage.types.size,
    formationSizes: [...coverage.sizes].sort(),
    scenariosWithStatuses: coverage.statuses,
    scenariosWithDuplicates: coverage.duplicates,
    scenariosWithEquipment: coverage.equipment,
    scenariosWithDeferredDebt: coverage.debt,
  },
  mismatches: mismatches.slice(0, 20),
  conclusion: mismatches.length === 0
    ? 'All 10000 deterministic stress scenarios match exactly between JavaScript and Godot on every compared field.'
    : `${mismatches.length} stress scenarios differ. See mismatches.`,
};
fs.writeFileSync(path.join(REPO, 'SEQUENTIAL_STRESS_RESULTS.json'), JSON.stringify(result, null, 2) + '\n');
try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
console.log(JSON.stringify({ compared, matched, mismatched: mismatches.length, elapsedMs, outcomes, aggregateMetrics: metrics, coverage: result.coverage, sample: mismatches.slice(0, 3) }, null, 2));
process.exit(mismatches.length === 0 ? 0 : 1);
