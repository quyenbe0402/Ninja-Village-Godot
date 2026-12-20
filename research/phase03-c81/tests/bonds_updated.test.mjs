import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDatabase, BondResolver } from '../engine/index.mjs';

const { db, paramMap } = loadDatabase();
const bonds = new BondResolver(db);

test('BOND-01 skill0 condition type counts and structure', () => {
  const counts = {};
  let total = 0;
  for (const f of db.forms) for (const b of f.skill0 || []) {
    assert.ok(Array.isArray(b) && b.length === 3);
    assert.equal(typeof b[0], 'string');
    assert.ok(Array.isArray(b[1]) && Array.isArray(b[2]) && b[2].length === 4);
    counts[b[1][0]] = (counts[b[1][0]] || 0) + 1; total++;
  }
  assert.equal(total, 3415);
  assert.deepEqual(counts, { 0: 1738, 1: 504, 2: 145, 3: 27, 4: 79, 5: 117, 7: 71, 8: 1, 9: 733 });
});

test('BOND-02 strict mode never applies inferred bonds; supported inferred checks work with allowInferred', () => {
  const team = [{ heroId: '15143' }, { heroId: '10296' }, { heroId: '10106' }];
  const strict = bonds.resolve(15143, team);
  assert.equal(strict.status, 'STRICT_NO_BOND_APPLIED');
  assert.deepEqual(strict.totals, { atkPct: 0, defPct: 0, teamAtkPct: 0, teamDefPct: 0 });
  assert.equal(strict.entries.length, 4);
  assert.equal(strict.entries.every(e => e.applied === false), true);
  assert.equal(strict.entries[0].status, 'UNSUPPORTED_CONDITION'); // type 4
  assert.equal(strict.entries[1].status, 'INFERRED_CODE'); // BOND2 type 0 [10296]
  assert.equal(strict.entries[3].active, true); // BOND4 type 9 group
  const exp = bonds.resolve(15143, team, { allowInferred: true });
  assert.equal(exp.status, 'EXPERIMENTAL');
  assert.equal(exp.entries[1].applied, true);
  assert.equal(exp.entries[3].applied, true);
  assert.equal(exp.totals.atkPct, 0);
  assert.equal(exp.totals.defPct, 1.07); // BOND2 52 + BOND4 55, divided by 100
  assert.equal(exp.entries[2].status, 'UNSUPPORTED_CONDITION'); // type 7
});

test('BOND-03 unsupported condition types never silently activate in experimental mode', () => {
  const team = [{ heroId: '15143' }, { heroId: '10296' }, { heroId: '10106' }];
  const exp = bonds.resolve(15143, team, { allowInferred: true });
  for (const e of exp.entries) if (![0, 1, 2, 9].includes(e.condition[0])) {
    assert.equal(e.status, 'UNSUPPORTED_CONDITION');
    assert.equal(e.active, null);
    assert.equal(e.applied, false);
  }
});

test('UPD-01 updatedSkills: 17,456 tuples, 2,378 unique IDs, all in skill.enc, prefixes 21-25', () => {
  const tuples = db.updatedSkillsTuples;
  assert.equal(tuples.length, 17456);
  const ids = new Set(tuples.map(t => t[1]));
  assert.equal(ids.size, 2378);
  assert.equal([...ids].every(id => db.skills[String(id)]), true);
  assert.deepEqual([...new Set([...ids].map(id => String(id).slice(0, 2)))].sort(), ['21', '22', '23', '24', '25']);
  const weights = new Set(tuples.map(t => t[2]));
  assert.equal(weights.size, 18);
  assert.equal(Math.min(...weights), 0.005);
  assert.equal(Math.max(...weights), 0.5);
  assert.equal(tuples.every(t => typeof t[2] === 'number' && !Number.isInteger(t[2])), true);
  assert.equal(new Set(tuples.map(t => t[1] + ':' + t[2])).has('21189:0.04'), true);
});

test('UPD-02 per-form updatedSkills sums 0..1.45 and 15143 candidates keep raw decimal weights', () => {
  const sums = db.forms.map(f => (f.updatedSkills || []).reduce((s, p) => s + p[1], 0));
  assert.equal(Math.min(...sums), 0);
  assert.ok(Math.abs(Math.max(...sums) - 1.45) < 1e-9);
  const f = db.forms.find(x => x.heroId === '15143');
  assert.deepEqual(f.updatedSkills[0], [21189, 0.04]);
  assert.equal(f.updatedSkills.length, 24);
  assert.equal(typeof f.updatedSkills[0][1], 'number');
  assert.equal(f.updatedSkills[0][1], 0.04);
});
