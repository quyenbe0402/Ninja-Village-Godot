// Buff/debuff status manager for experimental plans. Status names and durations are a remake policy;
// exact client/server buff fields and stacking rules are UNKNOWN in the examined C 8.1 client paths.
export class BuffManager {
  constructor(log = null) { this.log = log; }
  apply(unit, status, { sourceSkillId = null, duration = null, meta = {} } = {}) {
    unit.statuses ||= {};
    const prev = unit.statuses[status];
    let entry;
    if (status === 'poison') {
      entry = prev || { count: 0 };
      entry.count += 1;
    } else {
      entry = { sourceSkillId, duration, ...meta };
    }
    unit.statuses[status] = entry;
    this._record({ kind: 'buff.apply', unit: unit.id, status, sourceSkillId, duration, before: prev ?? null, after: entry });
    return entry;
  }
  remove(unit, status, { sourceSkillId = null } = {}) {
    unit.statuses ||= {};
    const prev = unit.statuses[status] ?? null;
    delete unit.statuses[status];
    this._record({ kind: 'buff.remove', unit: unit.id, status, sourceSkillId, before: prev, after: null });
    return prev;
  }
  has(unit, status) { return Boolean(unit.statuses && unit.statuses[status]); }
  tick(unit) {
    if (!unit.statuses) return [];
    const expired = [];
    for (const [status, entry] of Object.entries(unit.statuses)) {
      if (entry && typeof entry.duration === 'number') {
        entry.duration -= 1;
        if (entry.duration <= 0) { expired.push(status); delete unit.statuses[status]; }
      }
    }
    return expired;
  }
  _record(ev) { if (this.log) this.log.record(ev); }
}
