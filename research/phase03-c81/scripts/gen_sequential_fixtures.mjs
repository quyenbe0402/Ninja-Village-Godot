// Build differential fixtures for SEQUENTIAL_BP_V1 (experimental sequential confrontation model).
// Coverage: all 498 direct skills, all 26 direct types, 1v1/3v3/5v5, asymmetric formations,
// duplicate heroes, equipment-dependent skills, death/revival and status interactions.
// Usage: node scripts/gen_sequential_fixtures.mjs [mixedCount]
import fs from 'node:fs';
import path from 'node:path';
import { loadDatabase } from '../engine/index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const GODOT = path.join(ROOT, 'godot');
const OUT_DIR = path.join(GODOT, 'fixtures');
const MIXED = Number(process.argv[2] || 700);

const { db } = loadDatabase();
const allDirect = Object.values(db.skills).filter(s => s.inDirectCollection).sort((a, b) => a.id - b.id);
const byType = new Map();
for (const s of allDirect) {
  if (!byType.has(s.type)) byType.set(s.type, []);
  byType.get(s.type).push(s.id);
}
const types = [...byType.keys()].sort((a, b) => a - b);
const statusNames = ['seal', 'silence', 'ninjutsuNegated', 'ninjutsuDisabled', 'immuneNinjutsu', 'berserk', 'poison', 'counter'];

function makeGen(seed) {
  let state = (seed ^ 0x9e3779b9) >>> 0;
  const next = () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state; };
  return { next, int: n => next() % n, pick: arr => arr[next() % arr.length], chance: p => (next() / 4294967296) < p };
}

const fixtures = [];
const seenSkills = new Set();
const seenTypes = new Set();
const tags = { oneVOne: 0, threeVThree: 0, fiveVFive: 0, asymmetric: 0, duplicateHeroes: 0, equipment: 0, deathRevival: 0, statuses: 0, safetyLimit: 0 };

function tagFixture(scenario, extra = {}) {
  const a = scenario.allies.length;
  const e = scenario.enemies.length;
  if (a === 1 && e === 1) tags.oneVOne++;
  if (a === 3 && e === 3) tags.threeVThree++;
  if (a === 5 && e === 5) tags.fiveVFive++;
  if (a !== e) tags.asymmetric++;
  const all = [...scenario.allies, ...scenario.enemies];
  if (new Set(all.map(u => String(u.rootId ?? u.heroId))).size < all.length) tags.duplicateHeroes++;
  if (all.some(u => (u.gearPower ?? 0) > 0)) tags.equipment++;
  if (all.some(u => (u.skills || []).some(id => [10, 19, 20, 30].includes(db.skills[String(id)]?.type)))) tags.deathRevival++;
  if (all.some(u => u.statuses && Object.keys(u.statuses).length > 0)) tags.statuses++;
  if (scenario.maxConfrontations != null) tags.safetyLimit++;
}

// 1) One battle per directly referenced skill (1v1, skill on the acting ally).
for (const skill of allDirect) {
  const id = `seq-skill-${skill.id}`;
  const allyPower = 1000;
  const other = allDirect.find(s => s.type !== skill.type && s.inDirectCollection) ?? skill;
  const skills = [skill.id, other.id];
  const fixture = {
    id, seed: 10000 + fixtures.length, type13Model: 'B', coverage: { skillId: skill.id, type: skill.type },
    scenario: {
      allies: [{ instanceId: 'a1', heroId: 'h1', power: allyPower, initialPower: allyPower, skills, gearPower: 300 }],
      enemies: [{ instanceId: 'e1', heroId: 'h2', power: 800, initialPower: 800, skills: [byType.get(types[0])[0]], gearPower: 200 }],
      maxConfrontations: 6,
    },
  };
  tagFixture(fixture.scenario);
  fixtures.push(fixture);
  seenSkills.add(skill.id);
  seenTypes.add(skill.type);
}

// 2) One battle per skill type (3v3, all members carry that type).
for (const type of types) {
  const ids = byType.get(type);
  const allies = [0, 1, 2].map(i => ({ instanceId: `t${type}a${i}`, heroId: `ta${i}`, power: 700 + i * 100, initialPower: 700 + i * 100, skills: [ids[i % ids.length]], gearPower: 100 }));
  const enemies = [0, 1, 2].map(i => ({ instanceId: `t${type}e${i}`, heroId: `te${i}`, power: 650 + i * 120, initialPower: 650 + i * 120, skills: [ids[(i + 1) % ids.length]], gearPower: 100 }));
  for (const s of ids) seenSkills.add(s);
  const fixture = {
    id: `seq-type-${type}`, seed: 20000 + type, type13Model: type % 2 === 0 ? 'A' : 'B', coverage: { type },
    scenario: { allies, enemies, maxConfrontations: 8 },
  };
  tagFixture(fixture.scenario);
  fixtures.push(fixture);
}

// 3) Mixed formations: no schedule; statuses, deferred debt, revival, duplicates, equipment, asymmetric teams.
for (let i = 0; i < MIXED; i++) {
  const seed = 400000 + i;
  const gen = makeGen(seed);
  const size = gen.pick([1, 2, 3, 5]);
  const enemySize = gen.chance(0.3) ? gen.pick([1, 2, 3, 5]) : size;
  const makeUnit = (side, index) => {
    const power = gen.pick([1, 100, 500, 1000, 2500, 8000]);
    const skills = [gen.pick(allDirect).id];
    if (gen.chance(0.5)) skills.push(gen.pick(allDirect).id);
    const unit = {
      instanceId: `s${i}_${side[0]}${index}`, heroId: gen.chance(0.25) ? `dup${i}` : `h${i}_${index}`,
      rootId: gen.chance(0.25) ? `dup${i}` : `h${i}_${index}`, power,
      initialPower: power, gearPower: gen.pick([0, 250, 900]), skills,
    };
    for (const id of skills) seenSkills.add(id);
    if (gen.chance(0.35)) {
      const statuses = {};
      const st = gen.pick(statusNames);
      if (st === 'poison') statuses[st] = { sourceSkillId: byType.get(31)[0], count: 1 + gen.int(2) };
      else if (st === 'counter') statuses[st] = { sourceSkillId: null, duration: null };
      else if (st === 'copiedNinjutsu') statuses[st] = { sourceSkillId: byType.get(15)[0], duration: null, skillId: gen.pick(allDirect).id };
      else statuses[st] = { sourceSkillId: gen.pick(allDirect).id, duration: gen.pick([1, 2, null]) };
      unit.statuses = statuses;
    }
    if (gen.chance(0.2)) unit.nextTurnDebtPct = gen.pick([10, 25, 50, 100]);
    if (gen.chance(0.1)) unit.isNaruto = true;
    if (gen.chance(0.1)) unit.isCommemSusanooSasuke = true;
    if (gen.chance(0.15)) unit.gender = gen.pick(['M', 'F']);
    return unit;
  };
  const allies = Array.from({ length: size }, (_, idx) => makeUnit('allies', idx));
  const enemies = Array.from({ length: enemySize }, (_, idx) => makeUnit('enemies', idx));
  const scenario = {
    allies, enemies,
    maxConfrontations: gen.pick([5, 8, 12, 30]),
    maxRevivesPerUnit: gen.pick([0, 1, 2]),
  };
  const fixture = {
    id: `seq-mixed-${i}`, seed, type13Model: seed % 2 === 0 ? 'A' : 'B', coverage: { mixed: true },
    scenario,
  };
  tagFixture(scenario);
  fixtures.push(fixture);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'sequential_scenarios.json'), JSON.stringify(fixtures));
const coverage = {
  schema: 'ninja-village/phase03-3/sequential-differential-fixtures',
  combatModel: 'SEQUENTIAL_BP_V1',
  fixtures: fixtures.length,
  directSkills: allDirect.length,
  coveredSkills: seenSkills.size,
  missingSkills: allDirect.filter(s => !seenSkills.has(s.id)).map(s => s.id),
  types: types.length,
  coveredTypes: seenTypes.size,
  breakdown: { perSkill: allDirect.length, perType: types.length, mixed: MIXED },
  scenarioTags: tags,
};
fs.writeFileSync(path.join(OUT_DIR, 'sequential_coverage.json'), JSON.stringify(coverage, null, 2));
console.log(JSON.stringify(coverage, null, 2));
