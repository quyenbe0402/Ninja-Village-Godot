import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDatabase, DescriptionResolver } from '../engine/index.mjs';

const { db, paramMap } = loadDatabase();
const resolver = new DescriptionResolver(db, paramMap);

test('DESC-01 normal Sasuke 21031 Susanoo: x=11,y=60,z=40 and exact display text', () => {
  const s = db.skills['21031'];
  assert.deepEqual([s.type, s.x, s.y, s.z, s.level], [5, 11, 60, 40, 2]);
  const vn = resolver.resolve(21031, { lang: 'vi' });
  assert.equal(vn.status, 'RESOLVED');
  assert.match(vn.text, /11％/);
  assert.match(vn.text, /60％/);
  assert.match(vn.text, /40％/);
  assert.match(vn.text, /Giảm sức mạnh chiến đấu xuống 40％/i);
  assert.deepEqual(vn.missing, []);
});

test('DESC-02 commemorative Sasuke 22348 Susanoo: x=16,y=80,z=50', () => {
  const s = db.skills['22348'];
  assert.deepEqual([s.type, s.x, s.y, s.z, s.level], [5, 16, 80, 50, 3]);
  const vi = resolver.resolve(22348, { lang: 'vi' });
  assert.match(vi.text, /16％.*80％.*50％/s);
  assert.deepEqual(vi.args, ['x', 'y', 'z']);
});

test('DESC-03 all 498 direct skills resolve in VI without leftover placeholders or truncation loss', () => {
  let n = 0;
  for (const id of [0, 1, 2, 3, 4, 5, 7, 10, 13, 14, 15, 16, 19, 20, 21, 22, 30, 31, 32, 33, 34, 35, 37, 38, 41, 42].map(t => Object.values(db.skills).find(s => s.inDirectCollection && s.type === t).id)) assert.ok(id);
  for (const s of Object.values(db.skills)) {
    if (!s.inDirectCollection) continue;
    n++;
    const r = resolver.resolve(s.id, { lang: 'vi' });
    assert.equal(r.status, 'RESOLVED', `skill ${s.id}`);
    assert.deepEqual(r.missing, [], `skill ${s.id} type ${s.type} text ${r.text}`);
    assert.equal(/\{@\d+/.test(r.text), false, `unreplaced placeholder in ${s.id}: ${r.text}`);
  }
  assert.equal(n, 498);
});

test('DESC-04 display mapping branches: type4 uses y, type32 uses y, type38 uses x+z, type13 uses x+y+y (client display bug)', () => {
  const s4 = db.skills['21189'];
  assert.match(resolver.resolve(s4.id, { lang: 'vi' }).text, /36％/);
  const s32 = Object.values(db.skills).find(s => s.inDirectCollection && s.type === 32);
  const r32 = resolver.resolve(s32.id, { lang: 'vi' });
  assert.deepEqual(r32.args, ['y']);
  assert.match(r32.text, /33％/);
  const s38 = db.skills['21408'];
  const r38 = resolver.resolve(s38.id, { lang: 'en' });
  assert.deepEqual(r38.args, ['x', 'z']);
  assert.match(r38.text, /35％/);
  assert.match(r38.text, /300％/);
  const s13 = Object.values(db.skills).find(s => s.inDirectCollection && s.type === 13);
  const r13 = resolver.resolve(s13.id, { lang: 'vi' });
  assert.deepEqual(r13.args, ['x', 'y', 'y']);
  assert.deepEqual(r13.rawValues, [35, 15, 15]);
  assert.match(r13.text, /kẻ thù hiện tại bằng 15％/);
  assert.match(r13.text, /riêng mình bằng 15％/);
});

test('DESC-05 decimal params: display truncates toward zero, raw values stay decimal', () => {
  const r = resolver.resolve(22000, { lang: 'en' });
  assert.deepEqual(r.rawValues, [21.25, 25.5]);
  assert.deepEqual(r.shownValues, [21, 25]);
  assert.equal(r.truncated, true);
  assert.match(r.text, /has 21％ to decrease current enemy's BP by 25％/);
  const raw = resolver.resolve(22000, { lang: 'en', truncate: false });
  assert.match(raw.text, /21\.25％/);
  assert.match(raw.text, /25\.5％/);
});
