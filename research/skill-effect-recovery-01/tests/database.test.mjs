import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDatabase, SkillRegistry } from '../engine/index.mjs';

const { db, paramMap } = loadDatabase();
const registry = new SkillRegistry(db, paramMap);

test('DB-01 registry counts: 436 roots, 873 forms, 437 evolution steps, 498 direct skills, 26 types, 2378 updated IDs', () => {
  const v = registry.validate();
  assert.equal(v.ok, true, JSON.stringify(v.problems));
  assert.deepEqual(v.counts, { forms: 873, roots: 436, evolutionSteps: 437, directSkills: 498, types: 26, skills: 6477, templates: 161, updatedSkillIds: 2378 });
  assert.equal(db.base_skill_desc.en.length, 10);
  assert.equal(registry.rootForms().length, 436);
  assert.equal(db.forms.filter(f => !f.root).length, 437);
  assert.equal(db.evolutionSteps.every(e => e.targetInForms), true);
  assert.equal(db.evolutionSteps.filter(e => !e.root).length, 437); // sanity
});

test('DB-02 direct skill types are the required 26 types', () => {
  assert.deepEqual(registry.directTypes, [0, 1, 2, 3, 4, 5, 7, 10, 13, 14, 15, 16, 19, 20, 21, 22, 30, 31, 32, 33, 34, 35, 37, 38, 41, 42]);
  assert.equal(paramMap.types['13'].display_args.join(','), 'x,y,y');
  assert.equal(paramMap.types['38'].display_args.join(','), 'x,z');
  assert.equal(paramMap.types['4'].display_args.join(','), 'y');
});

test('DB-03 decimal params preserved in raw DB: 77 direct IDs / 125 fields; 1122 total IDs / 1487 fields', () => {
  const dec = [];
  for (const s of Object.values(db.skills)) for (const f of ['x', 'y', 'z']) {
    if (typeof s[f] === 'number' && !Number.isInteger(s[f])) dec.push([s.id, f, s[f], s.inDirectCollection]);
  }
  const directDec = dec.filter(d => d[3]);
  assert.equal(new Set(directDec.map(d => d[0])).size, 77);
  assert.equal(directDec.length, 125);
  assert.equal(new Set(dec.map(d => d[0])).size, 1122);
  assert.equal(dec.length, 1487);
  assert.equal(db.skills['21037'].x, 9.5);
  assert.equal(db.skills['22000'].x, 21.25);
  assert.equal(db.skills['22000'].y, 25.5);
  assert.equal(db.skills['21175'].x, 8.1);
  assert.equal(db.skills['21175'].y, 29.1);
});

test('DB-04 no per-ninja skill hardcode in database: every form skill exists in skill.enc', () => {
  for (const f of db.forms) {
    for (const id of [f.skill1, f.skill2]) if (id) assert.ok(db.skills[String(id)], `missing skill ${id}`);
    for (const [id] of f.updatedSkills || []) assert.ok(db.skills[String(id)], `missing updated skill ${id}`);
  }
});
