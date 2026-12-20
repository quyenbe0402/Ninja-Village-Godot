// Compare JavaScript vs native GDScript for SEQUENTIAL_BP_V1 on the shared fixtures.
// Usage: node scripts/compare_sequential_differential.mjs <godot_results.jsonl> [outPath]
import fs from 'node:fs';
import path from 'node:path';
import { createEngine, createBattleSimulator, loadDatabase } from '../engine/index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const REPO = path.resolve(ROOT, '..', '..');
const GODOT_RESULTS = process.argv[2] || '/tmp/godot_sequential_results.jsonl';
const OUT_PATH = process.argv[3] || path.join(REPO, 'SEQUENTIAL_DIFFERENTIAL_RESULTS.json');
const COMBAT_MODEL = process.argv[4] || 'SEQUENTIAL_BP_V1';
const fixtures = JSON.parse(fs.readFileSync(path.join(ROOT, 'godot', 'fixtures', 'sequential_scenarios.json'), 'utf8'));
const coverage = JSON.parse(fs.readFileSync(path.join(ROOT, 'godot', 'fixtures', 'sequential_coverage.json'), 'utf8'));
const { db, paramMap } = loadDatabase();

const godotLines = fs.readFileSync(GODOT_RESULTS, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l));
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
  if (typeof a === 'number') {
    if (!(a === b)) out.push(`${pathName}: ${a} != ${b}`);
    return out;
  }
  if (Array.isArray(a)) {
    if (!Array.isArray(b)) { out.push(`${pathName}: array vs non-array`); return out; }
    if (a.length !== b.length) out.push(`${pathName}.length: ${a.length} != ${b.length}`);
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) diff(a[i], b[i], `${pathName}[${i}]`, out);
    return out;
  }
  if (a && typeof a === 'object') {
    const ka = Object.keys(a).sort();
    const kb = b && typeof b === 'object' ? Object.keys(b).sort() : [];
    for (const k of ka) {
      if (!kb.includes(k)) out.push(`${pathName}.${k}: missing in godot`);
      else diff(a[k], b[k], `${pathName}.${k}`, out);
    }
    for (const k of kb) if (!ka.includes(k)) out.push(`${pathName}.${k}: extra in godot`);
    return out;
  }
  if (a !== b) out.push(`${pathName}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);
  return out;
}

const results = {
  schema: 'ninja-village/phase03-3/sequential-differential-results/v1',
  generatedAt: new Date().toISOString(),
  combatModel: COMBAT_MODEL,
  reference: 'research/phase03-c81/engine (JavaScript)',
  candidate: 'research/phase03-c81/godot/scripts/engine (GDScript)',
  comparedFields: ['outcome', 'rounds', 'finalState', 'events', 'rngLog', 'summary', 'actionCounters', 'triggerLog'],
  comparedMetrics: ['active pair selection', 'BP before and after collision', 'skill activation', 'RNG sequence', 'death and revival events', 'unit replacement', 'final outcome', 'remaining BP', 'replay state (event log, rounds and final state)'],
  fixtures: fixtures.length,
  coverage,
  results: { compared: 0, matched: 0, mismatched: 0 },
  aggregateEventCounts: { collisions: 0, deaths: 0, revivals: 0, replacements: 0, skillActivations: 0, activePairs: 0, safetyLimits: 0 },
  outcomes: {},
  mismatches: [],
  perType: {},
  perSkill: {},
};

for (const fixture of fixtures) {
  const { engine } = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed: fixture.seed, type13Model: fixture.type13Model });
  const sim = createBattleSimulator(engine, {
    combatModel: COMBAT_MODEL,
    maxConfrontations: fixture.scenario.maxConfrontations ?? 100,
    maxRevivesPerUnit: fixture.scenario.maxRevivesPerUnit ?? 1,
  });
  const result = sim.run(fixture.scenario);
  const js = {
    id: fixture.id, status: result.status, combatModel: result.combatModel, outcome: result.outcome, seed: result.seed,
    rounds: result.rounds, finalState: result.finalState, events: result.events, rngLog: result.rngLog,
    summary: result.summary, actionCounters: result.actionCounters, triggerLog: result.triggerLog,
  };
  results.outcomes[result.outcome] = (results.outcomes[result.outcome] || 0) + 1;
  for (const e of result.events) {
    if (e.kind === 'bp.collision') results.aggregateEventCounts.collisions++;
    else if (e.kind === 'unit.death') results.aggregateEventCounts.deaths++;
    else if (e.kind === 'unit.revive') results.aggregateEventCounts.revivals++;
    else if (e.kind === 'unit.replaced') results.aggregateEventCounts.replacements++;
    else if (e.kind === 'skill.action.attempted') results.aggregateEventCounts.skillActivations++;
    else if (e.kind === 'active_pair') results.aggregateEventCounts.activePairs++;
    else if (e.kind === 'battle.safety_limit') results.aggregateEventCounts.safetyLimits++;
  }
  const g = godotById.get(String(fixture.id));
  results.results.compared++;
  const coverageKey = fixture.coverage?.skillId != null ? `skill:${fixture.coverage.skillId}` : (fixture.coverage?.type != null ? `type:${fixture.coverage.type}` : `mixed:${fixture.id}`);
  if (fixture.coverage?.type != null) {
    results.perType[String(fixture.coverage.type)] ||= { compared: 0, matched: 0 };
    results.perType[String(fixture.coverage.type)].compared++;
  }
  if (fixture.coverage?.skillId != null) {
    results.perSkill[String(fixture.coverage.skillId)] ||= { compared: 0, matched: 0 };
    results.perSkill[String(fixture.coverage.skillId)].compared++;
  }
  if (!g) {
    results.results.mismatched++;
    results.mismatches.push({ id: fixture.id, reason: 'missing result from Godot' });
    continue;
  }
  const diffs = [];
  for (const field of results.comparedFields) {
    diff(normalize(js[field]), normalize(g[field]), field, diffs);
  }
  if (diffs.length === 0) {
    results.results.matched++;
    if (fixture.coverage?.type != null) results.perType[String(fixture.coverage.type)].matched++;
    if (fixture.coverage?.skillId != null) results.perSkill[String(fixture.coverage.skillId)].matched++;
  } else {
    results.results.mismatched++;
    results.mismatches.push({ id: fixture.id, seed: fixture.seed, coverage: coverageKey, diffs: diffs.slice(0, 5) });
  }
}

results.coverageSummary = {
  matchedTypes: Object.values(results.perType).filter(v => v.compared > 0 && v.matched === v.compared).length,
  matchedSkills: Object.values(results.perSkill).filter(v => v.compared > 0 && v.matched === v.compared).length,
};
results.conclusion = results.results.mismatched === 0
  ? `Every compared field matches exactly between JavaScript and Godot for ${COMBAT_MODEL}.`
  : `${results.results.mismatched} fixtures differ. See mismatches.`;
fs.writeFileSync(OUT_PATH, JSON.stringify(results, null, 2) + '\n');
console.log(JSON.stringify({
  compared: results.results.compared, matched: results.results.matched, mismatched: results.results.mismatched,
  ...results.coverageSummary, aggregateEventCounts: results.aggregateEventCounts, sample: results.mismatches.slice(0, 3),
}, null, 2));
