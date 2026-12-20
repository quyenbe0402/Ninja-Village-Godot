// Compare the JavaScript reference engine with the native GDScript engine on the
// shared fixtures. Writes DIFFERENTIAL_TEST_RESULTS.json and a mismatch report.
// Usage: node scripts/compare_differential.mjs <godot_results.jsonl> [outName]
import fs from 'node:fs';
import path from 'node:path';
import { createEngine, BattleSimulator, loadDatabase } from '../engine/index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const GODOT_RESULTS = process.argv[2] || '/tmp/godot_results.jsonl';
const OUT_NAME = process.argv[3] || 'DIFFERENTIAL_TEST_RESULTS.json';
const fixtures = JSON.parse(fs.readFileSync(path.join(ROOT, 'godot', 'fixtures', 'scenarios.json'), 'utf8'));
const coverage = JSON.parse(fs.readFileSync(path.join(ROOT, 'godot', 'fixtures', 'coverage.json'), 'utf8'));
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

// Deep compare with a path for the first difference. Numbers must match exactly.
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

const jsLines = [];
const results = {
  schema: 'ninja-village/phase03/differential-test-results/v1',
  generatedAt: new Date().toISOString(),
  reference: 'research/phase03-c81/engine (JavaScript, Phase 02.2 + round-start patch)',
  candidate: 'research/phase03-c81/godot/scripts/engine (GDScript)',
  comparedFields: ['outcome', 'rounds', 'finalState', 'events', 'rngLog', 'summary'],
  fixtures: fixtures.length,
  coverage: { directSkills: coverage.directSkills, coveredSkills: coverage.coveredSkills, types: coverage.types, coveredTypes: coverage.coveredTypes },
  results: { compared: 0, matched: 0, mismatched: 0 },
  mismatches: [],
  perType: {},
  perSkill: {}
};

for (const fixture of fixtures) {
  const { engine } = createEngine({ db, paramMap, mode: 'EXPERIMENTAL', seed: fixture.seed, type13Model: fixture.type13Model });
  const result = new BattleSimulator(engine).run(fixture.scenario);
  const js = {
    id: fixture.id, status: result.status, outcome: result.outcome, seed: result.seed, rounds: result.rounds,
    finalState: result.finalState, events: result.events, rngLog: result.rngLog, summary: result.summary
  };
  jsLines.push(JSON.stringify(js));
  const g = godotById.get(String(fixture.id));
  results.results.compared++;
  if (!g) {
    results.results.mismatched++;
    results.mismatches.push({ id: fixture.id, reason: 'missing result from Godot' });
    continue;
  }
  const diffs = [];
  for (const field of results.comparedFields) {
    diff(normalize(js[field]), normalize(g[field]), field, diffs);
  }
  const coverageKey = fixture.coverage?.skillId != null ? `skill:${fixture.coverage.skillId}` : (fixture.coverage?.type != null ? `type:${fixture.coverage.type}` : `mixed:${fixture.id}`);
  if (fixture.coverage?.type != null) {
    results.perType[String(fixture.coverage.type)] ||= { compared: 0, matched: 0 };
    results.perType[String(fixture.coverage.type)].compared++;
  }
  if (fixture.coverage?.skillId != null) {
    results.perSkill[String(fixture.coverage.skillId)] ||= { compared: 0, matched: 0 };
    results.perSkill[String(fixture.coverage.skillId)].compared++;
  }
  if (diffs.length === 0) {
    results.results.matched++;
    if (fixture.coverage?.type != null) results.perType[String(fixture.coverage.type)].matched++;
    if (fixture.coverage?.skillId != null) results.perSkill[String(fixture.coverage.skillId)].matched++;
  } else {
    results.results.mismatched++;
    results.mismatches.push({ id: fixture.id, seed: fixture.seed, type13Model: fixture.type13Model, coverage: coverageKey, diffs: diffs.slice(0, 5) });
  }
}

const matchedTypes = Object.values(results.perType).filter(v => v.compared > 0 && v.matched === v.compared).length;
const matchedSkills = Object.values(results.perSkill).filter(v => v.compared > 0 && v.matched === v.compared).length;
results.coverage.matchedTypes = matchedTypes;
results.coverage.matchedSkills = matchedSkills;
results.coverage.matchedTypeList = Object.keys(results.perType).filter(t => results.perType[t].matched === results.perType[t].compared).map(Number).sort((a, b) => a - b);
results.conclusion = results.results.mismatched === 0
  ? 'Every compared field matches exactly: outcome, round sequence, final state, event log, RNG log and summary.'
  : `${results.results.mismatched} fixtures differ. See mismatches.`;

fs.writeFileSync(path.join(ROOT, OUT_NAME), JSON.stringify(results, null, 2) + '\n');
fs.writeFileSync(path.join(ROOT, 'logs', 'js_differential_results.jsonl'), jsLines.join('\n') + '\n');
console.log(JSON.stringify({
  compared: results.results.compared, matched: results.results.matched, mismatched: results.results.mismatched,
  matchedTypes, matchedSkills, sample: results.mismatches.slice(0, 3)
}, null, 2));
