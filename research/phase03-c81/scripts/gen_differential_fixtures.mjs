// Build shared battle fixtures for JavaScript vs Godot differential testing.
// Coverage: every directly referenced skill (498), every direct skill type (26),
// then mixed formations with statuses, debt, revival and schedule variations.
// Usage: node scripts/gen_differential_fixtures.mjs [mixedCount]
import fs from 'node:fs';
import path from 'node:path';
import { loadDatabase } from '../engine/index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const GODOT = path.join(ROOT, 'godot');
const OUT_DIR = path.join(GODOT, 'fixtures');
const MIXED = Number(process.argv[2] || 676);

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

// 1) One battle per directly referenced skill (1v1, skill on the acting ally).
for (const skill of allDirect) {
  const id = `skill-${skill.id}`;
  const allyPower = 1000;
  const skills = [skill.id];
  // Pair with a skill of a different type so multi-action rounds can happen.
  const other = allDirect.find(s => s.type !== skill.type && s.inDirectCollection) ?? skill;
  skills.push(other.id);
  fixtures.push({
    id, seed: 1000 + fixtures.length, type13Model: 'B', coverage: { skillId: skill.id, type: skill.type },
    scenario: {
      allies: [{ instanceId: 'a1', heroId: 'h1', power: allyPower, initialPower: allyPower, skills, gearPower: 300 }],
      enemies: [{ instanceId: 'e1', heroId: 'h2', power: 800, initialPower: 800, skills: [byType.get(types[0])[0]], gearPower: 200 }],
      maxRounds: 6
    }
  });
  seenSkills.add(skill.id);
}

// 2) One battle per skill type (3v3, all members carry that type).
for (const type of types) {
  const ids = byType.get(type);
  const allies = [0, 1, 2].map(i => ({ instanceId: `t${type}a${i}`, heroId: `ta${i}`, power: 700 + i * 100, initialPower: 700 + i * 100, skills: [ids[i % ids.length]], gearPower: 100 }));
  const enemies = [0, 1, 2].map(i => ({ instanceId: `t${type}e${i}`, heroId: `te${i}`, power: 650 + i * 120, initialPower: 650 + i * 120, skills: [ids[(i + 1) % ids.length]], gearPower: 100 }));
  for (const s of ids) seenSkills.add(s);
  fixtures.push({
    id: `type-${type}`, seed: 2000 + type, type13Model: type % 2 === 0 ? 'A' : 'B', coverage: { type },
    scenario: { allies, enemies, maxRounds: 8 }
  });
}

// 3) Mixed formations: statuses, deferred debt, revival, duplicates, schedules.
for (let i = 0; i < MIXED; i++) {
  const seed = 300000 + i;
  const gen = makeGen(seed);
  const size = gen.pick([1, 2, 3, 5]);
  const enemySize = gen.chance(0.3) ? gen.pick([1, 2, 3, 5]) : size;
  const makeUnit = (side, index) => {
    const power = gen.pick([0, 1, 100, 500, 1000, 2500, 8000]);
    const skills = [gen.pick(allDirect).id];
    if (gen.chance(0.5)) skills.push(gen.pick(allDirect).id);
    const unit = {
      instanceId: `m${i}_${side[0]}${index}`, heroId: gen.chance(0.25) ? `dup${i}` : `h${i}_${index}`,
      rootId: gen.chance(0.25) ? `dup${i}` : `h${i}_${index}`, power,
      initialPower: power > 0 ? power : 100, gearPower: gen.pick([0, 250, 900]), skills
    };
    for (const id of skills) seenSkills.add(id);
    if (unit.power === 0 && gen.chance(0.5)) unit.skills = [gen.pick(byType.get(19).concat(byType.get(20)))];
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
    return unit;
  };
  const allies = Array.from({ length: size }, (_, idx) => makeUnit('allies', idx));
  const enemies = Array.from({ length: enemySize }, (_, idx) => makeUnit('enemies', idx));
  let schedule = null;
  if (gen.chance(0.6)) {
    schedule = [];
    for (let r = 1; r <= 4; r++) {
      for (const u of [...allies, ...enemies]) {
        if (!gen.chance(0.6)) continue;
        schedule.push({ round: r, side: allies.includes(u) ? 'allies' : 'enemies', unitId: u.instanceId, skillId: gen.pick(u.skills) });
      }
    }
    if (schedule.length === 0) schedule = null;
  }
  fixtures.push({
    id: `mixed-${i}`, seed, type13Model: seed % 2 === 0 ? 'A' : 'B', coverage: { mixed: true },
    scenario: { allies, enemies, schedule, maxRounds: 6 }
  });
}

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(OUT_DIR, 'scenarios.json'), JSON.stringify(fixtures, null, 0));

const coverage = {
  schema: 'ninja-village/phase03/differential-fixtures',
  fixtures: fixtures.length,
  directSkills: allDirect.length,
  coveredSkills: seenSkills.size,
  missingSkills: allDirect.filter(s => !seenSkills.has(s.id)).map(s => s.id),
  types: types.length,
  coveredTypes: types.filter(t => fixtures.some(f => f.coverage.type === t)).length,
  breakdown: {
    perSkill: allDirect.length,
    perType: types.length,
    mixed: MIXED
  }
};
fs.writeFileSync(path.join(OUT_DIR, 'coverage.json'), JSON.stringify(coverage, null, 2));
console.log(JSON.stringify(coverage, null, 2));
