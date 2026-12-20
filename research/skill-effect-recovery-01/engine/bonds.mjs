// Bond resolver. skill0 structure, switch dispatch and /100.0 bonus addition are verified from
// ReturnBaseData::performHeroSkillOnSquad (0x50aa50) and the is*HeroSkillActivated functions.
// Exact semantic of every condition type/offset is inferred; strict mode does not apply bonds.
const SUPPORTED_INFERRED = new Set([0, 1, 2, 9]);

export class BondResolver {
  constructor(db) { this.db = db; }
  _form(id) { return this.db.forms.find(f => String(f.heroId) === String(id)); }
  _matchesRequired(reqId, team) {
    const req = this._form(reqId);
    const reqChain = req ? new Set(this._chain(reqId)) : new Set([String(reqId)]);
    return team.some(m => {
      const id = String(m.heroId ?? m.cardId ?? m.id);
      if (id === String(reqId)) return true;
      for (const x of this._chain(id)) if (reqChain.has(x)) return true;
      return false;
    });
  }
  _chain(id) {
    const out = [String(id)]; let cur = this._form(id); const seen = new Set(out);
    while (cur && Number(cur.updateId) > 0) {
      const n = String(cur.updateId); if (seen.has(n)) break; out.push(n); seen.add(n); cur = this._form(n);
    }
    return out;
  }
  _evalCondition(cond, team, formId) {
    const type = Array.isArray(cond) ? cond[0] : null;
    if (!SUPPORTED_INFERRED.has(type)) {
      return { active: null, status: 'UNSUPPORTED_CONDITION', reason: 'condition type ' + type + ' not confirmed for strict execution' };
    }
    if (type === 0) {
      const req = cond.slice(1);
      const active = req.every(id => this._matchesRequired(id, team));
      return { active, status: 'INFERRED_CODE', reason: 'team contains required ninja id(s)' };
    }
    if (type === 1) {
      const req = cond.slice(1);
      const active = req.every(id => team.some(m => (m.gearIds || m.gear || []).map(Number).includes(Number(id))));
      return { active, status: 'INFERRED_CODE', reason: 'team member equips required item id(s)' };
    }
    if (type === 2) {
      const req = cond.slice(1);
      const active = req.every(id => team.some(m => (m.petIds || m.pets || []).map(Number).includes(Number(id))));
      return { active, status: 'INFERRED_CODE', reason: 'team has required beast/pet id(s)' };
    }
    if (type === 9) {
      const groups = cond.slice(1).filter(Array.isArray);
      const active = groups.every(g => g.some(id => this._matchesRequired(id, team)));
      return { active, status: 'INFERRED_CODE', reason: 'each alternative id group has one member present' };
    }
    return { active: null, status: 'UNKNOWN', reason: 'unreachable' };
  }
  resolve(formId, team, { allowInferred = false } = {}) {
    const form = this._form(formId);
    if (!form) return { status: 'MISSING_FORM', entries: [], totals: { atkPct: 0, defPct: 0, teamAtkPct: 0, teamDefPct: 0 } };
    const entries = [];
    const totals = { atkPct: 0, defPct: 0, teamAtkPct: 0, teamDefPct: 0 };
    for (const b of form.skill0 || []) {
      if (!Array.isArray(b) || b.length < 3) continue;
      const [slot, cond, bonus] = b;
      const ev = this._evalCondition(cond, team, formId);
      const apply = Boolean(allowInferred && ev.active === true);
      if (apply) {
        totals.atkPct += Number(bonus[0] || 0) / 100;
        totals.defPct += Number(bonus[1] || 0) / 100;
        totals.teamAtkPct += Number(bonus[2] || 0) / 100;
        totals.teamDefPct += Number(bonus[3] || 0) / 100;
      }
      entries.push({ slot, condition: cond, bonus, ...ev,
        classification: allowInferred ? 'EXPERIMENTAL_ONLY' : (ev.status === 'UNSUPPORTED_CONDITION' ? 'UNSUPPORTED' : 'INFERRED_NOT_APPLIED_IN_STRICT'),
        applied: apply });
    }
    return { status: allowInferred ? 'EXPERIMENTAL' : 'STRICT_NO_BOND_APPLIED', entries, totals,
      evidence: ['VERIFIED_CODE: performHeroSkillOnSquad 0x50aa50', 'VERIFIED_CODE: condition dispatch 0x50da94/0x50dc58'] };
  }
}
