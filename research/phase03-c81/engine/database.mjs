import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PHASE_ROOT = path.resolve(HERE, '..');

export function loadDatabase() {
  const dbPath = path.join(PHASE_ROOT, 'SKILL_DATABASE_C81.json');
  const pmPath = path.join(PHASE_ROOT, 'SKILL_PARAMETER_MAPPING.json');
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  const paramMap = JSON.parse(fs.readFileSync(pmPath, 'utf8'));
  return { db, paramMap };
}

export class SkillRegistry {
  constructor(db, paramMap) {
    this.db = db;
    this.paramMap = paramMap;
    this.forms = new Map(db.forms.map(f => [String(f.heroId), f]));
    this.skills = new Map(Object.entries(db.skills));
    this.directSkillIds = Object.entries(db.skills).filter(([, s]) => s.inDirectCollection).map(([id]) => Number(id)).sort((a, b) => a - b);
    this.directTypes = [...new Set(this.directSkillIds.map(id => db.skills[String(id)].type))].sort((a, b) => a - b);
  }
  skill(id) { return this.skills.get(String(id)); }
  form(id) { return this.forms.get(String(id)); }
  rootForms() { return this.db.forms.filter(f => f.root); }
  evolutionChain(id) {
    const chain = [String(id)];
    const seen = new Set(chain);
    let cur = this.form(id);
    while (cur && cur.updateId && Number(cur.updateId) > 0) {
      const next = String(cur.updateId);
      if (seen.has(next)) throw new Error('evolution cycle at ' + next);
      chain.push(next); seen.add(next); cur = this.form(next);
    }
    return chain;
  }
  upgradeCandidates(formId) {
    const f = this.form(formId);
    if (!f) return [];
    return (f.updatedSkills || []).map(([skillId, weight]) => ({ skillId, weight, skill: this.skill(skillId) }));
  }
  validate() {
    const problems = [];
    const counts = this.db.counts;
    if (this.db.forms.length !== counts.card_forms_isColl_1) problems.push('forms count mismatch');
    if (this.db.forms.filter(f => f.root).length !== counts.root_cards_pid_0) problems.push('root count mismatch');
    if (this.db.evolutionSteps.length !== counts.evolution_steps_updateId_gt_0) problems.push('evolution count mismatch');
    if (this.db.evolutionSteps.some(e => !this.forms.has(String(e.to)))) problems.push('evolution target missing');
    if (this.directSkillIds.length !== counts.direct_skill_ids) problems.push('direct skill count mismatch');
    const refs = new Set();
    for (const form of this.db.forms) {
      for (const id of [form.skill1, form.skill2]) {
        if (id == null || Number(id) === 0) continue;
        refs.add(String(id));
        if (this.skill(id)?.inDirectCollection !== true) problems.push('bad direct skill ' + id + ' on form ' + form.heroId);
      }
    }
    if (this.directSkillIds.some(id => !refs.has(String(id)))) problems.push('unreferenced direct skill');
    if (this.directTypes.length !== 26) problems.push('direct types != 26');
    if (this.skills.size !== counts.skill_records_total) problems.push('skill records mismatch');
    if (this.db.skill_desc.en.length !== 161) problems.push('skill_desc count mismatch');
    const upIds = new Set(this.db.updatedSkillsTuples.map(x => x[1]));
    if (upIds.size !== counts.updatedSkills_unique_ids) problems.push('updatedSkills unique id mismatch');
    if ([...upIds].some(id => !this.skill(id))) problems.push('updated skill missing in skill.enc');
    return { ok: problems.length === 0, problems, counts: {
      forms: this.db.forms.length, roots: this.rootForms().length, evolutionSteps: this.db.evolutionSteps.length,
      directSkills: this.directSkillIds.length, types: this.directTypes.length, skills: this.skills.size,
      templates: this.db.skill_desc.en.length, updatedSkillIds: upIds.size } };
  }
}
