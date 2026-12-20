import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

test('AUDIT-01 SKILL_498_AUDIT records 6,477 STRICT rejections, 5,979 non-direct rejections, 498 direct rows and 0 original verified', () => {
  const a = readJson('SKILL_498_AUDIT.json');
  assert.equal(a.counts.allSkillRecords, 6477);
  assert.equal(a.counts.directSkills, 498);
  assert.equal(a.counts.nonDirectSkills, 5979);
  assert.equal(a.counts.directTypes, 26);
  assert.equal(a.validation.strictAll6477.checked, 6477);
  assert.equal(a.validation.strictAll6477.failed, 0);
  assert.equal(a.validation.experimentalNonDirect5979.checked, 5979);
  assert.equal(a.validation.experimentalNonDirect5979.failed, 0);
  assert.equal(a.validation.experimentalNonDirect5979.objectInputChecked, 5979);
  assert.equal(a.skills.length, 498);
  assert.equal(a.skills.every(r => r.coverage.originalGameplayIndependentlyVerified === false), true);
  assert.deepEqual(a.coverageSummary.levels.map(l => l.count), [498, 498, 498, 498, 498, 0]);
  assert.equal(a.skills.filter(r => r.skillType === 13).length, 63);
  assert.equal(a.skills.filter(r => r.skillType === 13).every(r => r.rawParameters.y > 0 && r.rawParameters.z === 0), true);
  assert.ok(a.skills.every(r => r.evidenceClassification.originalBattleBehavior === 'UNKNOWN'));
});

test('AUDIT-02 coverage and type matrix keep all 26 types experimental and 0 verified', () => {
  const c = readJson('IMPLEMENTATION_COVERAGE.json');
  const m = readJson('SKILL_TYPE_26_MATRIX.json');
  assert.equal(c.summary.strictExecutableSkills, 0);
  assert.equal(c.summary.verifiedBattleEffectFormulas, 0);
  assert.equal(c.summary.experimentalExecutableSkills, 498);
  assert.equal(c.types.length, 26);
  assert.equal(c.types.every(t => t.coverage.originalGameplayIndependentlyVerified === 0), true);
  assert.equal(c.types.reduce((s, t) => s + t.coverage.effectSimulated, 0), 498);
  assert.equal(c.types.reduce((s, t) => s + t.coverage.multiTurnTested, 0), 498);
  assert.equal(m.types.length, 26);
  assert.equal(m.originalVerifiedFormulaTypes, 0);
  assert.equal(m.types.every(t => t.phase02.originalFormulaStatus === 'UNKNOWN'), true);
  assert.equal(m.types.reduce((s, t) => s + t.phase02.coverage.effectSimulated, 0), 498);
});

test('AUDIT-03 interaction matrix and type 13 comparison data are present and not promoted', () => {
  const s = readJson('STATUS_EFFECT_INTERACTION_MATRIX.json');
  for (const k of ['seal', 'silence', 'ninjutsuDisabled', 'immuneNinjutsu', 'copiedNinjutsu', 'ninjutsuNegated', 'nextTurnDebtPct', 'poison', 'counter']) {
    assert.ok(s.statuses[k], k);
  }
  assert.ok(s.interactions.length >= 8);
  const t = readJson('reports/TYPE_13_MODEL_COMPARISON.json');
  assert.equal(t.defaultModel, 'B');
  assert.equal(t.stats.directType13Count, 63);
  assert.equal(t.stats.allYPositive, true);
  assert.equal(t.stats.allZZero, true);
  assert.equal(t.stats.modelA.all63UseY, true);
  assert.equal(t.stats.modelB.all63UseZ, true);
  const mandatory = t.mandatorySkill21004;
  assert.equal(mandatory.x, 35);
  assert.equal(mandatory.y, 15);
  assert.equal(mandatory.z, 0);
  assert.equal(mandatory.scenarios[0].modelA.enemyAfter, 850);
  assert.equal(mandatory.scenarios[0].modelB.enemyAfter, 1000);
  assert.equal(mandatory.scenarios[1].modelA.enemyAfter, 1275);
  assert.equal(mandatory.scenarios[1].modelB.enemyAfter, 1500);
});
